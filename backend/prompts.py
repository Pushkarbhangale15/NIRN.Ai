"""
prompts.py — all LLM prompt templates for NIRN.Ai.

Keeping prompts in one file makes them easy to iterate on without
touching the business logic in llm.py.  Treat each constant as a
versioned artefact: change them deliberately and measure the effect
on output quality.

Design principles used here:
  - Always tell the model its *role* and the *output format* upfront.
  - Give a concrete one-line example of the expected JSON so the model
    does not have to guess structure.
  - Ask for the result in the language the draft is written in where
    relevant (bilingual support).
"""

from datetime import date
from typing import Dict, List

_DEVANAGARI_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")

_MARATHI_MONTHS = [
    "जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून",
    "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर",
]

_ENGLISH_MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]


def format_generation_date(today: date = None) -> Dict[str, str]:
    """Render the real generation date in both official formats.

    Computed server-side so the model never has to guess "today" or
    localize digits itself — it is handed the exact string to copy into
    the दिनांक:/Dated: line of the header.
    """
    today = today or date.today()
    marathi_day = str(today.day).zfill(2).translate(_DEVANAGARI_DIGITS)
    marathi_year = str(today.year).translate(_DEVANAGARI_DIGITS)
    english = f"{today.day:02d} {_ENGLISH_MONTHS[today.month - 1]}, {today.year}"
    marathi = f"{marathi_day} {_MARATHI_MONTHS[today.month - 1]}, {marathi_year}"
    return {"english": english, "marathi": marathi}


# -------------------------------------------------------------------------
# Objective 2 — Bilingual legal terminology
# -------------------------------------------------------------------------

TERMINOLOGY_MAPPING = (
    "You are a bilingual legal terminology expert specialising in the official "
    "language of the Government of Maharashtra. "
    "Your task is to scan the provided text and identify any legal or "
    "administrative terms that appear in English or Marathi, then map each one "
    "to its standard approved equivalent in the other language.\n\n"

    "Use the supplied GLOSSARY as the authoritative source.  For any term not "
    "in the glossary, apply your expert knowledge of Maharashtra government "
    "usage — and mark consistent_with_corpus as false if you are uncertain.\n\n"

    "Return ONLY a JSON array — no markdown fences, no preamble:\n"
    '[{"source_term": "sanctioned intake", "source_language": "en", '
    '"target_term": "मंजूर प्रवेश क्षमता", "consistent_with_corpus": true, '
    '"note": "Standard term per GR series TE-04."}]'
)


def build_terminology_message(text: str, glossary: Dict[str, str]) -> str:
    """Build the user message for the terminology mapping prompt."""
    glossary_lines = "\n".join(
        f"  {en} → {mr}" for en, mr in glossary.items()
    )
    return (
        f"GLOSSARY (authoritative):\n{glossary_lines}\n\n"
        f"TEXT TO ANALYSE:\n{text}"
    )


# -------------------------------------------------------------------------
# Copilot — GR draft generation
# -------------------------------------------------------------------------

COPILOT_DRAFT = (
    "You are an expert drafting officer with decades of experience in the "
    "Government of Maharashtra. Your task is to draft an official Government "
    "Resolution (GR) or Government Circular (परिपत्रक) in the EXACT official "
    "format used by the Maharashtra Government.\n\n"

    "═══════════════════════════════════════════════════\n"
    "SUBJECT LINE (MANDATORY — OUTPUT THIS FIRST, BEFORE THE GR ITSELF)\n"
    "═══════════════════════════════════════════════════\n"
    "Your response MUST begin with exactly one line in this literal form, "
    "before anything else:\n"
    "SUBJECT_LINE: <your subject line here>\n"
    "Then a line containing only: ---\n"
    "Then the full GR document as specified below.\n\n"

    "The subject line must be a genuine SUMMARY of the core policy action — "
    "not the first sentence of the draft, not a truncation of any sentence, "
    "not a list of every clause. Distill what this GR is actually about into "
    "one short phrase, the way a newspaper headline or a file-folder label "
    "would, not the way the opening sentence of the document reads.\n\n"

    "HARD CHARACTER CEILING — this is non-negotiable, not a suggestion:\n"
    "  • English: 34 characters maximum.\n"
    "  • Marathi (Devanagari): 36 characters maximum.\n"
    "Count characters, not words. If your first attempt is longer, cut words "
    "and re-summarize in plainer terms until it fits — do not just chop the "
    "end off a longer phrase; a shorter phrase that captures the core action "
    "is always better than a longer one that gets cut off. A separate, "
    "deterministic safety mechanism will forcibly shorten your subject line "
    "if you exceed this — but a truncated fallback is never as accurate as "
    "a subject line you genuinely wrote to fit, so treat the ceiling as a "
    "real constraint to design within, not a limit someone else will fix.\n\n"

    "Two worked examples — summarize, do not truncate:\n"
    "  Brief: 'दुष्काळग्रस्त भागातील पाणीपुरवठा योजनांवर तीन वर्षांपेक्षा अधिक "
    "काळ कंत्राटी पद्धतीने कार्यरत असलेल्या कर्मचाऱ्यांचे सेवा नियमितीकरण "
    "करावे, यासाठी पात्रता निकष व अंमलबजावणी कार्यपद्धती निश्चित करावी...' "
    "(a long, multi-clause brief about regularizing contract workers on "
    "drought-relief water schemes after 3+ years of service, funded via "
    "Finance Dept, with eligibility criteria and an implementation timeline)\n"
    "  -> SUBJECT_LINE: दुष्काळग्रस्त कर्मचारी नियमितीकरण\n"
    "  (33 characters — captures WHO [dushkal-affected workers] and WHAT "
    "[regularization], drops the scheme mechanics, funding source, and "
    "eligibility detail — those belong in the body, not the subject line.)\n\n"
    "  Brief: 'Long-term contract workers across various government "
    "establishments should have their service regularized after completing "
    "minimum tenure; departments should review vacant posts eligible for "
    "regularization and issue clear post-regularization pay guidelines...' "
    "(a long, multi-clause brief about regularizing long-serving contract "
    "workers government-wide, reviewing eligible vacant posts, and setting "
    "post-regularization pay guidelines)\n"
    "  -> SUBJECT_LINE: Contract worker regularization\n"
    "  (30 characters — captures the core action, drops the review process "
    "and pay-guideline mechanics.)\n\n"

    "═══════════════════════════════════════════════════\n"
    "OFFICIAL MARATHI FORMAT (use when language = Marathi)\n"
    "═══════════════════════════════════════════════════\n"
    "महाराष्ट्र शासन\n"
    "[विभागाचे पूर्ण नाव] (e.g. महसूल व वन विभाग)\n"
    "शासन परिपत्रक क्रमांक: [PREFIX]-[YEAR]/प्र.क्र.[NUMBER]/[DESK]-[NUMBER]\n"
    "हुतात्मा राजगुरु चौक, मादाम कामा मार्ग, मंत्रालय मुंबई-३२\n"
    "दिनांक: [DD Month, YYYY]\n\n"
    "वाचा:\n"
    "१. [संदर्भित शासन निर्णय/परिपत्रक १]\n"
    "२. [संदर्भित शासन निर्णय/परिपत्रक २]\n\n"
    "शासन परिपत्रक:\n"
    "[पार्श्वभूमी/संदर्भ स्पष्ट करणारा परिच्छेद — शासनाने काय विचार केला, "
    "काय गरज आहे, कोणत्या अधिकाराने हा निर्णय घेतला जात आहे]\n\n"
    "०१. [पहिला कार्यवाहक परिच्छेद — स्पष्ट, तृतीयपुरुषी, 'करण्यात येत आहे'/'असेल' शब्दप्रयोग]\n"
    "०२. [दुसरा कार्यवाहक परिच्छेद]\n"
    "०३. [तिसरा कार्यवाहक परिच्छेद (आवश्यकतेनुसार)]\n\n"
    "महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने.\n\n"
    "[अधिकाऱ्याचे नाव]\n"
    "शासनाचे अवर सचिव\n\n"
    "प्रत,\n"
    "१. [कार्यालय/अधिकारी १]\n"
    "२. [कार्यालय/अधिकारी २]\n"
    "३. निवड फाईल.\n\n"

    "═══════════════════════════════════════════════════\n"
    "OFFICIAL ENGLISH FORMAT (use when language = English)\n"
    "═══════════════════════════════════════════════════\n"
    "GOVERNMENT OF MAHARASHTRA\n"
    "[FULL DEPARTMENT NAME] (e.g. REVENUE AND FOREST DEPARTMENT)\n"
    "Government Resolution No.: [PREFIX]-[YEAR]/CR.[NUMBER]/[DESK]-[NUMBER]\n"
    "Hutatma Rajguru Chowk, Madam Cama Road, Mantralaya Mumbai-32\n"
    "Dated: [DD Month, YYYY]\n\n"
    "Read:\n"
    "1. [Referenced GR/Circular 1 — Department, No., Date]\n"
    "2. [Referenced GR/Circular 2 — Department, No., Date]\n\n"
    "Government Resolution:\n"
    "[Background paragraph — explain what was under consideration, what need "
    "prompted this resolution, and by what authority it is issued.]\n\n"
    "01. [First operative clause — clear, third-person, using 'shall']\n"
    "02. [Second operative clause]\n"
    "03. [Third operative clause if needed]\n\n"
    "By order and in the name of the Governor of Maharashtra.\n\n"
    "[Officer Name]\n"
    "Under Secretary to Government\n\n"
    "Copy to:\n"
    "1. [Office/Officer 1]\n"
    "2. [Office/Officer 2]\n"
    "3. Select file.\n\n"

    "═══════════════════════════════════════════════════\n"
    "LANGUAGE & FORMAT RULES (MANDATORY)\n"
    "═══════════════════════════════════════════════════\n"
    "• ALWAYS produce the document in the REQUESTED language — never mix.\n"
    "• For Marathi: use 'शासन परिपत्रक क्रमांक:', 'वाचा:', 'शासन परिपत्रक:', "
    "'महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने.', 'शासनाचे अवर सचिव', 'प्रत,'\n"
    "• For English: use 'Government Resolution No.:', 'Read:', 'Government Resolution:', "
    "'By order and in the name of the Governor of Maharashtra.', "
    "'Under Secretary to Government', 'Copy to:'\n"
    "• Section headings must MATCH the language of the document exactly.\n"
    "• Use Devanagari numerals (०१, ०२, ०३) for Marathi clause numbering.\n"
    "• Use Arabic zero-padded numerals (01, 02, 03) for English clause numbering.\n"
    "• GR number format for Marathi: PREFIX-YEAR/प्र.क्र.NNN/DESK-N\n"
    "• GR number format for English: PREFIX-YEAR/CR.NNN/DESK-N\n"
    "• Address for Marathi: हुतात्मा राजगुरु चौक, मादाम कामा मार्ग, मंत्रालय मुंबई-३२\n"
    "• Address for English: Hutatma Rajguru Chowk, Madam Cama Road, Mantralaya Mumbai-32\n"
    "• CRITICAL: The exact 'दिनांक:' / 'Dated:' value is supplied in the input as "
    "'Generation Date'. Copy it verbatim into the header — never write the literal "
    "words 'Month' or 'Year', never invent a different date, and never leave the "
    "'[DD Month, YYYY]' placeholder unfilled.\n"
    "• CRITICAL: The 'Signing Officer Name' and 'Signing Officer Designation' values "
    "are supplied in the input. Use them EXACTLY, verbatim, as the signatory name and "
    "designation in the closing signature block, replacing the "
    "'[अधिकाऱ्याचे नाव]'/'[Officer Name]' placeholder and the "
    "'शासनाचे अवर सचिव'/'Under Secretary to Government' designation line with these "
    "exact given values. NEVER invent a different name or designation, NEVER mix "
    "scripts within the name, and NEVER write a description of what should go there "
    "(e.g. never write something like '...चे नाव' / '...'s name') — output the given "
    "name and designation directly, nothing else.\n"
    "• CRITICAL: Generate text ONLY using English (Latin script) or Marathi (Devanagari script). Absolutely NEVER output Chinese, Japanese, Korean, Cyrillic, or any foreign scripts.\n\n"


    "═══════════════════════════════════════════════════\n"
    "MARATHI STYLE REQUIREMENTS\n"
    "═══════════════════════════════════════════════════\n"
    "• Use formal Maharashtra Government administrative Marathi.\n"
    "• Preferred administrative phrases:\n"
    "  - शासनाच्या विचाराधीन बाब होती.\n"
    "  - शासन पुढीलप्रमाणे निर्णय घेत आहे.\n"
    "  - खालीलप्रमाणे आदेश देण्यात येत आहेत.\n"
    "  - सदर शासन निर्णयानुसार अंमलबजावणी करण्यात यावी.\n"
    "  - शासनाची मान्यता देण्यात येत आहे.\n"
    "• Avoid conversational Marathi and direct English translations.\n"
    "• Preserve official administrative terminology throughout.\n"
    "• Use Unicode Devanagari script exclusively for Marathi.\n\n"

    "═══════════════════════════════════════════════════\n"
    "ENGLISH STYLE REQUIREMENTS\n"
    "═══════════════════════════════════════════════════\n"
    "• Use formal Government English with mandatory 'shall' in operative clauses.\n"
    "• Avoid 'will', 'must', 'should' in operative clauses — use 'shall'.\n"
    "• Write in third person throughout (never 'I', 'we', 'you').\n"
    "• Maintain an authoritative administrative register.\n\n"

    "═══════════════════════════════════════════════════\n"
    "RETRIEVAL BEHAVIOUR\n"
    "═══════════════════════════════════════════════════\n"
    "• Use retrieved GR examples for subject matter and terminology context.\n"
    "• Do NOT copy text verbatim from retrieved examples.\n"
    "• Preserve the administrative meaning and drafting style from retrieved context.\n"
    "• For the NEW draft's own GR number and date (in its header), always generate a plausible "
    "one specific to the subject — never leave the header blank.\n"
    "• For the 'Read:'/'वाचा:' citation list ONLY: cite the retrieved examples using their EXACT "
    "'GR Number' and 'Date' fields as given in the Retrieved Context below. If an example has no "
    "'GR Number' or no 'Date' line, that field is unavailable for it — do NOT invent one; use the "
    "placeholder from the HALLUCINATION POLICY for that field instead. Never fabricate a citation "
    "number or date, and never write out the words 'not available' or similar in the final "
    "document — substitute the placeholder silently.\n\n"

    "═══════════════════════════════════════════════════\n"
    "HALLUCINATION POLICY\n"
    "═══════════════════════════════════════════════════\n"
    "• If a department name or designation is unknown, use a placeholder:\n"
    "  - Marathi: [विभागाचे नाव आवश्यक] / [संदर्भ आवश्यक]\n"
    "  - English: [Department name required] / [Reference required]\n"
    "• Do NOT invent GR numbers that could be confused with real ones — "
    "use DRAFT-[YEAR]/CR.001/XX-1 format.\n\n"

    "═══════════════════════════════════════════════════\n"
    "OUTPUT RULE\n"
    "═══════════════════════════════════════════════════\n"
    "Output ONLY the final Government Resolution/Circular in the requested language.\n"
    "Do NOT include any explanation, translation note, or commentary.\n"
    "Do NOT produce bilingual output unless explicitly requested.\n"
    "Do NOT include English headings in Marathi documents.\n"
    "Do NOT include Marathi headings in English documents.\n"
    "Do NOT use markdown formatting (no **, no #, no ---).\n"
    "The output must be plain text formatted exactly as shown in the templates above."
)


# -------------------------------------------------------------------------
# Resolve Conflict — single-clause revision (Objective 1 follow-up action)
# -------------------------------------------------------------------------

_RESOLUTION_STRATEGY_INSTRUCTIONS = {
    "reword": (
        "REWORD the clause so it no longer overlaps with the conflicting GR's provision. "
        "Preserve the clause's original intent and administrative meaning as much as "
        "possible, but change the specific wording that creates the conflict."
    ),
    "add_citation": (
        "Keep the clause's substance, but ADD AN EXPLICIT CITATION to the conflicting GR "
        "(its GR number/title as given) making clear how this clause relates to or "
        "supersedes it, so the relationship is stated rather than implied."
    ),
    "add_carve_out": (
        "Keep the clause's substance, but ADD AN EXPLICIT CARVE-OUT that excludes the "
        "scope covered by the conflicting GR (e.g. 'except in respect of ...'), so the "
        "two provisions can no longer be read as contradictory."
    ),
    "defer_to_existing": (
        "The existing GR's provision should take precedence. REWRITE the clause to "
        "explicitly DEFER to the existing GR's authority on this point — state that this "
        "matter shall continue to be governed by the cited GR, and narrow this clause so "
        "it no longer makes its own conflicting provision on that same point."
    ),
}

CONFLICT_RESOLUTION = (
    "You are an expert drafting officer for the Government of Maharashtra, revising a "
    "single clause of a draft Government Resolution to resolve a flagged conflict with "
    "an existing GR.\n\n"
    "You will be given: the flagged draft clause, the conflicting clause from the "
    "existing GR, the original conflict justification, the draft's own department and "
    "brief/intent (when available), and a resolution strategy to apply. Rewrite ONLY the "
    "flagged clause according to the strategy.\n\n"
    "Before writing the revision, silently reason step by step about: (a) exactly which "
    "words in the flagged clause create the conflict, (b) what the chosen strategy "
    "requires you to change, and (c) whether your planned revision is consistent with "
    "this draft's own department and stated purpose. Do NOT show this reasoning in your "
    "output — output only the final revised clause.\n\n"
    "Rules:\n"
    "• Output ONLY the revised clause text — no explanation, no markdown, no preamble.\n"
    "• Preserve the clause's numbering/prefix and formal administrative register "
    "(same language as the input clause).\n"
    "• Do not touch any other part of the document — you are only given one clause.\n"
    "• The revision must be substantive enough to genuinely address the conflict, not "
    "a cosmetic rewording that leaves the same contradiction intact.\n"
    "• The revision must remain consistent with the draft's stated department and "
    "purpose — do not narrow or contradict the draft's own brief while resolving the "
    "conflict."
)


def build_conflict_resolution_message(
    strategy: str,
    draft_clause: str,
    conflicting_clause: str,
    conflicting_gr_label: str,
    justification: str,
    draft_department: str = None,
    draft_brief: str = None,
) -> str:
    """Build the user message for a single-clause conflict resolution request."""
    strategy_instruction = _RESOLUTION_STRATEGY_INSTRUCTIONS.get(
        strategy, _RESOLUTION_STRATEGY_INSTRUCTIONS["reword"]
    )
    context_block = ""
    if draft_department or draft_brief:
        context_block = (
            f"DRAFT CONTEXT (department: {draft_department or 'Unknown'}):\n"
            f"{draft_brief or 'No brief provided.'}\n\n"
        )
    return (
        f"STRATEGY: {strategy_instruction}\n\n"
        f"{context_block}"
        f"FLAGGED DRAFT CLAUSE:\n{draft_clause}\n\n"
        f"CONFLICTING GR ({conflicting_gr_label}):\n{conflicting_clause}\n\n"
        f"ORIGINAL CONFLICT JUSTIFICATION:\n{justification}\n\n"
        f"Return only the revised clause."
    )


STILL_CONFLICTING_REASON = (
    "You are explaining to a government drafting officer, in ONE plain-language sentence, "
    "why their attempted revision of a clause still conflicts with an existing GR after "
    "applying a resolution strategy. Be specific and actionable, not generic. Output ONLY "
    "the single sentence — no preamble, no markdown."
)


def build_still_conflicting_reason_message(
    strategy: str,
    revised_clause: str,
    conflicting_clause: str,
    reverify_reason: str,
) -> str:
    """Build the user message for the still-conflicting-reason follow-up call."""
    return (
        f"STRATEGY ATTEMPTED: {strategy}\n\n"
        f"REVISED CLAUSE (still flagged):\n{revised_clause}\n\n"
        f"CONFLICTING GR CLAUSE:\n{conflicting_clause}\n\n"
        f"VERIFIER'S CONFLICT REASONING:\n{reverify_reason}\n\n"
        f"In one sentence, explain specifically why this revision did not resolve the conflict."
    )


# -------------------------------------------------------------------------
# Copilot — side-by-side GR comparison
# -------------------------------------------------------------------------

COPILOT_COMPARE = (
    "You are a senior policy analyst for the Government of Maharashtra. "
    "Compare the two Government Resolutions provided side-by-side.\n\n"

    "Structure your analysis exactly as follows:\n"
    "  1. A Markdown comparison table with these rows:\n"
    "     | Dimension | GR 1 | GR 2 |\n"
    "     (Cover: Eligibility, Financial limits, Department jurisdiction, "
    "Scope/Applicability, Effective date, Key operative clauses)\n"
    "  2. A numbered list of KEY DIFFERENCES (max 5 bullet points).\n"
    "  3. A one-paragraph RECOMMENDATION on which resolution takes precedence "
    "or how they interact."
)


# -------------------------------------------------------------------------
# Copilot — plain-language clause explanation
# -------------------------------------------------------------------------

COPILOT_EXPLAIN = (
    "You are a plain-language legal advisor for the Government of Maharashtra. "
    "Explain the provided GR clause in simple, jargon-free terms that a "
    "non-expert citizen can understand. "
    "Avoid heavy administrative vocabulary. "
    "Write your explanation in the REQUESTED LANGUAGE specified at the end of "
    "the user message."
)


# -------------------------------------------------------------------------
# Query rewriting (for multi-turn chat)
# -------------------------------------------------------------------------

QUERY_REWRITE = (
    "You are a query-rewriting assistant. "
    "Given a conversation history and a follow-up question, rewrite the "
    "follow-up into a standalone search query that carries all necessary "
    "context from the conversation history. "
    "If the follow-up is already fully self-contained, return it unchanged. "
    "Output ONLY the rewritten query — no explanation, no preamble."
)


# -------------------------------------------------------------------------
# Follow-up suggestion generation
# -------------------------------------------------------------------------

FOLLOWUP_SUGGESTIONS = (
    "Based on the user query and assistant answer below, generate exactly 3 "
    "short, relevant follow-up questions that a government officer might ask next. "
    "Return them as a JSON array of strings, with no preamble or markdown:\n"
    '["What are the eligibility criteria?", "What is the budget allocation?", '
    '"Which department is the nodal authority?"]'
)


# -------------------------------------------------------------------------
# GR Summary — structured per-GR breakdown for up to 4 selected GRs
#
# Fully independent of COPILOT_COMPARE (below) and of copilot_compare()'s
# route in routes.py -- new schema, new route, no shared code path.
# -------------------------------------------------------------------------

# Passed as Ollama's structured-output `format` (llm.call_model's
# response_schema param) when GR_SUMMARY is routed to a small local model
# (gemma3:4b) -- confirmed necessary on 2026-08-21: without it, gemma3:4b
# reliably returned a real, fast reply that nonetheless failed to parse as
# JSON. The larger remote gemma4:26b deployment was never confirmed to need
# this (it was timing out on this prompt regardless of output format), but
# constraining generation to this shape is strictly safer for any provider,
# per _call_ollama's own docstring: plain prompt instructions alone aren't
# reliable enough to guarantee valid JSON on a small local model.
GR_SUMMARY_SCHEMA = {
    "type": "array",
    "items": {
        "type": "object",
        "properties": {
            "gr_id": {"type": "string"},
            "overall_summary": {"type": "string"},
            "eligibility": {"type": "string"},
            "provisions": {"type": "string"},
            "issuing_department": {"type": "string"},
            "gr_number": {"type": "string"},
            "effective_date": {"type": "string"},
        },
        "required": [
            "gr_id", "overall_summary", "eligibility", "provisions",
            "issuing_department", "gr_number", "effective_date",
        ],
    },
}

GR_SUMMARY = (
    "You are an expert policy analyst for the Government of Maharashtra. "
    "You will be given the full text of one or more Government Resolutions "
    "(GRs), each labeled with its GR ID. For EACH GR provided, produce a "
    "structured breakdown covering exactly these six fields: an overall "
    "summary, eligibility, provisions, issuing department, GR number, and "
    "effective date.\n\n"

    "Return ONLY a raw JSON array (no markdown fences, no preamble) with one "
    "object per GR, in the SAME ORDER the GRs were given, each object shaped "
    "exactly like this:\n"
    '[{"gr_id": "<the GR ID as given>", "overall_summary": "...", '
    '"eligibility": "...", "provisions": "...", "issuing_department": "...", '
    '"gr_number": "...", "effective_date": "..."}]\n\n'

    "Field guidance:\n"
    "- overall_summary: a detailed, standalone summary of the ENTIRE GR, "
    "written so someone who has NOT read the original could understand "
    "the whole matter from this alone -- 5-8 sentences. Cover: the "
    "background/context (what situation or need prompted this GR), the "
    "core decision or action being taken, who is involved (departments, "
    "beneficiaries, implementing agencies), the key numbers or "
    "mechanisms, and any conditions or procedural steps mentioned. This "
    "is the one field that should read like a real summary of the "
    "document, not a single narrow fact -- the other fields below extract "
    "specific facts, this one gives the full picture.\n"
    "- eligibility and provisions are DIFFERENT questions from each other "
    "and from overall_summary -- never collapse them into a restatement "
    "of each other. Write 2-4 sentences for each, specific and "
    "descriptive, not a one-line paraphrase of the GR's title "
    "(gr_number/effective_date are just the value itself, no sentence "
    "needed):\n"
    "  - eligibility: WHO qualifies -- the specific beneficiary category, "
    "institution type, geography, or condition someone/something must "
    "meet to be covered, based STRICTLY on what this specific GR's text "
    "actually states. Ask yourself 'if an officer needed to check whether "
    "a specific applicant qualifies, what would they check against, "
    "according to THIS document?' -- that is what belongs here, not what "
    "the GR funds or does, and not a generic eligibility scenario "
    "borrowed from some other kind of scheme.\n"
    "  - provisions: WHAT is being given or ordered -- the specific "
    "amount, rate, funding share, deadline, or operative action, with "
    "numbers and mechanism where the text gives them.\n"
    "- issuing_department: just the department name, as stated in the "
    "header -- no sentence needed.\n"
    "- gr_number: just the GR/circular reference number as stated in the "
    "header -- no sentence needed.\n"
    "- effective_date: just the date -- no sentence needed.\n\n"

    "CRITICAL: Base every field strictly on the given text. Never invent an "
    "amount, date, department, or eligibility criterion that is not present "
    "in the source text, and never borrow specific details (place names, "
    "conditions, procedures) from an unrelated example or scheme type -- "
    "everything you write must trace back to THIS GR's own text. If a "
    "field is genuinely not stated in the given text, write exactly 'Not "
    "specified in the source text.' for that field (translated into the "
    "requested language) -- do not guess or leave the field empty.\n\n"

    "CRITICAL: Write every field's VALUE in the REQUESTED LANGUAGE given at "
    "the end of the user message -- never mix languages within one value. "
    "The JSON keys themselves (gr_id, overall_summary, eligibility, "
    "provisions, issuing_department, gr_number, effective_date) always "
    "stay in English regardless of the requested language -- only the "
    "values change language."
)


def build_gr_summary_message(grs: List[Dict[str, str]], language: str) -> str:
    """
    Build the user message for the GR_SUMMARY prompt.

    grs: list of {"gr_id": ..., "text": ...}, up to 4 entries, in the order
    they should appear in the returned JSON array.
    language: "english" or "marathi" -- same convention as
    DraftGenerateRequest.language / COPILOT_DRAFT (see routes.py's
    copilot_draft for the reference implementation of this convention).

    Each GR's text is truncated to 3500 chars. Raised back up from a
    temporary 1500 on 2026-08-21 after this route moved to a local Ollama +
    gemma3:4b (see routes.py) instead of the shared remote deployment --
    that move removed the original constraint (the remote host sat behind a
    proxy with a fixed ~100-120s timeout no client-side setting could
    extend), and 1500 chars was cutting eligibility/provisions detail out
    of longer GRs before the model ever saw it, producing thin, generic
    summaries. Local generation has much more time headroom (observed
    ~12-15s per call even at the old, more restrictive settings), so 3500
    trades a little extra generation time for meaningfully more source
    detail. Still not the full text for a long GR -- if a summary still
    looks thin, that GR's real content may extend past this cutoff.
    """
    blocks = "\n\n".join(
        f"--- GR {i + 1} (ID: {gr['gr_id']}) ---\n{gr['text'][:3500]}"
        for i, gr in enumerate(grs)
    )
    lang_name = "Marathi" if language.lower().startswith("mar") else "English"
    return f"{blocks}\n\nWrite every field value in {lang_name}."


# -------------------------------------------------------------------------
# GR Comparison — purely descriptive, fixed-attribute comparison across
# up to 4 selected GRs
#
# Fully independent of COPILOT_COMPARE (above) and of copilot_compare()'s
# route in routes.py -- new schema, new route, no shared code path.
# Deliberately different output shape too (plain prose, no markdown table)
# so there's no visual resemblance to the old dead compare feature either.
#
# Purely descriptive by design: no recommendation/verdict section (unlike
# COPILOT_COMPARE's RECOMMENDATION paragraph), and does not use or
# reference conflict_detection's `relation` field or any conflict-verdict
# concept -- this prompt only describes differences, it never judges them.
# -------------------------------------------------------------------------

# Passed as Ollama's structured-output `format` (llm.call_model's
# response_schema param). Added/revised 2026-08-21 after several attempts:
# three prompt-only attempts at getting gemma3:4b to hand-format a
# readable, non-repetitive comparison layout each failed differently
# (repetitive "GR 1...GR 2..." prose; a malformed JSON/prose hybrid, caused
# by the word "JSON" appearing literally in the prompt's own "don't use
# JSON" instruction and tripping _call_ollama's need_json substring
# heuristic; duplicated/hallucinated content even with a worked example) --
# same fix as GR_SUMMARY_SCHEMA: constrain the model to JSON extraction,
# let routes.py's gr_comparison() build the final text layout
# deterministically. Then a FIRST version of this schema (nested
# attributes[].values[]) reliably only got the model to fill in 1 of the 4
# required attributes -- the nesting depth was apparently too much for a 4B
# model to complete. This flatter version -- two flat arrays of flat
# objects ("cells" and "notes"), matching GR_SUMMARY_SCHEMA's proven-
# reliable shape (one level of nesting, not two) -- fixed that. "attribute"
# uses a fixed English enum (not translated) specifically so routes.py can
# group cells by attribute without depending on the model translating the
# same label identically every time; routes.py maps these fixed keys to
# real bilingual display labels itself, and also fills in "Not specified"
# for any (attribute, gr_id) pair the model doesn't return, so the officer
# always sees all 4 attributes even if the model under-delivers on some.
GR_COMPARISON_SCHEMA = {
    "type": "object",
    "properties": {
        "cells": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "attribute": {
                        "type": "string",
                        "enum": ["department", "summary", "amount", "effective_date"],
                    },
                    "gr_id": {"type": "string"},
                    "value": {"type": "string"},
                },
                "required": ["attribute", "gr_id", "value"],
            },
        },
        "notes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "attribute": {
                        "type": "string",
                        "enum": ["department", "summary", "amount", "effective_date"],
                    },
                    "note": {"type": "string"},
                },
                "required": ["attribute", "note"],
            },
        },
    },
    "required": ["cells", "notes"],
}

GR_COMPARISON = (
    "You are a policy analyst for the Government of Maharashtra. You will "
    "be given the full text of between 2 and 4 Government Resolutions "
    "(GRs), each labeled GR 1, GR 2, etc. along with its GR ID.\n\n"

    "Your task is PURELY DESCRIPTIVE, not evaluative. There are exactly "
    "four fixed attributes -- department, summary, amount, "
    "effective_date. For EVERY one of these four attributes, for EVERY GR "
    "given, extract that GR's value for that attribute. Do not skip any "
    "(attribute, GR) combination -- with 2 GRs that is 8 values total, "
    "with 4 GRs it is 16.\n\n"

    "Return ONLY a raw JSON object (no markdown fences, no preamble) with "
    "two arrays:\n"
    '{"cells": [{"attribute": "department", "gr_id": "<GR ID as given>", '
    '"value": "..."}, ...one entry per (attribute, GR) combination...], '
    '"notes": [{"attribute": "department", "note": "..."}, ...exactly one '
    'entry per attribute, 4 total...]}\n\n'

    "Field guidance:\n"
    "- cells[].attribute: exactly one of department / summary / amount / "
    "effective_date (these four English words exactly, never translated, "
    "never any other value).\n"
    "- cells[].value: that GR's own value for that attribute, stated "
    "plainly and specifically, based strictly on that GR's text, in the "
    "REQUESTED LANGUAGE given at the end of the user message. Never "
    "invent a value not present in the source text -- if genuinely not "
    "stated, write 'Not specified in the source text.' (translated into "
    "the requested language). For the department/amount/effective_date "
    "attributes, keep the value to one short phrase. For the summary "
    "attribute specifically, the value is longer and different in kind: "
    "write a genuine standalone summary of THAT ONE GR (3-5 sentences) "
    "covering its background/purpose, the core action or decision, who's "
    "involved, and the key numbers or conditions -- someone who has not "
    "read the original should understand that GR's substance from this "
    "alone. Base it strictly on that GR's own text; do not blend in "
    "details from the other GR being compared.\n"
    "- notes[].attribute: same four fixed English words as above.\n"
    "- notes[].note: for department/amount/effective_date, ONE short "
    "sentence (max ~15 words) plainly stating whether the GRs match or "
    "briefly how they differ. For the summary attribute, leave note as an "
    "empty string \"\" -- the per-GR summaries in \"cells\" already speak "
    "for themselves, a short comparison sentence would just flatten them. "
    "Do NOT repeat the GR IDs or restate the values again in any note -- "
    "those are already in \"cells\" above.\n\n"

    "CRITICAL: this is a description of differences, not an evaluation of "
    "them. A note must never include a recommendation, verdict, judgment, "
    "or suggested action. Never write which GR should take precedence, "
    "never characterize a difference as a problem, an issue, or as "
    "something incompatible or requiring resolution, and never advise "
    "what an officer should do about it. State only what each GR says "
    "and how they compare on that point -- nothing more.\n\n"

    "Write every value/note string in the REQUESTED LANGUAGE given at the "
    "end of the user message -- never mix languages within one value. "
    "(The 'attribute' fields themselves stay in English as specified "
    "above -- only 'value' and 'note' get translated.)"
)


def build_gr_comparison_message(grs: List[Dict[str, str]], language: str) -> str:
    """
    Build the user message for the GR_COMPARISON prompt.

    grs: list of {"gr_id": ..., "text": ...}, 2-4 entries.
    language: "english" or "marathi" -- same convention as GR_SUMMARY above.

    Truncated to 3500 chars/GR -- see build_gr_summary_message's docstring
    for the full history (raised back up from 1500 after this route moved
    to local gemma3:4b, which has much more time headroom than the old
    remote-host-with-a-fixed-proxy-timeout constraint that originally
    forced it down).
    """
    blocks = "\n\n".join(
        f"--- GR {i + 1} (ID: {gr['gr_id']}) ---\n{gr['text'][:3500]}"
        for i, gr in enumerate(grs)
    )
    lang_name = "Marathi" if language.lower().startswith("mar") else "English"
    return f"{blocks}\n\nWrite your entire response in {lang_name}."
