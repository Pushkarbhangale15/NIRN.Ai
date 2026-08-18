import json
import re
from typing import List, Optional, Tuple

import httpx

import llm
from .models import ConflictReportItem

VALID_CATEGORIES = [
    "Authority Conflict",
    "Department Ownership Conflict",
    "Funding Conflict",
    "Procedure Conflict",
    "Timeline Conflict",
    "Committee Conflict",
    "Legal Reference Conflict",
    "Policy Conflict",
    "Operational Conflict",
    "Terminology Conflict"
]

VALID_SEVERITIES = ["Low", "Medium", "High", "Critical"]

# One-step downgrade used when the deterministic post-processing rule fires.
_SEVERITY_DOWNGRADE = {"Critical": "Medium", "High": "Low", "Medium": "Low", "Low": "Low"}

def _build_verifier_prompt(
    draft_clause: str,
    matched_gr_id: str,
    matched_gr_title: str,
    matched_clause: str,
    matched_gr_date: Optional[str] = None,
    cited_references: Optional[List[str]] = None,
) -> Tuple[str, str]:
    """
    Builds the (system_prompt, user_msg) pair sent to the LLM for one
    candidate verification. Pulled out of verify_conflict_with_llm as a
    pure function -- unchanged prompt text/logic, just extracted so both
    the sync and async call paths (verify_conflict_with_llm /
    verify_conflict_with_llm_async) build the exact same prompt instead
    of two copies that could drift.
    """
    system_prompt = (
        "You are an expert legal policy checker for the Government of Maharashtra.\n"
        "Your task is to analyze a DRAFT CLAUSE and a MATCHED CLAUSE from an existing GR and "
        "determine if there is a genuine, specific policy conflict between them.\n\n"

        "CRITICAL RULE: Similarity is NOT conflict. Two clauses mentioning the same department, "
        "the same general topic, or similar administrative language are NOT a conflict unless "
        "they make INCOMPATIBLE requirements about the SAME specific action or subject. Do not "
        "infer a conflict merely because a department name or a general theme (e.g. 'approval', "
        "'orders', 'procurement') appears in both.\n\n"

        "Before deciding, verify ALL of the following:\n"
        "1. Both clauses address the SAME specific action or subject matter -- not just the same "
        "department or a loosely related theme.\n"
        "2. You can quote the EXACT words in each clause that create the contradiction.\n"
        "3. The matched clause is not describing an EXCEPTION, a different scenario, or a "
        "narrower/unrelated case that happens to share vocabulary with the draft.\n"
        "4. If the matched text is a short snippet that appears to state a strict rule with no "
        "visible exceptions, treat that as UNCERTAIN, not confirmed -- snippets can be truncated "
        "mid-document and miss an exception stated elsewhere in the same GR. Lower confidence "
        "rather than asserting the rule is absolute.\n\n"

        "If ANY of the above cannot be satisfied, set \"conflict\": false. When genuinely unsure, "
        "prefer conflict: false over a speculative conflict: true.\n\n"

        "Categories of conflicts to detect:\n"
        "- Authority Conflict (different approval authorities mandated for the SAME decision)\n"
        "- Department Ownership Conflict (jurisdiction clashes over the SAME function)\n"
        "- Funding Conflict (funding rules or shares mismatch for the SAME expenditure)\n"
        "- Procedure Conflict (different procurement/tender/administrative procedures for the SAME process)\n"
        "- Timeline Conflict (incompatible deadlines/timelines for the SAME activity)\n"
        "- Committee Conflict (members size, chairpersons inconsistency for the SAME committee)\n"
        "- Legal Reference Conflict (different version/cites of the SAME act/rule)\n"
        "- Policy Conflict (strategic policy contradictions on the SAME question)\n"
        "- Operational Conflict (operational guideline mismatches for the SAME operation)\n"
        "- Terminology Conflict (inconsistent translation or term mapping for the SAME concept)\n\n"

        "BEFORE assigning an overall verdict, you MUST first decide two separate structured "
        "facts and report them explicitly:\n"
        "- \"beneficiary_match\": true only if both clauses govern the SAME beneficiary/entity type "
        "(e.g. both about Gram Panchayats, or both about Municipal Corporations) -- false if they "
        "target different beneficiary types even if the wording looks similar.\n"
        "- \"scope_match\": true only if both clauses cover the SAME jurisdiction/scope (e.g. both "
        "rural, or both urban/state-wide) -- false if one is narrower or targets a different scope "
        "than the other.\n"
        "Do not let lexical/wording similarity substitute for actually checking these two facts. "
        "If beneficiary_match is false AND scope_match is false, this is a lexical false positive, "
        "not a genuine conflict -- set \"conflict\": false in that case.\n\n"

        "After beneficiary_match/scope_match, apply a THIRD test to classify the relation:\n"
        "- \"conflict\": the clauses make INCOMPATIBLE requirements about the same thing -- both "
        "cannot be followed at once.\n"
        "- \"redundant\": beneficiary_match is true AND scope_match is true AND the matched clause "
        "already states the SAME operative decision as the draft clause (same action, same "
        "rate/amount/authority, just possibly reworded) -- nothing is incompatible, the draft is "
        "simply reissuing an existing policy. This is NOT a conflict.\n"
        "- \"distinct\": the clauses are simply unrelated in substance.\n\n"

        "Two worked examples to anchor this distinction:\n"
        "  CONTRADICTION (relation=conflict): Draft says grants require District Collector approval. "
        "Matched clause says grants require Divisional Commissioner approval for the same scheme. "
        "Same beneficiary, same scope, but the required approver is incompatible -- both cannot be "
        "followed at once. -> conflict: true, relation: \"conflict\".\n"
        "  RESTATEMENT (relation=redundant): Draft says Rs. 15,000 per polling booth shall be granted "
        "to District Collector offices for by-election expenses. Matched clause already states the "
        "same rate, same beneficiary, same purpose, in an existing GR. Nothing here is incompatible -- "
        "the draft simply reissues what already exists. -> conflict: false, relation: \"redundant\".\n\n"

        "  SCOPE CONFLICT, NOT A RESTATEMENT (relation=conflict): Draft says a grant may be used ONLY "
        "for 'voting process' expenses. Matched clause says the same grant may be used for the "
        "broader 'all election-related work' expenses. This LOOKS like a restatement -- same grant, "
        "same beneficiary, same scope of jurisdiction -- but it is NOT: the draft's word 'only' "
        "narrows what the matched GR already permits, a genuine incompatibility about what the money "
        "may be spent on, not a mere reword. Noticing the same general topic, department, or "
        "beneficiary is NOT enough to call something redundant -- you must check whether the SPECIFIC "
        "operative requirement itself (the exact rate, authority, permitted use, or deadline) is "
        "IDENTICAL, not merely adjacent, narrower, or broader. If one clause permits/requires MORE or "
        "LESS than the other for the same action, that is a conflict, not a restatement, even if both "
        "clauses are about the same scheme. -> conflict: true, relation: \"conflict\".\n\n"

        "When relation is \"redundant\", you MUST also set \"redundant_action\" to exactly one of "
        "these three (this drives the recommendation an officer will see, so pick precisely):\n"
        "  \"reference_existing\" -- the draft clause adds NOTHING beyond the existing GR; it "
        "shouldn't be issued as new operative text at all, just cited.\n"
        "    Example: draft restates an existing per-booth grant rate with no new condition -> "
        "redundant_action: \"reference_existing\".\n"
        "  \"narrow_scope\" -- the draft restates the existing policy but ALSO adds one genuinely new "
        "element (a new condition, sub-category, or extra step). Set \"new_element\" to a short, "
        "SPECIFIC phrase naming exactly what is new -- never a generic phrase like 'additional "
        "details' or 'minor changes'.\n"
        "    Example: draft restates an existing grant scheme but additionally requires quarterly "
        "utilization certificates the existing GR never mentioned -> redundant_action: "
        "\"narrow_scope\", new_element: \"quarterly utilization certificate requirement\".\n"
        "  \"supersede_renew\" -- the draft reads like an intentional renewal/update of the existing "
        "GR (e.g. the same scheme for a new financial year or a new election cycle), not an "
        "accidental duplicate.\n"
        "    Example: existing GR covered a 2025 election cycle, draft covers a 2026 cycle with the "
        "same terms -> redundant_action: \"supersede_renew\".\n"
        "When relation is NOT \"redundant\", set \"redundant_action\": null and \"new_element\": null.\n\n"

        "If relation is \"conflict\", set \"conflict\": true, identify the category (must be one of "
        "the above 10), assign severity (Low, Medium, High, Critical), specify a confidence score "
        "(0.0 to 1.0), quote the exact contradicting text from both clauses in \"evidence\", and "
        "provide a concise reason and recommendation.\n"
        "If relation is \"redundant\" or \"distinct\", set \"conflict\": false.\n\n"
        "Return ONLY a raw JSON object (no markdown, no backticks, no comments) matching this structure:\n"
        "{\n"
        "  \"beneficiary_match\": false,\n"
        "  \"scope_match\": false,\n"
        "  \"conflict\": true,\n"
        "  \"relation\": \"conflict\",\n"
        "  \"redundant_action\": null,\n"
        "  \"new_element\": null,\n"
        "  \"category\": \"Funding Conflict\",\n"
        "  \"severity\": \"Critical\",\n"
        "  \"confidence\": 0.95,\n"
        "  \"evidence\": \"Draft: '...exact quote...'. Matched: '...exact quote...'.\",\n"
        "  \"reason\": \"Detailed reason quoting both clauses.\",\n"
        "  \"recommendation\": \"Review funding provisions for consistency.\"\n"
        "}"
    )

    matched_gr_label = f"{matched_gr_id}: {matched_gr_title}"
    if matched_gr_date:
        matched_gr_label += f" (dated {matched_gr_date})"

    user_msg = (
        f"DRAFT CLAUSE:\n{draft_clause}\n\n"
        f"MATCHED CLAUSE (GR No: {matched_gr_id}, Title: {matched_gr_title}, "
        f"Date: {matched_gr_date or 'Unknown'}) -- this is a partial excerpt from a longer "
        f"document; it may not show exceptions or qualifications stated elsewhere in the same "
        f"GR:\n{matched_clause}"
    )
    if cited_references:
        refs = "; ".join(cited_references[:5])
        user_msg += f"\n\nThe matched GR itself cites/refers to: {refs}"
        user_msg += (
            "\nUse this only to judge whether the matched GR already supersedes or amends "
            "an earlier rule — do not treat it as a conflict on its own."
        )

    return system_prompt, user_msg


def _parse_verifier_reply(
    raw_reply: str,
    draft_clause: str,
    matched_gr_id: str,
    matched_gr_title: str,
    matched_clause: str,
    matched_gr_date: Optional[str],
    matched_department: Optional[str],
    source_url: Optional[str],
) -> Optional[ConflictReportItem]:
    """
    Parses one raw LLM reply into a ConflictReportItem (or None). Pulled out
    of verify_conflict_with_llm as a pure function, unchanged logic -- see
    _build_verifier_prompt's docstring for why (shared by the sync and
    async call paths).
    """
    matched_gr_label = f"{matched_gr_id}: {matched_gr_title}"
    if matched_gr_date:
        matched_gr_label += f" (dated {matched_gr_date})"

    try:
        parsed = llm.parse_json_reply(raw_reply)
        if not parsed or not isinstance(parsed, dict):
            return None

        # A "redundant" verdict is deliberately NOT a conflict (conflict stays false for
        # it -- see the ConflictReportItem.conflict backward-compatibility note below), so
        # it must be allowed past this gate on its own signal, not on parsed["conflict"].
        # If the model contradicts itself (conflict:true AND relation:redundant in the same
        # reply), conflict:true wins -- the boolean officers already rely on is the more
        # load-bearing signal, so a self-contradictory redundant label is ignored rather
        # than silently downgrading a claimed conflict.
        is_redundant = parsed.get("relation") == "redundant" and not parsed.get("conflict", False)

        if not parsed.get("conflict", False) and not is_redundant:
            return None

        category = parsed.get("category", "Policy Conflict")
        if category not in VALID_CATEGORIES:
            category = "Policy Conflict"

        # Redundant reissues aren't urgent the way a real conflict is -- default to Low
        # rather than the conflict path's High when the model doesn't specify.
        default_severity = "Low" if is_redundant else "High"
        severity = parsed.get("severity", default_severity)
        if severity not in VALID_SEVERITIES:
            severity = default_severity

        # Pre-existing latent bug, exposed more often now that redundant/distinct
        # verdicts give the model a legitimate reason to emit "evidence": null (no
        # contradiction to quote) rather than omitting the key: dict.get(k, default)
        # only applies the default when the key is ABSENT, not when it's present with
        # value null -- so this crashed on any reply with an explicit null here.
        evidence = (parsed.get("evidence") or "").strip()
        # Same null-vs-absent gap as evidence above: doesn't crash here since nothing
        # calls .strip() on it, but an explicit null would otherwise get f-string'd into
        # the literal text "None" and shown to an officer.
        reason = parsed.get("reason") or "Semantic contradiction detected by AI."
        if evidence:
            reason = f"{evidence} {reason}"

        beneficiary_match = parsed.get("beneficiary_match")
        scope_match = parsed.get("scope_match")
        if not isinstance(beneficiary_match, bool):
            beneficiary_match = None
        if not isinstance(scope_match, bool):
            scope_match = None

        if is_redundant:
            relation = "redundant"
            # The recommendation is built deterministically from matched_gr_id (a known-
            # correct function parameter) rather than trusting the model to echo the GR id
            # back accurately in freeform prose -- this guarantees recommendation is always
            # non-empty and always one of the three concrete actions, never a generic
            # placeholder, regardless of how well the model complies with the prompt.
            redundant_action = parsed.get("redundant_action")
            new_element = (parsed.get("new_element") or "").strip()
            if redundant_action == "narrow_scope" and new_element:
                recommendation = f"Narrow this clause to only the new element: {new_element}"
            elif redundant_action == "supersede_renew":
                recommendation = (
                    f"If this is intended to supersede or renew {matched_gr_id}, state that "
                    f"explicitly in the वाचा: block"
                )
            else:
                # Default / "reference_existing" / anything unrecognized -- the safest and
                # most common case when the model doesn't cleanly pick one of the three.
                recommendation = f"Reference existing GR {matched_gr_id} instead of issuing a new order"
        else:
            relation = "conflict"
            # Deterministic post-processing: if the model's own structured facts show no
            # beneficiary overlap AND no scope overlap, the raw "conflict"/severity label it
            # picked is untrustworthy (a lexical false positive) — downgrade regardless of
            # what it said. This is plain logic, not another model call. (unchanged)
            if beneficiary_match is False and scope_match is False:
                relation = "overlap"
                severity = _SEVERITY_DOWNGRADE.get(severity, "Low")
                reason = f"[Auto-downgraded: no beneficiary or scope overlap per model's own analysis] {reason}"
            recommendation = parsed.get("recommendation") or "Review clauses for consistency."

        # Same null-vs-absent gap as evidence/reason: an explicit "confidence": null would
        # pass float(None), which raises TypeError, not caught by the not-in-list guards
        # that protect category/severity. 0 is a legitimate confidence value, so this can't
        # use the `or` shorthand (0 or 0.70 would wrongly become 0.70) -- checked explicitly.
        raw_confidence = parsed.get("confidence")
        confidence = float(raw_confidence) if raw_confidence is not None else 0.70

        return ConflictReportItem(
            draft_clause=draft_clause,
            matched_gr=matched_gr_label,
            matched_clause=matched_clause,
            # Backward compatible: this field's meaning is unchanged (True only for a
            # genuine conflict). It was previously hardcoded True because returning None
            # above was the only other path; now a redundant verdict reaches this
            # constructor too, and must carry conflict=False to preserve that meaning.
            conflict=not is_redundant,
            category=category,
            severity=severity,
            confidence=confidence,
            reason=reason,
            recommendation=recommendation,
            existing_gr_id=matched_gr_id,
            existing_gr_title=matched_gr_title,
            existing_department=matched_department or "",
            existing_gr_date=matched_gr_date,
            source_url=source_url,
            relation=relation,
            beneficiary_match=beneficiary_match,
            scope_match=scope_match,
        )
    except Exception as e:
        print(f"LLM Conflict Verifier error: {e}")
        return None


def verify_conflict_with_llm(
    draft_clause: str,
    matched_gr_id: str,
    matched_gr_title: str,
    matched_clause: str,
    matched_gr_date: Optional[str] = None,
    cited_references: Optional[List[str]] = None,
    matched_department: Optional[str] = None,
    source_url: Optional[str] = None,
) -> Optional[ConflictReportItem]:
    """
    Sends the draft and matched clause to the LLM verification layer
    to check for semantic or ambiguous conflicts. Synchronous -- used by
    the single-clause resolve/re-verify route and by anything else calling
    one candidate at a time. See verify_conflict_with_llm_async for the
    batch/concurrent path used by conflict_detection.detect_cross_department_conflicts.
    """
    system_prompt, user_msg = _build_verifier_prompt(
        draft_clause, matched_gr_id, matched_gr_title, matched_clause,
        matched_gr_date, cited_references,
    )
    try:
        raw_reply = llm.call_model(system_prompt, user_msg)
    except Exception as e:
        print(f"LLM Conflict Verifier error: {e}")
        return None
    return _parse_verifier_reply(
        raw_reply, draft_clause, matched_gr_id, matched_gr_title, matched_clause,
        matched_gr_date, matched_department, source_url,
    )


async def verify_conflict_with_llm_async(
    draft_clause: str,
    matched_gr_id: str,
    matched_gr_title: str,
    matched_clause: str,
    matched_gr_date: Optional[str] = None,
    cited_references: Optional[List[str]] = None,
    matched_department: Optional[str] = None,
    source_url: Optional[str] = None,
    client: Optional[httpx.AsyncClient] = None,
) -> Optional[ConflictReportItem]:
    """
    Async twin of verify_conflict_with_llm, for conflict_detection's bounded-
    concurrency batch. Builds the identical prompt (_build_verifier_prompt)
    and parses the reply with the identical logic (_parse_verifier_reply) --
    the only difference from the sync path is awaiting llm.call_model_async
    instead of calling llm.call_model, so results are guaranteed identical
    for an identical raw LLM reply.
    """
    system_prompt, user_msg = _build_verifier_prompt(
        draft_clause, matched_gr_id, matched_gr_title, matched_clause,
        matched_gr_date, cited_references,
    )
    try:
        raw_reply = await llm.call_model_async(system_prompt, user_msg, client=client)
    except Exception as e:
        print(f"LLM Conflict Verifier error: {e}")
        return None
    return _parse_verifier_reply(
        raw_reply, draft_clause, matched_gr_id, matched_gr_title, matched_clause,
        matched_gr_date, matched_department, source_url,
    )
