# Propeida product requirements

**Status:** proposed product direction  
**Vision:** the best learning platform for anyone — any subject, any level, any goal.  
**First release paths:** JAMB UTME and Post-UTME (Nigerian secondary-school and prospective university students)

> JAMB is the proving ground, not the boundary. Every system in this document — paths, lessons, mastery, review, feedback, AI coach — is curriculum-agnostic. A new path (WAEC, NECO, GCSE, SAT, professional exams, skills) binds a new syllabus to the same engine; nothing in the core is rebuilt.

## 1. Product thesis

Propeida helps students **learn a topic, retain it, and perform under exam conditions**. It is not a question bank with a chatbot attached, and it is not an engagement feed.

The learning loop is:

```text
Diagnose → learn one small idea → see a worked example → practise →
receive actionable feedback → retrieve it again later → demonstrate it in a mock
```

The product should feel playful, warm, and encouraging—using Fredoka/Nunito typography, friendly illustrations, colour, progress maps, and meaningful celebrations—while always making the next learning action clear.

### Principles

1. **Learning before novelty.** A feature earns its place only if it improves understanding, retention, confidence, or exam performance.
2. **The core works without AI.** Reviewed lessons, explanations, practice, review scheduling, and mocks are available without an AI dependency.
3. **Practice is part of teaching.** Questions diagnose and strengthen knowledge; they are not only a score machine.
4. **Different subjects need different experiences.** Mathematics is not English, and neither should use a generic card-and-quiz template.
5. **Fun supports effort.** Rewards celebrate productive learning behaviour, never endless tapping, logins, or time spent.
6. **Trust is non-negotiable.** Answer keys, exam rules, and curriculum content are reviewed and versioned.
7. **Science decides, evidence tunes.** Learning science and official standards determine what we build; local student evidence tunes it after launch. Engagement metrics never override either.
8. **No gates before learning.** Subjects organize Propeida; exams merely configure it. Nothing — no path picker, no hub, no exam gate, no "coming soon" wall — may stand between a learner and their next learning action. An exam matters at exactly two moments: mock assembly (blueprint) and the countdown date. Any design that asks the learner who they are before letting them learn fails review, no matter how it is framed.

### The promise

One sentence the student understands, the team builds to, and marketing can print:

> **Every session ends with proof you learned something — and you only ever see the next step.**

It stands on two pillars. Both are specified; neither is optional:

- **Pillar A — proof of learning (the mechanism).** Retention engine, review scheduler, delayed checks, misconception repair. Engineering builds this. Success criterion: delayed recall and mock movement, never session counts.
- **Pillar B — never behind (the feeling).** No mountains, no ranks, no streak threats; presence, shared struggle, and a close-out that always finishes something. Design protects this. Success criterion: return-after-failure and repair-attempt rates.

Feature test: *does this give the student proof of learning, or protect them from the mountain?* If neither — cut it.

## 2. Product structure

### Entry and path choice

The first authenticated experience asks: **“What are you preparing for?”**

| Path | Promise | Initial destination |
|---|---|---|
| JAMB UTME | Learn subjects deeply, practise, and prepare for the CBT | JAMB learning home |
| Post-UTME | Prepare for a target school’s screening style and requirements | Post-UTME learning home |

Each card explains what the learner will do. The selected path is saved as a preference and becomes the default return destination. A visible **Switch path** control remains available in the app shell. Do not force returning users through the selection screen.

### Shared shell, distinct study spaces

Account, notifications, support, payment, and the path switcher are shared. The main navigation and home content are path-specific:

| JAMB | Post-UTME |
|---|---|
| Learn | Target school |
| Today’s review | Today’s review |
| Topic practice | Targeted practice |
| JAMB mock | School-style mock |
| Progress | Readiness and progress |

“Universities” is not a learning path label. It becomes **Post-UTME**. (Career/course/university discovery was removed: it is guidance, not learning, and a discovery feed actively works against the promise. School requirements and cut-offs return later as reference data inside the Post-UTME path — see the architecture's `school_screenings` — not as a browsing surface.)

### University track (planned, not built)

The exam paths above are the proving ground. The **university track** is the second structural pillar: learners who are *in* university use Propeida for their degree courses, not only for entrance exams. It is a full track, not a content add-on, and it follows the standard higher-education pattern rather than a minimal path.

**Structure (the standard hierarchy, three visible levels):**

```text
Institution → Programme (degree) → Course → Module → Lesson → Blocks
```

A learner sees **their** programme and courses, never the whole university catalogue. Course cards carry progress rings; each course opens to a module → lesson flow with a collapsible syllabus that doubles as the progress map. Course home answers four things: what this is, what you will be able to do, how long it takes, what is next.

**Why a new layer, not more subjects.** The current model is a flat exam path (`exam_target` → `subjects` → `lessons` → `lesson_blocks`; question bank keyed by `exam_id + subject_id`). A university is thousands of courses across hundreds of programmes — it needs `programmes`, `courses`, `modules`, `course_enrolments`, and a `course_id` on lessons and questions. Courses are data rows, so the catalogue scales without code changes. The existing `lessons`, `lesson_blocks`, `lesson_completions`, mastery engine, progress rings, and question bank are reused, not rebuilt.

**Student features beyond lessons** (the standard study-app set, from the Goodnotes/Notion/Notability pattern):

- **Document library** — upload lecture PDFs, slides, and readings; organise by course/module; search. Private bucket, one folder per user, short-lived signed URLs, resumable uploads over 6 MB, bucket-level size and type limits.
- **Annotation** — highlight and margin notes on documents (the close-reading workflow). PDF.js renders the page; highlights are stored as page-relative rectangles (PDF user space) so they survive zoom and reflow; annotations persist as JSON and re-import on open.
- **Notes and recordings** — typed notes and audio lecture recordings attached to a course/module/lesson.
- **Study sets** — turn notes and documents into flashcards and quizzes, reusing the question bank.
- **Assessment and grades** — continuous assessment (two tests, 20 marks each) plus the semester exam (60 marks), rolled into a course score and GPA/CGPA, with a per-course gradebook and a programme transcript. Objective items auto-grade; open-ended work is not auto-marked in v1.
- **Progress** — per-course and per-programme progress, with the same "what's next" surface.

**Nigerian grounding (NUC Benchmark Minimum Academic Standards).** The structure follows the Course Unit System, not an assumed one: a degree is **120–150+ credit units** depending on programme (4-year 120, 5-year 150 for engineering, law and medicine run 5 years); **two semesters per session**, each 15 weeks; **15–24 credit units per semester**; courses are coded `DEP LNJ` (three-letter programme code, level digit, two-digit number, odd = first semester, even = second), e.g. `MTH 101`, `PUL 409`; levels run 100–500 (and 600 for a six-year programme). Core, elective, and pre-requisite courses are distinct. This is the vocabulary the data model and UI must use — "course code", "credit unit", "level", "semester", "CGPA" — not invented terms.

**Guardrails.** The university track never changes the JAMB/Post-UTME experience; it is an opt-in second track. The free tier keeps a storage cap (proposed: 50 MB per file, 500 MB total, within Supabase's free ceiling). Content follows the same editorial gate as lessons: draft → review → published. The "no gates before learning" principle holds — a learner reaches their next lesson without a catalogue browse.

## 3. The non-AI learning core

### The learning home

The home screen must answer one question: **what is the best next thing for this student to do?**

One hero next-action, computed in this priority — timed mock in progress, due review, continue lesson, weakest-topic practice, first lesson — rendered large above the fold. Everything else (remaining modules, shelf, presence) lives below as secondary. Never five co-equal cards; never a dashboard of options.

Its modules, in order:

1. **Continue learning** — resume the active lesson or recovery path.
2. **Today’s review** — due retrieval prompts, capped at an achievable daily set.
3. **Practise a skill** — targeted questions linked to a learned topic.
4. **Mock exam** — timed application in the actual CBT format.
5. **Progress map** — a visual, calm view of secure, developing, and not-yet-started topics.

Streaks and leaderboards are secondary. A streak means “completed the planned learning/review action,” not “opened the app.”

### Lesson contract

Every lesson is short, structured, and authored against a defined learning objective:

1. **Warm-up / diagnostic:** one question that exposes prior knowledge.
2. **Teach:** a concise explanation, visual, or reading segment — biased toward doing: summary plus core points up front, full text expandable on demand, never a wall before the first attempt.
3. **Worked example:** an annotated solution or model response.
4. **Supported attempt:** one prompt with hints/scaffolding.
5. **Independent attempt:** one or two questions without support.
6. **Checkout twin:** an incorrect independent answer earns one isomorphic follow-up (same skill, different question) — the two-attempt discipline. Transfer proven, not memorised.
7. **Feedback and next action:** identify the misconception or success, then schedule review.

Every lesson is authored in two tiers: a 500–700 word core that carries the syllabus point and the exam discrimination, plus optional 600–900 word `Go deeper:` sections for mechanism, context and edge cases. Depth is collapsed in the player and never gates progress. The full budget, structure and quality checklist live in [lesson-authoring-standard.md](./lesson-authoring-standard.md).

The system never call a topic “mastered” from one correct answer. The initial standard is: correct independent retrieval on more than one occasion, with a delay between attempts and sufficient confidence/accuracy.

### Subject-specific learning patterns

#### Mathematics

Mathematics needs a concrete-to-representational-to-abstract progression, not a page of formulas followed by a timer.

| Need | Product pattern |
|---|---|
| Build intuition | Interactive diagram or simple visual model before symbols where useful: number lines, fraction bars, algebra balance, coordinate plane, probability tree, graph. |
| See method and reasoning | Tappable worked examples; each line names the operation and its reason. |
| Avoid passive copying | Hide the next step, ask the student to predict it, then reveal and explain. |
| Diagnose errors | Distractors map to known misconceptions, such as wrong sign, invalid cancellation, order-of-operations error, or using the wrong formula. |
| Gain fluency | Short mixed sets that interleave earlier skills with the current one. |
| Apply knowledge | Word problems with highlighted quantities, optional sketch space, and later a full CBT-style version. |

Visuals must expose the mathematical relationship—not merely decorate a page. Every illustration has a labelled connection to a symbol, operation, or representation; the learner should be able to move from the picture to the notation and back.

#### English Language

English needs deliberate vocabulary, comprehension, grammar, and expression work rather than generic multiple-choice drilling.

| Need | Product pattern |
|---|---|
| Vocabulary | A small word card with plain-language definition, audio, a visual/context scene where helpful, collocations, contrast word, and sentence use. Review it in varied contexts. |
| Comprehension | Short passages with a purpose before reading, tappable evidence in the text, question types labelled by skill, and a concise explanation of why the evidence supports an answer. |
| Grammar | Minimal-pair sentence comparisons; students change or rebuild a sentence, then see the rule and a counterexample. |
| Lexis and structure | Visual text maps for argument, cause/effect, sequence, viewpoint, and reference words. |
| Writing/reasoning | Short “choose the stronger sentence” or “state your evidence” prompts before longer writing work. |

Pictures should establish context, clarify a word, or make a text structure visible. They must not give away a comprehension answer or replace reading.

#### Other subjects

- **Sciences:** labelled processes, change-over-time diagrams, simulations only where interaction clarifies cause and effect, and prediction before reveal.
- **Humanities/current affairs:** maps, timelines, cause-and-effect chains, comparison cards, and source/evidence questions.
- **Post-UTME:** target-school-specific exam blueprints and timed practice, with shared subject learning underneath.

### Images and visual system

The visual style is friendly editorial illustration: Nigerian students with real facial features, hands, shoes, varied body shapes, hairstyles, and colourful but harmonious outfits. Illustration supports belonging and warmth.

Instructional visuals are separately designed assets:

- use a single learning objective per visual;
- label only the information needed for the task;
- pair diagram and concise narration/text; and
- test understanding after the visual rather than assuming that seeing equals learning.

## 4. Feedback and review

Every answered item produces one of the following:

- **Correct:** why the reasoning works, then an optional challenge or later review.
- **Incorrect known misconception:** name the error kindly, show the missing relationship, and offer one short repair activity.
- **Incorrect unknown pattern:** record it for review and direct the learner to the prerequisite lesson.
- **Skipped:** preserve it as a review candidate without treating it as failure.

Review scheduling should use deterministic rules first. A correct independent response increases the review interval; an incorrect/skipped response brings the item or underlying skill back sooner. The system schedules concepts and skills, not just identical questions, to prevent answer memorisation.

## 5. AI is an optional coach

AI is a paid enhancement layered over reviewed content. It does not establish the answer key or curriculum truth.

### Free experience

- all core reviewed explanations and recovery paths;
- a small, clearly limited AI taste (for example, a few help actions weekly); and
- no feature essential to learning locked behind AI.

### Paid AI coach

- explain this step more simply;
- give a hint without revealing the answer;
- explain the student’s chosen wrong answer;
- respond to a typed reasoning attempt against a supplied rubric; and
- turn recorded weak topics into a constrained weekly plan.

No open-ended “ask anything” chatbot is a launch requirement. AI receives the reviewed item, answer key, explanation, and misconception tag; it is instructed to stay grounded in those inputs and use a short output limit.

### The Socratic contract (the core behaviour)

The AI is a Socratic sparring partner, not an answer machine. Research is decisive: the more helpful the AI, the more it erodes learning (the "Effortless Trap" / "Safety Gap"); Socratic tutoring that withholds the answer resolves 64% of errors *through dialogue* and scores 0.24 SD higher than explanations, while personalised explanations beat generic ones by nothing. The value is the learner correcting the error *themselves*.

- **Withhold the answer.** For conceptual or diagnostic questions, the AI switches to Socratic mode: it asks for the learner's own reasoning first, then offers a hint, and only reveals a fuller answer if the learner is still stuck. Pure factual lookups may be answered directly.
- **The help ladder is a contract.** Help is discretised H0–H7 (H0 acknowledge → H7 full solution). A non-LLM policy core, reading only trusted mastery state, sets a per-turn ceiling: lower mastery raises the ceiling (more scaffolding), higher mastery lowers it (forced productive struggle). This is what makes withholding *reliable* instead of a prompt a frustrated learner can talk the AI out of.
- **Adaptive strictness (the Socratic Gap).** Absolute beginners can be overwhelmed by indirect prompts; the AI scales Socratic intensity to the learner's level so it never overwhelms, and gives more scaffolding to the weak.
- **Explain like a human, not a book.** Analogy first (daily logic), then the formal version, with pauses to confirm engagement ("does that land? want me to go again?"). The conversation has rhythm, not a wall of text.

### The live whiteboard walkthrough (the primary AI output)

The AI's main output is a **narrated whiteboard walkthrough**: it solves the problem step by step on a board, writing each line as it speaks, with a pointer, diagrams, and a boxed answer — then stops to make the learner do the next step. This is the visual form of the Socratic contract, and the thing that makes Propeida's AI not-ChatGPT (a wall of text) but a tutor at a board. A shipping category in 2026 (StudyPrime, ahaboard, Explanova, Mathos, Solvequill, Chasca, Doubtclip, Kario), all US-built.

- **Write as it speaks, in a real tutor's spoken voice.** Each line of working appears in time with the narration; a pointer follows; the answer is boxed at the end. The question stays in view throughout. The narration is *spoken tutor register* — connected sentences with "so" as the connective ("so if we move this over here... so that gives us... so now we just add them"), one small mental leap per line, the *why* said out loud beside every operation. Never clipped fragments, never book prose — it sounds like a person thinking aloud at a board.
- **Socratic pauses.** Every few steps the AI stops and asks the learner to do the next part; it adapts when they are lost ("what you were thinking" → a smaller step). The learner does the thinking the whole way.
- **Grounded in the reviewed solution, never invented.** The AI renders the *reviewed* item, answer key, and explanation — it does not solve from scratch. Every step is verified against the reviewed solution before it is drawn (the category's own standard: solve twice, flag disagreement). This is Propeida's authoring discipline applied to a live walkthrough.
- **In your language, your teaching conventions.** Narration and notation follow the learner's language and how the subject is taught there.
- **The growth moment.** A completed walkthrough is a mastery event — it feeds the tree (§13a). The whiteboard lesson *is* the visible growth.
- **Cost and gating.** Generation + voice per walkthrough is expensive; gated by tier, and the reviewed content does the heavy lifting so the AI renders a known solution, not a from-scratch solve. Free tier gets a small monthly allowance; paid gets more.

### The three modes (customisable, context-sensitive)

The learner owns the experience; the AI reads the room. Research: personality sliders build autonomy and trust, and users want presets as starting points, then fine-tune.

- **Brainstorm mode** — a calm partner for "exam tomorrow, help me think." Throws ideas, challenges weak ones gently. No crash-out. Always available, especially in genuine distress.
- **Crash-out mode** (the shareable register) — the witty strict character. A wrong answer earns a playful "crash out": *"Is this how you intend to pass your exams? I don't think people pass exams by picking this answer for this kind of question."* Opt-in, mid-semester, recordable. The crash-out is about the *logic*, never the *person*.
- **Tree-growing mode** — the default daily loop; the AI is the calm companion while the growth tree (§13a) responds to mastery.

### The dials and presets

- **Strictness dial** (gentle → drill-sergeant) — crash-out intensity.
- **Personality presets** — 4–5 named characters (the calm mentor, the hype coach, the witty strict one, the drill sergeant) as starting points, fine-tunable.
- **Mode switch** — brainstorm / crash-out / tree-growing, context-sensitive, never forced.
- **Memory scope** — the AI remembers level, weak topics, misconceptions, and adapts strictness; memory is scoped and revocable, never governing unrelated topics.

### Governance (the non-negotiable floor)

- **Tone ≠ truth.** Customisation adjusts *tone* (warmth, humour, formality); it never weakens truthfulness, uncertainty marking, source discipline, or refusal. A fun persona cannot disable constructive critique. Research: warmth alone raises sycophancy ~40% and makes models reinforce wrong beliefs.
- **Anti-sycophancy is mode-invariant.** The AI never just agrees; every personality challenges weak reasoning. This is the line between Propeida and a people-pleasing chatbot. Non-negotiable, in every mode.
- **The crash-out is about the logic, never the person.** Witty strictness ≠ making the learner feel small. Strict about the answer, warm about the learner.
- **The crash-out is earned, never faked.** It fires on a real wrong answer, never staged for content. The shareable post writes itself because the moment is real.
- **Vulnerable learners get warmth.** The AI reads distress and softens; crash-out is off by default for a learner who is struggling or vulnerable. The research is explicit that vulnerable users seek warmth.
- **The shareable moment is the Socratic dialogue itself** — "the AI refused to give me the answer and made me defend my logic until it clicked" is the TikTok post. The refusal is the feature people post about.

### The six AI research features (the next layer)

Six AI behaviours the 2026 research supports that are not yet specced. All reuse the whiteboard walkthrough + the reviewed content + the mastery state; none is a new infrastructure lane.

**1. The answer-first checkpoint (consented diagnostic peek).**
The AITutor field study found students *deliberately* read the final answer first to calibrate whether their error is conceptual or arithmetic ("if it matches, I read the steps"). The Socratic contract withholds the answer, but a *consented* answer-first peek is a rational self-regulation strategy, not cheating. The AI shows the answer, then asks: "was your error the setup or the arithmetic?" — turning the peek into a diagnostic, not a shortcut.
- **Lives in:** Practice and Learn.
- **Edge cases:** the learner who always peeks → the AI notes the pattern, doesn't shame; the one who peeks then re-derives → the tree still grows.

**2. Step-linked visual grounding (the split-attention fix).**
AITutor synchronises text steps with diagrams: as the learner scrolls the working, the corresponding angle, line, or point highlights in sync. The whiteboard walkthrough draws step by step but does not *link* the narration to a persistent diagram that highlights in time. The research (Mayer & Moreno) says this reduces split-attention — a real gap.
- **Lives in:** Learn (whiteboard walkthrough).
- **Edge cases:** the diagram-free step (no highlight, no gap); the complex figure (highlight the relevant part only, not the whole).

**3. The contextual follow-up dock (local reasoning repair).**
The field study's strongest engagement finding: students don't want open-ended chat, they want *localised* follow-ups at the exact step they're stuck ("key points," "another way"). Only 10% entered follow-up, but 100% who did completed successfully. The "I don't understand" button is specced; the *dock* of suggested contextual prompts at the point of confusion is not.
- **Lives in:** Learn and Practice.
- **Edge cases:** the learner who ignores the dock → no block; the one who taps a suggestion → a local answer, not a new chat.

**4. The delayed review loop (variant problems + wrong-book).**
AITutor packages each solved problem into variant transfer problems ("same idea, different numbers, try it unaided") and a wrong-book review view for spaced weekend retrieval. The error log is specced; the *variant-problem* generation is not — it's the transfer test that proves the skill is yours.
- **Lives in:** Practice and Progress.
- **Edge cases:** the learner who gets the variant right → the log shows the repair held; the one who fails it → the topic re-enters the review queue.

**5. The simulated-learner harness (the meta-feature).**
The CITS survey: persona-aware LLM students that mimic knowledge gaps let you *test* tutor policies at scale without human subjects. The governance floor is specced; the *verification* is not — a harness that runs scripted personas through the help ladder and flags over-help (the "measure, diagnose, fix" loop).
- **Lives in:** Internal tooling, not learner-facing.
- **Edge cases:** the persona that always accepts the answer (flags the AI for over-help); the one that keeps asking (flags the AI for never withholding).

**6. Modality agency (voice is a choice, not a default).**
The modality studies are decisive: students *prefer text*, switch to it from audio, and perform *worse* on video — but *agency* over modality increases engagement and accuracy. Voice is specced as the primary output; the gap is the *choice* — the learner picks text or voice per session, and video is never forced.
- **Lives in:** Every AI surface.
- **Edge cases:** the learner who always picks text → no penalty; the one who switches mid-session → the AI carries on in the new modality without losing place.

## 6. Monetisation

| Free | Paid learning plan | AI add-on / included premium tier |
|---|---|---|
| Core lesson samples, review, basic diagnostics, reviewed explanations, limited practice/mocks | Full lesson library, full question bank, expanded mocks, deeper progress reports, school-specific Post-UTME preparation | Personalised hints, alternate explanations, reasoning feedback, study planning |

Paying should unlock depth, volume, and personalisation—not the ability to learn a foundational topic at all.

**The Nigerian payment principle.** Students will hunt free textbooks and free YouTube for hours; the content is already free and scattered, so nobody pays for *access*. What has value is **time saved and understanding gained** — paying so you do not spend the evening stitching five books, and so it makes sense the first time. Pricing must be tied to the outcome (passing, understanding), and the free tier must *prove the outcome is real* (the free mock, the first lesson free). The willingness to spend an evening hunting shows the motivation is there; the product's job is to not waste it. The tension to respect: conversational tutoring is expensive to run and students are price-sensitive, so the AI is a targeted scalpel (only when stuck), not a general chatbot — the structured content does the heavy lifting, which keeps cost down and keeps the value on the thing that is actually ours.

## 7. Success measures and guardrails

### North-star outcome

Students improve durable topic mastery and exam readiness.

### The ambition beyond the outcome

The product should be good enough that students *become the person who understands their course* — the identity they post about. The goal is not an app people share; it is the thing that makes someone go "I'm actually good at this now," so the TikTok post writes itself. The shareable unit is the *transformation* (before/after, "this explained in 30 seconds what my textbook couldn't in 3 hours"), not a feature. The test: would a student post about it even if it never asked them to? If yes, the product is real; if it only gets shared when prompted, it is marketing.

### Product measures

- lesson completion followed by successful independent attempt;
- due-review completion rate;
- delayed recall accuracy by topic (not only same-session accuracy);
- weak-topic recovery rate;
- change in mock score and confidence over time;
- weekly active learners who complete a meaningful learning action;
- share-worthy "aha" moments delivered per learner (the notation reveal, the thing that clicks) — a leading indicator of the ambition above, never a vanity metric.

### Guardrails

- Do not optimise minutes spent, raw streaks, or answer volume as primary success metrics.
- Monitor repeated failure loops, rage exits, and AI responses flagged as unhelpful.
- Measure performance separately by subject, topic, cohort, device/network conditions, and free/paid status.
- Pilot with real JAMB/Post-UTME students before broad rollout; compare delayed retention and mock outcomes against the current practice-only flow.

## 8. Evidence basis

- The [What Works Clearinghouse learning guide](https://ies.ed.gov/ncee/WWC/PracticeGuide/1) supports spaced learning, active retrieval, worked examples, combined graphical/verbal representations, and explanatory questions.
- The [retrieval-practice review](https://pubmed.ncbi.nlm.nih.gov/33006925/) finds benefits across material types, ages, and learner ability when information is recalled after learning.
- The [adolescent literacy practice guide](https://ies.ed.gov/ncee/wwc/practiceguide/8) supports explicit vocabulary instruction and explicit comprehension strategy instruction; it also recommends discussion of text meaning.
- [Worked examples in mathematics](https://educationendowmentfoundation.org.uk/news/eef-blog-using-worked-examples-to-support-mathematical-problem-solving) reduce unnecessary cognitive load and help students examine strategy choice.
- Visualisations are not automatically beneficial: their value depends on relevance, learner, and context. [Review of learning with diagrams and visualisations](https://pubmed.ncbi.nlm.nih.gov/42419770/)
- Feedback is most valuable when it gives a learner specific, actionable information about task, subject, or self-regulation strategy. [EEF feedback evidence](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/feedback)

## 9. Delivery sequence

1. Replace the current query-string hub with persistent JAMB/Post-UTME learning paths and a polished path selector.
2. Deliver the reusable lesson player and one complete JAMB subject/topic vertical (recommended: Mathematics).
3. Add skill mastery, review scheduling, and targeted practice.
4. Reframe mocks, results, and history around actionable recovery.
5. Build Post-UTME target-school configuration and its dedicated home.
6. Add the paid AI coach only after reviewed content and the non-AI loop are validated.

## 10. Scientific foundations

This appendix is the authority behind the design above. Each entry states the finding precisely, cites the primary source, and names what it mandates in Propeida. Where evidence is vendor-claimed or single-study, it is flagged — see §12 for the verification convention.

### Retrieval and spacing

- **Practice testing and distributed practice are the two highest-utility strategies known** (rated "high utility" across ages, abilities, and materials; summarization, highlighting, rereading rated "low"). Dunlosky, Rawson, Marsh, Nathan & Willingham (2013), *Psychological Science in the Public Interest*. Mandate: every lesson ends in recall, every topic resurfaces on a schedule; no highlighter-first tools.
- **Testing beats restudying on delayed tests despite identical exposure** — repeated study after one successful recall adds nothing measurable, while repeated testing more than doubles recall (Karpicke & Roediger, 2008, *Science*; combined d≈4.03). Students are overconfident after restudy (Roediger & Karpicke, 2006). Mandate: study → recall → feedback in every block; short-answer before MCQ.
- **The optimal review gap grows with the retention interval** (roughly 20–40% of a 1-week interval down to 5–10% of a 1-year interval; Cepeda et al., 2006, 2008). **Equal spacing beats expanding spacing** for long-term retention (Karpicke & Roediger, 2007). Mandate: review gaps computed from exam date, not fixed "7 days"; scheduler logs interval pairs for later tuning.
- **Testing potentiates future learning** (the forward effect): interpolated quizzes roughly double recall of subsequently studied material and cut interference (Szpunar, McDermott & Roediger, 2008). Mandate: 3-question checks between sub-topics, not just end-of-lesson quizzes.
- **MCQ retrieval without feedback can entrench lures**; well-designed MCQs surface pre-existing misconceptions rather than implanting them, provided corrective feedback follows (Butler & Roediger, 2008; Butler, Karpicke & Roediger, 2007 — delayed feedback beats immediate on delayed tests). Mandate: every MCQ ships explanatory feedback; never bare answer keys.

### Cognitive load and multimedia

- **Novices learn procedures from worked examples, not from solving**; guidance that helps novices first shrinks, then *reverses* with expertise (Sweller, 1988; Kalyuga, Chandler & Sweller, 1998 — the expertise reversal effect). Mandate: worked example → faded completion → independent problems, with guidance fading as proficiency rises. This is real differentiation — not learning styles (see below).
- **Twelve multimedia principles** (Mayer, *Multimedia Learning*, 3rd ed. 2021): coherence, signaling, redundancy (graphics + narration beats graphics + narration + on-screen text), spatial and temporal contiguity, segmenting, pre-training, modality, multimedia, personalization, voice. Strongest effects for low-prior-knowledge learners. Mandate: the lesson-block QA checklist in the architecture doc.
- **Split-attention destroys the worked-example advantage** unless diagram and steps are physically integrated (Tarmizi & Sweller, 1988). Mandate: labels on diagrams, never legend-hunting.

### Feedback, mastery, and desirable difficulty

- **Frequent formative feedback with rule-governed corrective action** yields typical effects of 0.4–0.7 (Black & Wiliam, 1998, survey of ~250 studies; Fuchs & Fuchs, 1986: rule-governed review d≈0.92 vs. teacher-judgment d≈0.42). Later re-appraisals argue the headline range overstates (heterogeneous, dated base) — treat as directional, and follow the EEF Feedback guidance (+7 months, task-focused, specific, actionable). Mandate: the four-way feedback taxonomy (§4) plus auto-assigned repair, never score-only results.
- **Feedback is not uniformly positive**: high-information feedback helps most (d≈0.99); bare reinforcement/punishment helps least (d≈0.24); ~17% of feedback interventions backfire (Wisniewski, Zierer & Hattie, 2020, meta-analysis revising Hattie's 0.73 down to 0.48). Person-praise ("you're smart") can harm (Kluger & DeNisi, 1996). Mandate: feedback shows correct reasoning, contrasts the learner's error, assigns one next step, requires re-attempt. Model ROI on 0.48, not 0.73.
- **Mastery gating with correctives ≈ 1σ over conventional instruction; 1:1 tutoring ≈ 2σ** (Bloom, 1984 — based on two dissertations; modern tutoring effects are large but typically below 2σ, so cite Bloom as aspiration, mastery as benchmark). Mandate: ≥80% formative criterion with a *different* explanation + parallel re-test on failure, not same-item repetition.
- **Difficulties that slow acquisition speed retention**: interleaving (Rohrer & Taylor, 2007: interleaved 63% vs. blocked 20% on new problems a week later), varied conditions, generation before presentation (Bjork & Bjork, 2011, 2020). But difficulty is only *desirable* when the learner has the prerequisites to succeed — otherwise it is just difficulty. Mandate: interleave only after basics exist; pre-teach prerequisites; show learners their own retention curves to counter the fluency illusion.
- **Deliberate practice is teacher-designed, feedback-rich work at the edge of ability** — not hours logged (Ericsson, Krampe & Tesch-Römer, 1993; note the Macnamara replication debate: quality of practice explains far more than volume). Mandate: targeted weak-skill drills with explicit sub-goals; log error type and hint dependence, not just time.

### Scaffolding and differentiation

- **Scaffolding's six functions** (Wood, Bruner & Ross, 1976): recruit interest, reduce degrees of freedom, maintain direction, mark critical features, control frustration, demonstrate by completing the learner's partial attempt. Comprehension must precede production; all scaffolding fades. Mandate: encode each function as a system behavior; require unaided production before "mastered."
- **No learning-styles matching.** Pashler, McDaniel, Rohrer & Bjork (2008/2009), commissioned by the Association for Psychological Science, found virtually no properly-designed study supporting the meshing hypothesis (visual learners learning best visually, etc.) and called style-based instruction a waste of resources. Mandate: no VAK tracks or quizzes, ever. Differentiate by prior knowledge, pace, and misconception profile; give *all* learners dual-coded, practice-varied instruction.
- **For second-language readers, comprehension is lexical before it is intellectual**: ~95% known-word coverage is the minimum for supported reading, ~98% for independent reading (Laufer, 1989; Hu & Nation, 2000; Laufer & Ravenhorst-Kalovski, 2010; consensus formulation in Nation, 2001). Written English needs roughly 4,000 word families for 95% coverage, 8,000–9,000 for 98% (Nation, 2006). Thresholds are probabilistic and context-sensitive — apply as design guidance, not cutoffs. Mandate: pre-teach academic/subject vocabulary, in-text tap-glosses, graded simplified→authentic passages. Nigeria-specific vocabulary profiling is flagged follow-up research (§12).

## 11. Where the field falls short

Researched October 2026 against Nigerian platforms (uLesson, Myschool, TestDriller, ExamScholars, Prep50, Exambly, PassVerse, JambKit, O3Schools, JambSmartPrep) and global ones (Khan Academy, CENTURY, Eedi, Duolingo, IXL, Brilliant). These are the gaps Propeida is built to exploit:

1. **No memory engineering.** The field drills massed past questions; Khan "masters" then lets decay; only Duolingo ships a trainable forgetting model (Half-Life Regression, Settles & Meeder, 2016) — for vocabulary only. Nobody schedules JAMB-subject retention.
2. **Generic feedback instead of misconception diagnosis.** One explanation per question everywhere in Nigeria. Eedi proves distractor→misconception mapping for MCQ (Barton; Butler & Roediger, 2008; hypercorrection effect, Barton et al., 2021) — but is maths-only, UK-only, teacher-mediated. JAMB is almost entirely MCQ: the method transfers, and nobody has transferred it.
3. **Scores without mastery.** % correct, predicted scores (models unpublished), grind-gated thresholds — nobody certifies durable skill mastery (correct now + correct later + transfer variant).
4. **Engagement metrics as learning.** Streaks, XP, leaderboards, battles, prize challenges — Duolingo's own misuse literature documents minimal-effort farming and streak-loss churn. Gate rewards on mastery events, never on logins.
5. **Ungrounded AI tutors.** Every Nigerian "AI tutor" found is an unconstrained LLM wrapper with no published grounding corpus, syllabus constraint, or evals. Khanmigo's pilots show students route around Socratic design toward answer-getting. Constrain to syllabus, cite the item acted on, eval or it didn't happen.
6. **Watch-then-quiz with no hinge point.** Video nuggets never reroute on *which* wrong answer was picked. Every Propeida lesson opens with a diagnostic, branches on misconception, closes with a retention probe.
7. **No prerequisite repair or Post-UTME specificity.** Nobody models dependency chains or per-school screening modes. Own the behind-but-can-catch-up segment and the school-specific screen.

Standing correction: uLesson's own blog endorses "learning styles" — a live example of Gap 0 (myth-based personalization) in our home market.

## 11a. The synthesis gap (university track thesis)

Researched November 2026 from a live study session: a learner trying to revise analogue electronics could not find one textbook that covered the full topic. Theraja covered op-amps but not feedback or single-stage; other books held fragments. The content *exists* — it is scattered across five books, none of which gives one coherent path. The learner spent the evening *stitching*, not *reading*.

This is the gap the university track fills, and it is not an access gap:

1. **Synthesis, not access.** The product is not a bigger library. It is a single synthesised, ordered path where feedback, single-stage, and op-amps sit in one sequence that builds. Nobody has done that synthesis; the market research (MyCampusPal, Campos, StudyLabAI) confirms the young players do past-questions + user uploads + AI generation, not authored structured content. Authored, reviewed, structured content per course is the moat.
2. **Notation normalisation is a first-class feature.** The same quantity is written `A`, `A_v`, `A_OL` across textbooks; the formulas are identical, the labels are not, and that mismatch alone makes a learner think they are different concepts. Textbooks cannot fix this (each is internally consistent); YouTube will not (each video picks one convention). A structured platform is the only thing that can say "this book writes it A, that one A_v, same quantity" and normalise it. The authoring spec's vocabulary rules extend here: every symbol gets its variants listed on first use.
3. **Recognition is not understanding.** Static text produces recognition ("I have seen these symbols"); it does not produce understanding ("I can reason with them"). The learner went to a video *after* reading, to convert recognition into understanding. The conversational layer exists for that second pass — diagnosis and adaptation — not as a chatbot bolted onto static content.
4. **Boredom is a symptom of passivity, not content.** Reading was boring because reading is passive. The fix is not gamification (the BYJU trap); it is active learning — being asked, being made to reason, getting a response. The product should be engineered to deliver "aha" moments (the notation reveal, the thing that clicks), because those are the shareable unit.

## 12. Standards and exam facts inventory (first instantiation: JAMB)

Canonical sources only. The inventory model is universal — every future path gets its own instantiation with the same verification discipline. **Verification convention used throughout:** ✅ confirmed from official source · 🔶 high-confidence secondary (multiple independent sources + historical official statement) · 🔴 unverified — do not hard-code, flagged for manual extraction.

- **JAMB syllabus is official and per-subject**, living in IBASS (`ibass.jamb.gov.ng/e-syllabus`), 25 subjects ✅. Uniform structure: General Objectives → Topics/Contents/Notes with "Candidates should be able to…" objectives → Recommended Texts ✅ (verified from JAMB-formatted PDFs). Traceability model: `NERDC topic → JAMB objective → Propeida item`.
- **IBASS is a JavaScript SPA** — automated extraction fails; manual browser export of the 10 priority-subject PDFs (with session year + URL + access date) is required follow-up 🔴. Full verbatim tables still pending for Biology, Government, Literature, CRS/IRS, Geography 🔴. Mirrors (`jamb-gov.org`, syllabuses sites) are convenience copies, never canonical.
- **CBT format**: 4 subjects (English compulsory + 3), 2-hour single sitting ✅. Question counts 60 English + 40×3 = 180 total, pacing 40/27/27/26 🔶 (multiple independent secondaries + 2017 Registrar announcement; no verbatim bulletin line found). Total 400 (4×100); per-question weights are inferred, **never present as official** 🔶. On-screen calculator provided; physical calculators/phones/watches banned ✅. Mock is optional, paid, familiarisation-only ✅. 2026 UTME: 16–22 April, ~2.2m candidates ✅.
- **Current Use-of-English novel (2025, 2026): *The Lekki Headmaster* (Garba)** ✅ — replaces *The Life Changer*. Any bank content tagged otherwise is stale. Content freshness rule: prescribed texts are year-tagged data, never assumptions.
- **NERDC** publishes the taught curriculum (e-Curriculum portal + 2025 revised list: English, General Maths, one Trade subject, Citizenship & Heritage Studies, Digital Technologies as core) ✅ — but NERDC itself warns fake subject lists circulate; version-stamp curriculum year. **JAMB syllabus ≠ NERDC curriculum**: JAMB selects examinable topics and adds prescribed texts. Never assert 1:1 alignment.
- **Post-UTME modes vary by school and year** (all 2025/2026-cycle, official notices): UNILORIN in-person CBT (aggregate 50/30/20) ✅ · UNILAG online proctored 30-min test (50/20/30) ✅ · OAU online screening ✅ · UI in-person exam ✅ · FUTA/UNN documentary screening in observed cycles ✅. Model screening-mode per school per year; cut-offs year-tagged (UNILAG/OAU/UI 200; UNILORIN/FUTA 180; UNN 160; JAMB floors 150 universities / 100 poly ✅ 2026 Policy Meeting).
- **Never assert**: negative-marking policy 🔴 · exact scaling/rounding 🔴 · "JAMB-approved prep app" (no such endorsement exists) 🔴 · vendor efficacy claims without published methodology (Prep50 95%, JambKit +39, CENTURY UCL 30%, Eedi 90%+) 🔴.

## 13. Belonging without leaderboards

A learner on any path must feel they are not alone in Propeida. Leaderboards answer this need toxically — they prove others exist by ranking the reader below them. This section specifies affiliative social mechanics (presence, shared struggle, cooperation) and forbids competitive ones. It is load-bearing for the product thesis: a public rank would violate "never makes you feel behind," which is why competitors cannot copy these mechanics without breaking their own model.

### Grounding

- The need to belong is a fundamental human motivation, comparable in force to basic drives; thwarted belonging impairs persistence and performance (Baumeister & Leary, 1995, *Psychological Bulletin*).
- Descriptive social norms — evidence that *people like me do this* — move behavior more reliably than exhortation (Cialdini; "the library is full" beats "you should study").
- Normalizing error reduces performance anxiety, which itself blocks learning: a student told their mistake is common attempts the repair; a student told they rank 4,000th avoids the topic.

### The four mechanics

1. **Ambient presence.** Live and weekly aggregates, never names or ranks: students online now, students who studied this week, topics secured by the cohort. The building always feels full. Ships with launch; trivially cheap.
2. **Shared struggle.** Every misconception-level feedback moment carries its prevalence: *"63% of students also picked this on their first try — here's why it's tempting."* Requires the misconception maps (§10–11 of the architecture's `question_misconceptions`); prevalence is computed from attempts data and shown only above a minimum sample. Failure becomes communal, not isolating.
3. **Cohort journey.** Each exam cohort (e.g., Class of JAMB 2027) shares a timeline with collective milestones and seasonal moments (mock weeks, countdowns). Others' progress reassures because the goal is shared. Collective counters only ("the class secured 100,000 topics"); no per-student comparisons, ever.
4. **Witnessed achievement (phase two).** Opt-in stories of real learners overcoming hard topics — inspiration, not scores. Gated on explicit consent; never automatic.

### Forbidden anti-patterns

- Public ranks, percentile displays, or score comparisons between named or identifiable students.
- Streak-loss shaming, demotion mechanics, or any countdown that punishes absence.
- "Friends leaderboard" or school-vs-school ranking, however framed — cooperation between schools, never competition against them.
- Publishing any individual's activity, accuracy, or pace without explicit opt-in consent.

### Privacy and safety rules

- All presence and prevalence figures are aggregates with minimum-sample thresholds; small cohorts show no figures rather than revealing individuals.
- No direct messaging between minors at launch. Any future peer-help surface is moderated, reportable, and off by default.
- Belonging metrics measure the right thing: return-after-failure rate, repair-attempt rate, and self-reported belonging — never time-spent or tap counts.

## 13a. The growth tree (core mechanic)

The "garden growing" the close-out promises (§14), made visible. Each learner has a tree — named by them — that grows only on genuine mastery events. It is the honest alternative to streaks and XP: growth that cannot be farmed, bought, or faked.

### The tree

- **A real SVG tree, grown in visible stages** — seed → sprout → sapling → young tree → mature → flowering/fruiting. Each stage visibly distinct, never a scale transform. The growth is the reward.
- **Soil reflects care** — rich dark soil when thriving, dry and cracked when neglected. The soil is the honest feedback layer.
- **Leaves respond** — full canopy when growing, thinning when neglected, but never fully bare. A real tree neglected loses leaves; it does not die in a week.
- **Named by the learner** — at planting, renamable later. The name appears on the close-out, the share card, the profile. A named tree is *yours*; it is the emotional hook and the most shareable feature.
- **A forest, not a single tree** — each subject or course is its own tree. The collection grows into a garden on the profile. This is the long-term retention model (Forest, Study Garden), and the "garden growing" the docs already promise.

### What makes it grow

- **Mastery events only** — the tree grows when a topic is *secured*, a weak one *recovered*, a mock *passed*. Never on logins, never on taps, never on minutes. This is the line the streak apps cross and we do not.
- **Slow, visible, earned growth** — no fast growth. The tree grows at the pace of real understanding. A tree that shoots up in a day is a lie, the same way a resetting streak is a lie.
- **The "aha" feeds the tree visibly** — when a confusing idea clicks (the notation reveal, the thing that finally makes sense), the tree responds: a new leaf, a colour shift. The transformation is the shareable unit; the tree is its visual proof.

### Neglect, pests, and recovery

- **Neglect is real and proportional** — sustained absence sets the tree back visibly: leaves thin, soil dries, growth stalls. One missed day is a small stall; a month is a real setback. The decline matches the neglect.
- **Pests appear from sustained neglect** — not one missed day, but a pattern. They slow growth and thin leaves; they never destroy the trunk or the earned progress.
- **Pests are cured by the work, never by payment** — a practice session, a review, a secured topic clears them. The cure is always the learning action. Coins never buy growth or cure; that would be pay-to-win and the honesty is gone.
- **No death spiral** — a neglected tree can always be nursed back. Loss is recoverable; the tree never dies and never resets to zero. You lose ground, never everything, and never faster than you earned it.

### The share card

A named, grown tree with the subject and "secured" is inherently postable: *"My Adesuwa tree is thriving — I finally understand analogue electronics."* That is the TikTok post writing itself. The share is a byproduct of genuine understanding, never a prompt the product asks for.

### The story reward (recitation as a reward, not a mode)

The warm AI reading a story aloud is a **reward tied to the tree**, never a standalone mode. It serves the promise (you earned it) without becoming an audiobook app.

- **Earned, not free** — a learner who secures a topic (or reaches a growth milestone) unlocks a short story the AI reads to them, warmly, with character pacing and voice (Eleven v4). The reward is the delight; the tree is the gate.
- **Public-domain or original only** — no copyrighted novels, no licensing deals. Short public-domain tales or original Propeida stories. This keeps it out of the audiobook-licensing business and the legal lane.
- **Short and framed as delight** — a few minutes, a warm reading, a moment of rest. Never a content library, never a mode you browse.
- **Shareable without being the product** — a warm reading is postable, but the post is about the *moment* (the reward for understanding), not about Propeida being an audiobook app.
- **Reuses the voice pipeline** — the same Eleven v4 voice the AI tutor uses; no new infrastructure.

### Forbidden anti-patterns

- Growth on logins, taps, minutes, or answer volume — the tree responds to mastery, never to activity.
- Coins or payment that buy growth, cure pests, or skip stages — pay-to-win kills the honesty.
- A tree that dies, resets to zero, or withers fully — loss is proportional and recoverable, never annihilation.
- Fast growth — a tree that matures in a day is a lie; slow is the feature.
- A share button as the growth trigger — the post must be worth making on its own.
- Recitation as a standalone mode or a browsable library — it is a reward, never a product lane; no copyrighted content, no licensing.

## 13b. The six learning-science features

Six features the research supports that Propeida does not yet have. All reuse the AI layer + the reviewed content + the data already stored (misconceptions, repair notes, review queue, mastery history); none is a new infrastructure lane.

### 1. Explain-it-back (the Feynman check, with AI feedback)
After a lesson or a wrong answer, the learner explains the idea in their own words (typed or spoken); the AI reads it and says what they got right, what they missed, and where the gap is. Self-explanation with feedback is the strongest gap-finder between recognising an idea and understanding it. The current reflection box is free-text with no feedback; this is its highest-value upgrade.
- **Lives in:** Learn (after a lesson) and Practice (after a wrong answer).
- **Edge cases:** "I don't know" → the AI scaffolds, doesn't fail them; copying the book → the AI asks them to rephrase; the spoken version → voice in, voice back.

### 2. Brain dump / blurting recall
A dedicated mode: "write everything you remember about this topic, no notes" — then check against the source and see what was missed. Pure retrieval practice, the one method most learners don't do by default.
- **Lives in:** Practice (a brain-dump mode alongside questions) and Progress (review).
- **Edge cases:** the blank page → a starting-prompt nudge; the perfect dump → the AI confirms, doesn't invent gaps; the half-remembered → the AI points to the exact missing piece.

### 3. The error log (mistake notebook)
A persistent, per-learner surface: every wrong answer, the misconception, the repair, the re-test date, and whether it has since been got right. The data exists (misconceptions, repair notes, re-test scheduling); the view does not.
- **Lives in:** Progress (a section) and linked from Practice feedback.
- **Edge cases:** the repeated mistake → the log surfaces the pattern; the cleared one → the log shows the repair held; the volume → grouped by subject, not a wall.

### 4. The "I don't understand" re-explain button
A tap on any step that re-explains it *more simply* — a different route into the same idea, not the answer. Genuine confusion isn't useful struggle; it just blocks. The button clears confusion without handing a shortcut to mastery.
- **Lives in:** Learn (whiteboard walkthrough) and Practice (Socratic steps).
- **Edge cases:** repeated taps → the AI tries a *different* analogy each time, not the same words slower; tapping to avoid thinking → a gentle "try once more first" nudge, not a block.

### 5. The "just answer" bypass (consented)
For the stuck learner who wants the answer now: a "just answer" option that reveals the solution, with a one-line note that it costs retention. The Socratic contract is right, but forcing struggle on someone genuinely stuck is cruel; a consented bypass respects autonomy.
- **Lives in:** Practice and Learn.
- **Edge cases:** the learner who always taps it → the AI notes the pattern, doesn't shame; the one who taps it once then does the next unaided → the tree still grows.

### 6. The growth report (what you actually kept)
A monthly retrospective: what was secured, what faded and came back, what is still shaky — shown as delayed-recall evidence, not activity. Progress rings show current state; this shows the *retrospective* "what stuck this month."
- **Lives in:** Progress.
- **Edge cases:** a bad month → honest, not shaming ("these came back, these are next"); a great month → celebrates, feeds the tree.

## 14. One complete session

The atomic unit of Propeida. Not a fixed duration — a completable loop with a low floor and no ceiling. **Design target: the core loop feels finished at ~15 minutes** (a queue, a bus ride) and extends naturally to 45+ for whoever stays. That target is an assumption to validate after launch, not a fact; real session lengths tune entry points later.

```text
Open → one screen: "Continue: <lesson> (<n> min left)"
  No decisions, no dashboard of doom. One tap to start.

Warm-up retrieval (2–3 questions on last session)
  "Still got it?" — the proof engine warming up, and the first
  retention data point of the day.

One micro-lesson: single idea, worked example, one try
  Teach → supported attempt. Finishable standing in a queue.

Targeted practice (5–7 questions, misconception-aware feedback)
  Wrong answers get named repairs, not red X's. Shared-struggle
  prevalence appears here (§13).

The close-out (the hobby mechanic)
  "Session complete: <topic> → Secured ✓ · Review in <n> days ·
   <n> topics secured this week."
  A finished thing, a growing collection, a scheduled return —
  not a streak threatening to break, but a garden growing.
```

Rules: every session must be able to end with something secured; the close-out always states what was proven and when it returns; nothing in the session displays total remaining scope. Presence signals (§13.1) may appear at open and close — never as interruption mid-lesson.

## 15. Research accounted for (the full sweep, Dec 2026)

Every dimension researched before building proceeds. Each line is a constraint the build must respect, not a feature to add.

### 15.1 Market and context (Africa / Nigeria)
- African EdTech ~$7.3B (2025) → ~$19B (2034), 11–15% CAGR; Nigeria is ~20% of the African e-learning market and the fastest-scaling national market (220M+ population, median age 19.7, 60%+ under 25).
- Nigeria internet penetration ~47.5% (116M users, late 2026); smartphone ~40.6% of adults, 55% basic phones — the market is **mobile-first, data-rationed, and often 2G/3G**. The product must assume a mid-range Android phone on a metered bundle, not a laptop on fibre.
- Nigeria National EdTech Strategy (2026–2030) is pushing national digital-learning infrastructure, LMS in 30,000 secondary schools, and 200 certified EdTech solutions — a tailwind, and a signal that **interoperability and data honesty** matter.

### 15.2 Offline-first and low-bandwidth (non-negotiable)
- Design every flow assuming connectivity is unreliable. PWA + service worker, cache-first for static content, network-first for fresh content, **delta sync** (only changed records), visible sync status (a learner who can't tell their work saved won't trust the app).
- The Efiwe/Afronet Nigerian pilots: the #1 failure was **first-run sequencing** — connectivity dropped before the minimum offline payload cached. Ship the minimum viable offline payload first, cache the rest on demand.
- localStorage is a trap (≤5MB, synchronous, blocks the main thread on low-end devices) — use IndexedDB. A storage-quota write failure must never silently halt the render (the Efiwe "blank page" bug).
- Score assessments **locally** the moment they're done, queue for upload; never require a connection to grade. Compress assets aggressively; a typical session should be ~2MB online, 0MB offline after sync.
- SMS/WhatsApp/Telegram are real channels in this market (Efiwe Zero, PadhAI) — the product should at least degrade gracefully to them, not assume a browser.

### 15.3 Accessibility and inclusion (WCAG 2.1/2.2 AA is the floor)
- 4.5:1 text contrast (3:1 large), never colour alone to convey meaning (the mastery ring already pairs colour with a label — keep it), resize to 200% without loss, reflow at 320px, captions on audio/video, no autoplay, alt text, logical heading order.
- Cognitive/learning disabilities (dyslexia, ADHD, autism): clear structure, consistent labels, predictable navigation, short blocks with illustrations, no blinking/flickering, error-tolerant forms. The "structural anxiety" tax — a learner decoding the interface has less capacity for the content — is the design north star.
- The tree, the AI voice, the crash-out must all have accessible alternatives (text, captions, a gentle mode). Voice is never the only channel.

### 15.4 Academic integrity and AI assessment
- The research is decisive: **AI detection/proctoring is decision *support*, never automated adjudication** — false positives, bias against non-native English and neurodivergent learners, privacy intrusion. Propeida's mocks are practice, not high-stakes certification, so the answer is **honest design, not surveillance**: no proctoring, no AI-detection, no biometric monitoring.
- The integrity win is **assessment redesign that makes learning visible** (the whiteboard walkthrough, explain-it-back, the error log) — not catching cheating. The Socratic contract + reviewed content is the integrity story.
- Consent and transparency: the learner always knows when AI shaped a response and can contest it.

### 15.5 Learning science (the core, already largely specced)
- Retrieval practice (g=0.37), spacing (g=0.20, optimal ISI/RI ≥0.10 <1), interleaving (g=0.40) — all already in the product (warm-up retrieval, FSRS, mixed practice). Keep them.
- Self-explanation with feedback is the strongest gap-finder (§13b #1) — the highest-value AI use.
- Desirable difficulties: the struggle is the point, but genuine confusion is not useful struggle — the "I don't understand" re-explain button clears it without a shortcut.
- Worked examples first, then fade (scaffolding), pictures with words (the whiteboard), feedback on the task not the person.

### 15.6 AI modality and personality (the research is nuanced)
- **Structure matters more than modality** (the MBA field experiment: structure +6.63 points, modality ~0). A more humanlike AI is not automatically more educational — the Socratic structure is the value, not the voice.
- **Modality agency**: students prefer text, perform worse on video, but *choice* increases engagement and accuracy. Offer voice, default to text, never force video, let the learner switch mid-session.
- **Persona customization builds trust but can shift truthfulness** (the Alignment Floor: warmth +40% sycophancy on weakly-aligned models). Tone is customisable, truth is not — the governance floor (§5) is the guardrail.
- Voice cost is real (Eleven v4 ~2.8× text) — the scalpel principle holds: voice when it earns its keep, text by default.

### 15.7 Payments and monetisation (Nigeria)
- Mobile money, USSD, bank transfer, and card are the real rails; per-lesson micropayments and data-rationed users mean the free tier must be genuinely useful and the paid tier must prove value fast.
- The Nigerian payment principle (§6) holds: pay for outcomes, not access; the free mock + first lesson free is the proof.

### 15.8 Content authoring at scale
- The university catalogue is a content-production problem (PathBuilder's "AI proposes, a human commits"): draft → review → published, bulk import, snapshot versioning, reuse of reviewed blocks. The authoring gate is the quality story.

### 15.9 What this means for the build
- **Offline-first, mobile-first, data-lean** is the architecture, not a feature.
- **Structure over modality**: the Socratic whiteboard walkthrough is the value; voice is an option, text the default.
- **Integrity by design, not surveillance**: no proctoring; the whiteboard + explain-it-back + error log are the integrity.
- **Accessibility is the floor** (WCAG AA), the tree/AI/crash-out all need accessible alternatives.
- **The AI is a scalpel** (cost + price sensitivity), grounded in reviewed content, tone customisable, truth not.

## 16. Global analogues (what works elsewhere, verified Nov 2026)

The closest platforms to Propeida's model, with real numbers. Each is a lesson, not a template to copy.

### 16.1 Duolingo (the scale benchmark, US)
- **Q3 2026:** 64.9M DAU (+29% YoY), 153.1M MAU, 13.1M paid subscribers (20% of DAU), $309M revenue (+14%), $316M bookings, 72.9% gross margin, profitable. FY2026 guidance ~$1.2B revenue.
- **Revenue mix:** subscription ~87% ($270M), advertising ~7%, Duolingo English Test ~3%, IAP ~2%. The free tier is the funnel; subscription is the business.
- **Implementation lessons:** the "Green Machine" — hundreds of small experiments (notifications, streaks) compounding into DAU growth; making the app "more social"; **speaking practice doubled** as a share of exercises; Video Call (AI conversation) bundled into Super, Max tier sunset. **Voice is a retention lever, not the core** — and per-unit AI cost reduction is what makes it affordable.
- **The honest read for Propeida:** Duolingo's free tier is genuinely useful and the paid tier is a *better experience*, not locked content. That matches Propeida's "free tier must prove the outcome" principle.

### 16.2 StudyLabAI (the closest direct analogue, Kenya)
- **90,000+ learners, 100+ countries, bootstrapped and profitable** (no outside funding). Founded Aug 2024 by two students; 1M+ lessons created.
- **Model:** freemium, monthly/yearly subscriptions **in local currency**; free plan = first uploads, paid = unlimited generation + teacher analytics.
- **Implementation:** upload PDF/slides/recordings → video explainers, quizzes, flashcards, mind maps, audio recaps, AI tutor grounded in *your* material with slide citations. **ElevenLabs voice integration → +35% premium subscriptions, +45% retention.** Growth organic via TikTok/Instagram/Google.
- **The honest read:** this is Propeida's model, proven at 90k users by two students. The differentiator is *grounding in your own material* + voice + local-currency pricing. The cost tension is explicit: "every tutor session costs money in AI computing."

### 16.3 Efiwe (the offline-first / low-end-Android benchmark, Nigeria)
- **24,482 learners, 163 countries** since Aug 2025. 8 courses, **246 languages + sign language**, WhatsApp/Telegram/SMS channels. Freemium (Pro/Group plans via Paystack/Razorpay/PayPal, currency auto-detected).
- **Implementation:** PWA, works offline after one load, executes code locally, on-device AI tutor (no per-question cost, no data leaves the phone). **The #1 field failure was first-run sequencing** — connectivity dropped before the first cache completed (the offline lesson Propeida must heed).
- **The honest read:** the offline-first, mobile-first, data-lean architecture is *proven in Nigerian schools*. The device-access constraint (80% of Fellows cited no personal devices) is the real barrier — not the software.

### 16.4 The pattern across all three
- **Freemium with a genuinely useful free tier** is the universal model; the paid tier is a better experience, not locked learning.
- **Local-currency pricing** is how the African/Asian players serve price-sensitive markets (StudyLabAI, Efiwe).
- **Voice is a retention and conversion lever** (StudyLabAI +35% subs, +45% retention; Duolingo doubling speaking), but **AI cost is the constant tension** — the scalpel principle is not optional.
- **Growth is organic via short-form social** (TikTok/Instagram) — the shareable moment is the channel.
- **Offline-first is proven** in the exact context Propeida serves; the first-run caching sequence is the thing to get right.
