# Brief Block — Fixing "Not Justified" for English Text

**Outcome: root cause confirmed (content-coincidental, not script-conditional),
fix applied, verified on the exact reported example plus English/Marathi/mixed
regression checks.**

## Grounding

1. Re-read `buildBriefBlockHtml()` (from `brief_topright_justify_fix.md`):
   confirmed the technique is character-count-based `&nbsp;` padding between
   words within full (4-word) lines, targeting the character length of the
   **naturally longest full line already present in that same brief** — not
   `text-align: justify`, not flexbox (both were ruled out in the prior task
   because this editor's ProseMirror schema only preserves `text-align` on
   paragraphs).
2. Checked the actual code for any language-conditional branching:
   **there is exactly one code path, with no `if (language === ...)` or
   similar branch anywhere in the function.** English and Marathi briefs run
   through identical logic. This immediately rules out "excluding English via a
   conditional" as the cause.

## Root cause — confirmed with real numbers, not guessed

Ran the exact reported example through the actual (pre-fix) logic:

```
input: "Policy on remote work and flexible hours for IT department staff"
wordGroups: [Policy on remote work] [and flexible hours for] [IT department staff]
full line natural lengths: [21, 22]  ->  target = 22 (the naturally-longest one)
deficits: [1, 0]
```

**The bug**: the target was only ever as large as whatever the brief's own
longest full line happened to naturally be. For this specific brief, the two
full lines are already almost the same length (21 vs. 22 characters) — so the
"padding needed" came out to a single `&nbsp;` character in the whole block.
One extra space between two words is visually negligible, which is exactly
what was reported: right edge straight (unchanged, always was), left edge
still effectively ragged, because there was next to nothing pushing it into
alignment.

**Is this script-specific?** No — verified directly, not assumed. Ran the same
analysis on:
- A Marathi sentence deliberately constructed to have similarly-close natural
  line lengths (22/24/24 chars) → deficits `[2, 0, 0]`, the **identical failure
  mode** on Marathi text.
- The English brief already used as a test case in the *previous* task
  (`"Establish a helpline number for..."`) → natural lengths 27/21/18, deficits
  `[0, 6, 9]` — **substantial, clearly-visible padding**, on English text.
- The real Marathi `DEFAULT_BRIEFS` Healthcare brief → natural lengths
  27/34/21/38/34, deficits up to 17 — also substantial.

This is conclusive: **the same single code path produces either strong or
negligible padding purely depending on how much the specific brief's own line
lengths happen to vary naturally** — completely independent of script. It
happened to surface as "English is broken" because the reported example's
particular wording produced unusually low natural variance, not because of
anything English-specific. The investigation's third hypothesis ("was English
ever actually tested?") is close but not quite it either — English *was*
tested in the prior task and worked correctly there; this is a genuine,
previously-untested **edge case** (small natural variance) that any language's
text could trigger, not a language gap.

## Fix applied

Inflate the padding target by a fixed minimum amount per word-gap, so every
full line always gets a guaranteed, visible stretch — instead of only
whatever deficit happens to exist against the brief's own naturally-longest
line:

```diff
   const fullGroupLengths = wordGroups
     .filter((words) => words.length === BRIEF_WORDS_PER_LINE)
     .map((words) => words.join(' ').length);
-  const targetLength = fullGroupLengths.length ? Math.max(...fullGroupLengths) : 0;
+  const naturalMaxLength = fullGroupLengths.length ? Math.max(...fullGroupLengths) : 0;
+  const MIN_EXTRA_SPACES_PER_GAP = 2;
+  const gapsPerFullLine = BRIEF_WORDS_PER_LINE - 1;
+  const targetLength = fullGroupLengths.length
+    ? naturalMaxLength + MIN_EXTRA_SPACES_PER_GAP * gapsPerFullLine
+    : 0;
```

Every full line still ends up at the exact same final character length as
every other full line (straight edges preserved, by construction, same as
before) — the only change is that the shared target is now always at least
`MIN_EXTRA_SPACES_PER_GAP` (2) `&nbsp;` characters per gap larger than the
naturally-longest line, so **no full line can ever end up with zero or
near-zero padding just because the brief's content happened to already be
close to equal-length.** Still no `text-align: justify`, no flexbox, no new
TipTap extension — same schema-safe `text-align: right` + `&nbsp;` mechanism
as before, one path, no per-language logic.

## Verification

Ran the real (fixed) logic against the exact bug-report text plus the full
regression set:

**English (bug report) — now fixed:**
```
Policy   on  remote  work      [28 chars, was 22 -- now visibly padded]
and  flexible  hours  for      [28 chars, was 22 -- now visibly padded, was previously UNPADDED at all]
IT department staff            [19 chars -- correctly still unpadded, partial line]
```
Both full lines now reach an equal, larger target with clearly visible extra
spacing on *every* gap — not just the one line that previously got a single
character.

**English (prior task's brief) — improved, no regression:** all three full
lines now padded (previously one of the three, the naturally-longest, got
zero padding); still all equal length; partial line still untouched.

**Marathi (`DEFAULT_BRIEFS` Healthcare) — no regression:** all five full lines
padded and equal (previously one had zero padding); partial line unchanged.

**Mixed English+Marathi — no regression:** same pattern, all full lines now
consistently padded.

**Short brief (< 4 words) and single-full-line brief (exactly 4 words):**
both still behave correctly — short brief renders as one unpadded natural
line; a lone 4-word brief now gets the fixed minimum stretch (6 `&nbsp;`
total) applied to itself, since the target is no longer purely
self-referential to "the other lines" (there are none) but includes the fixed
buffer regardless. Flagging this as a minor, deliberate behavior change from
the previous task: a whole-brief-in-one-line case now gets a small, bounded,
consistent stretch rather than no stretch at all. This is bounded and modest
(a fixed 6-character addition, not a percentage-of-page-width stretch), so it
reads as intentional letter-spacing rather than a broken layout — but noting
it explicitly since it's a change in behavior for that specific edge case.

**Full-document check**: rebuilt the complete `formattedHtml` (brief block +
`convertGRToHTML(...)`) using the exact bug-report brief against a real
generated draft — masthead, `वाचा:`, and clause markers all still present and
unchanged after the brief block.

## Files touched

- `frontend/src/components/drafting/DraftViewer.jsx` (`buildBriefBlockHtml()`
  only — the `targetLength` computation)

**Not touched**: no new TipTap extension, `grFormat.js`, `pdfExport.js`,
`export_docx.py`, anything in `backend/`, or the separate signature-block
work. PDF export continues to inherit this change automatically, same as
prior tasks (`generateGRDocumentPDF` serializes the live editor's actual
HTML).

## Remaining honest caveat (carried over, still true)

This is still a character-count approximation, not pixel-perfect
justification — that fundamental limitation from the previous task is
unchanged; this fix addresses a specific failure mode (negligible padding on
low-variance content) within that approximation, not the approximation's
inherent imprecision itself. If genuinely pixel-perfect justification is
needed later, that still requires the bigger change flagged previously (a
custom TipTap extension plus live DOM measurement), which remains unverifiable
without a browser-automation tool in this environment.
