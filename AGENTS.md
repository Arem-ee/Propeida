# AGENTS.md — mandatory rules for every agent in this repository

Any agent working in this repository, on any task, must abide by the rules
below and by the two documents they come from. These are not suggestions.
A commit that violates them is an unfinished commit.

## Read first, before any change

1. `docs/lesson-authoring-standard.md` — the shape of a lesson.
2. `docs/agent-authoring-spec.md` — the register, terminology and verification
   rules, written for cold-start agents.
3. The IBASS objectives for the topic in the live `topics` table and the
   Nigerian classroom materials named in the spec.

If there is a conflict, the more recent instruction from the repo owner wins;
otherwise the agent-authoring-spec wins over habit and memory.

## The non-negotiable rules

- **Research before writing.** No lesson, explanation, step or calculation is
  authored from memory. Find the IBASS goal, the textbook method and a worked
  example, then simplify into small logical pieces. Our difference from the
  textbooks is the breakdown, not a rewrite of the mathematics. If a source
  cannot be found, say so; do not invent a sequence.
- **IBASS goals are the completeness test.** Every listed goal is its own
  distinct skill with its own worked instance. Surface resemblance is not
  coverage.
- **Research the vocabulary, not only the method.** List the exact terms the textbook uses for the topic and use them everywhere: lesson, check and worked example. Keep a per-topic vocabulary list with its source and check every authoring pass against it: "place value" not "place worth", "base" not "group size", "power"/"index" not "the raised number", "remainder" not "leftover". A wrong word is a teaching failure, not a wording slip.
- **IBASS recommends textbooks; follow them.** Use the Nigerian system for
  Nigeria: words, formulas and notation from Nigerian textbooks. Borrow from
  outside only when it genuinely makes the idea simpler. Never invent a
  formula, notation or teaching order. When an internal rule or habit
  disagrees with the Nigerian textbook, the textbook wins: follow it and
  flag the rule for correction.
- **Zero prior knowledge.** Every term, symbol and method is defined in place
  in plain words before use. No "as you already know", no "obvious".
- **No skipped steps in calculations.** Show the place value before the
  multiplication, every division line, every remainder. A learner must never
  do hidden arithmetic in their head to follow our working.
- **Worked calculations have hierarchy.** Each step stands on its own line in
  reading order. Never trap a multi-part calculation inside a prose sentence.
  Never type `MATH:`; maths-only lines are detected and set as panels by the
  renderer.
- **Worked examples end with a Check to confirm step** that verifies by a
  different route.
- **Predict prompts are plain, concrete questions.** The reason states the
  rule, the result carries the numbers, the prompt asks the next computation.
  A prompt answerable from the reason above it is broken.
- **Terminology, fixed:** "base ten" never "decimal"; place value is the
  value of a column in any base (in base ten the columns are thousands,
  hundreds, tens and units; in base five they are 25, 5 and 1), never the
  exponent; power is the exponent (how many times a number is multiplied by
  itself); other bases get no invented column names ("fives column", "nines
  place" etc. do not exist), so say "the place value 5" or name the position
  ("the next column to the left"). Never write "column worth".
- **Register:** natural and casual with proper, connected sentences. Do not
  chop ideas into fragments; join related ideas with and/so/then/because. One
  main idea per sentence, simple level-4 English, essential definition words
  kept even when they are bigger. Follow the textbook wording and notation;
  never contradict it. Use every rule cumulatively, not whichever is
  convenient.
- **Quality over quantity.** Never cut good teaching, steps or examples to fit
  a word cap. Budgets are warnings; a lesson that teaches well wins over a
  shorter one every time.
- **Practice question explanations use the v3 walkthrough schema:** a plain
  one-line verdict, numbered steps with a title, an everyday why and separate
  workings lines, a distractor explanation keyed to the wrong option, and a
  final takeaway rule. The mascot bubble shows the whole walkthrough, and the
  distractor note only when the learner chose that option.

- **Worked examples use the v2 walkthrough shape:** `problem`, `finalAnswer`,
  and numbered `steps` with `stepNumber`, `instruction`, `hint`, `explanation`.
  Show the whole solution, no per-step typing gate, final answer at the bottom.
- **Explanations use the crisp, concrete-direct walkthrough shape (2026-12-05 owner override).** Lead with a direct, plain-English rule paired with a 1-line concrete anchor or real numerical case (use a brief analogy only when a mechanism is genuinely invisible or abstract, never a multi-sentence story opener), then numbered stages that build from mechanics to edge cases. Say the *why* in plain English beside every operation. One small mental leap per step. Give major stages breathing room, state the final answer plainly at the bottom, and translate every formal term on first use while keeping the textbook's necessary words. Use our renderer's bold/tokens/maths-only lines, not chat `$...$` or `---`.
- **British spelling and punctuation** throughout; no em dashes in lessons.
- **Bold the key quantities** in working; keep bold inside `**...**` (the
  renderer turns it into `<strong>`).
- **Each card advances one concept.** A card that restates the previous one in
  different clothes is a failure. Lessons in a series progress: concept,
  conversion, operations, modular arithmetic.
- **No paragraph longer than three sentences.** Depth sections, when present,
  are 600–900 words and at least two; they appear only at the end. Core has a
  soft 500-word floor; quality wins over the counter and nothing is cut to
  fit it.

## Mandatory workflow per change

1. Read the rules and the sources.
2. Draft against those sources; every calculation hand-checked against a
   worked example from them.
3. Verify: `node scripts/check-lesson-depth.mjs`, KaTeX panel scan (zero
   errors), banned-string scan (zero hits), `npm run typecheck`.
4. Seed: `node --env-file=.env scripts/_seed-bio-changed.mjs <file>`, then
   confirm the live rows.
5. Render and inspect the actual page or rendered DOM before declaring done.
   Data checks prove bytes landed; they do not prove the page is right.
6. Commit only the intended files. Check `git status` first; never stage the
   repo owner's uncommitted work. Remove your own scratch files.

## Never do these

- Never blind-replace a word across a whole file. Earlier session did this and
  corrupted correct "fractions and decimals" objectives into "fractions and
  base tens". Every replacement must be inspected in context.
- Never restore or revert a lesson the owner has reviewed unless explicitly
  told to. "The old one was good" is an observation, not an instruction.
- Never invent or rename a topic, change a `sort_order`, or restructure the
  curriculum without explicit instruction; these are owner decisions.
- Never author new visual components into the lesson renderer without asking.
- Never claim a rule was recorded or a check was run unless it actually was.

## Decisions settled by the owner

Sentence length: **write proper, connected sentences, not fragments**. Join
related ideas with and/so/then/because; one main idea per sentence; simple
level-4 English, keeping any word a correct definition cannot lose. The old
"prefer several short sentences" wording was wrong and has been removed from
all three documents.

Lesson style (2026-12-05, overrides the multi-sentence analogy rule):
**crisp, concrete, and direct for older exam-prep students**. Cognitive Load
Theory (worked examples + direct instruction) and the Expertise Reversal Effect
show that time-pressured senior-secondary / JAMB learners grasp topics faster
from a direct plain-English rule + 1-line concrete anchor (real numbers or a
real case), scannable mechanics, zero-skip worked examples, and immediate checks
with distractor rationales. Do not open cards with multi-sentence fables or
forced analogies; use a brief 1-line analogy only when a mechanism is genuinely
invisible or abstract.
"prefer several short sentences" wording was wrong and has been removed from
all three documents.
