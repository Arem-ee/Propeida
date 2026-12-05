# Propeida motion context for Google Flow

**What this file is.** A single reference document that gives an AI video model the whole
Propeida context: what the product is, who it is for, what it actually does, how it looks and
sounds, and the exact kinetic-typography motion language we want. Paste the master prompt
(§1) into Flow for a quick start, or paste the block that matches the shot you are making.
Attach this file as context when the tool supports a reference document.

**How to use it in Flow.**

1. Start from §1 for a full ad. For a single shot, paste §9 with the scene you want.
2. For exact logo, mascot and type fidelity, use image-to-video or first-frame mode with a
   supplied frame, and paste the matching shot block as the motion instruction.
3. Keep §10 (negative list) in every prompt. It is what stops the model drifting into
   generic tech-ad motion.
4. Generate at the highest frame rate the tool offers, then conform to the delivery spec in
   §11. Motion judged at 24 fps looks cheap even when the render is smooth.

---

## 1. Master prompt (full ad, 20 to 30 seconds)

```text
Create a premium 20-30 second brand film for Propeida, a Nigerian exam-preparation
platform for JAMB and Post-UTME candidates.

Visual world: warm off-white paper background (#fffdf8), near-black ink (#000000),
one confident blue (#2563eb) with a deeper blue (#1E3FAE) for depth, soft cream
(#fef6e9) accents. Rounded, friendly, editorial. Generous negative space. No
gradients-as-decoration, no glassmorphism, no neon, no stock-photo students.

Typography: a rounded geometric display face (Fredoka-like) for headlines and a
clean humanist sans (Nunito-like) for captions. Big type, tight leading, confident
weight. Text is the hero, not a label under a picture.

Motion: sharp and smooth kinetic typography. Every word arrives on a precise
spring, rises 24-40 px, settles from 96% scale with a 2-3% overshoot, and holds
dead still. Cuts land on the beat. No linear motion, no constant drift, no
spinning, no random floating. Camera is locked or makes one slow, deliberate push.
Type masks wipe in the direction of reading. Maths and numbers are set cleanly and
count or resolve rather than spin.

Structure:
1. Hook (0-4s): one blunt line, word by word. "JAMB does not reward memorising."
2. Turn (4-9s): the mascot pops in, second line lands. "It rewards knowing why."
3. Mechanism (9-18s): three fast, clean shots of the real product idea: a lesson
   teaches one small idea, a worked example resolves step by step, a wrong answer is
   named kindly and repaired.
4. Proof (18-24s): a progress ring fills, a review returns before it is forgotten.
5. Close (24-30s): wordmark, one promise line, "Start free", "propeida.online".

Audio: no voice-over. A minimal, warm percussive bed with a soft tick on each word
landing. Optional one-line Nigerian student voice at the close.

Finish: crisp, high contrast, no film grain, no vignette, no lens flare.
```

---

## 2. Brand snapshot

| Field | Value |
|---|---|
| Name | Propeida |
| Category | Computer-based test (CBT) exam preparation |
| Core promise | Every session ends with proof you learned something, and you only ever see the next step |
| One-line position | Learn the topic, answer it, see why it works, then sit a mock that feels like the real hall |
| Free tier | Real free practice and a first lesson, no card needed |
| Paid | Depth, volume and personalisation, never access to a foundational idea |
| Trust line | Questions are built from candidate recollections and checked by hand. Not official questions. No affiliation with JAMB, Post-UTME bodies, or any exam authority. Never claim a score or admission outcome. |
| Language | Nigerian English, British spelling, plain connected sentences |
| Tone | Warm, calm, encouraging, never hyped, never childish |

**Do not say:** "official", "guaranteed", "AI-powered everything", "crack JAMB",
"top your class", "be number one". We do not rank, threaten streaks, or sell fear.

---

## 3. Audience

**Primary.** Nigerian secondary-school leavers and prospective university students,
roughly 15 to 19, preparing for JAMB UTME or a university Post-UTME screen. They
study on a phone, often on a mid-range Android, sometimes on a shared or metered
connection. They already use free PDFs, paper booklets, YouTube and WhatsApp study
groups. They are motivated but time-poor and easily discouraged by platforms that
show a mountain of locked content.

**Secondary.** Parents and guardians who pay for lesson centres and practice apps,
and who want proof the money is doing something. Small and medium lesson centres in
Lagos, Ibadan, Abuja, Enugu and Onitsha that need a credible digital practice tool.

**Mindset to design for.** "I do not want another app that shouts at me. I want to
know what to do next, and I want to feel it working." The ad should feel like a
calm, competent friend who has already read the syllabus, not a hype machine.

**Cultural grounding.** Nigerian names, faces, hairstyles and settings. A blue and
cream palette that reads calm and trustworthy, not luxury. English is the language
of the exam, but the warmth is Nigerian.

---

## 4. What the product actually does

The learning loop, in order. Every ad should be honest to this sequence.

1. **Diagnose.** One question before teaching, so the starting point is real.
2. **Learn one small idea.** A short lesson card, one concept, plain words, a
   worked example, and a quick inline check.
3. **Practise with explanation.** Answer one question, get the reason straight
   away. A wrong option is mapped to a named misconception, then a repair lesson.
4. **Sit a timed mock.** Full length, on screen, countdown visible, auto-submit at
   zero. No paper, no PDF, no second screen.
5. **Review before forgetting.** Topics return on an expanding interval, and each
   review is a retrieval, not a re-read.
6. **See proof.** Progress shows accuracy so far and what is secure, developing, or
   not started. It is honest about what it measures.

**Signature product ideas worth showing (do not overclaim shipped status):**

- The worked example that resolves line by line, with the reason beside every step.
- The named misconception: "you swapped the base and the power", not "wrong".
- The review that arrives before the idea fades.
- The growth tree concept: a named tree that grows only on genuine mastery, never on
  logins or taps. Use it as a visual metaphor for earned progress, not as a literal
  feature claim unless the shot is explicitly about the tree.

**What we never show:** leaderboards, rank tables, streak threats, a wall of locked
lessons, a generic chatbot, or a stock rocket-launch metaphor.

---

## 5. Voice and copy rules

- British spelling: colour, practise (verb), practice (noun), centre, organise.
- No em dashes. Use commas, full stops, or "and".
- Plain, connected sentences. One main idea per sentence. Simple level-4 English.
- Keep the necessary subject word even when it is long: "misconception",
  "retrieval", "worked example".
- Numbers and quantities are bolded in working, never shouted in the voice-over.
- Claims are modest and true. "Shows what improved" not "guarantees mastery".
- The mascot speaks in short, warm, human lines. It never mocks the learner.

**Approved lines (reuse, do not paraphrase into hype):**

- "JAMB does not reward memorising. It rewards knowing why."
- "Learn it. Answer it. See why it works."
- "We teach before we test."
- "A wrong answer is a diagnosis, not a verdict."
- "It comes back before you forget it."
- "Every session ends with proof you learned something."
- "Start free. No card needed."
- "propeida.online"

---

## 6. Visual identity

**Colour (use these exact values):**

| Token | Hex | Use |
|---|---|---|
| Paper | `#fffdf8` | Background, the default world |
| Ink | `#000000` | Headlines, primary type |
| Ink soft | `#3d4b63` | Captions, secondary text |
| Blue | `#2563eb` | Primary action, one accent per shot |
| Deep blue | `#1E3FAE` | Depth, gradient end, shadow tone |
| Cream | `#fef6e9` | Warm accent block, footer strip |
| Line | `#e5e7eb` | Hairlines, empty rings |

Rule: one blue accent per frame. If everything is blue, nothing is.

**Type.**

- Display: a rounded geometric sans in the Fredoka family, weight 500 to 700.
- Body and captions: a humanist sans in the Nunito family, weight 400 to 800.
- Headline sizes are large and tight. Leading around 1.05 to 1.1.
- Captions sit lower, smaller, and never compete with the headline.
- Maths: set cleanly, with real operators and superscripts, never as an image of
  handwriting. A number that changes should count or resolve, not spin.

**Logo and mascot.**

- Wordmark: "Propeida" in the display face, blue, tight tracking.
- Mark: a rounded blue square with a white bowl and a blue "P".
- Mascot: a friendly rounded character with a soft cream-and-blue palette. It can
  pop, breathe, and react, but it never bounces around the frame without reason.
- Mascot behaviour: one entrance per scene, a small settle, then stillness. It is a
  calm companion, not a sugar-rush sidekick.

**Illustration.**

- Nigerian students with real features, hands, shoes, varied body shapes and
  hairstyles, in colourful but harmonious outfits.
- Editorial, flat-with-depth, warm. Not 3D render, not anime, not corporate stock.
- One idea per illustration. Label only what the task needs.

**Layout.**

- Generous margins. Content sits on a clear grid.
- One focal point per shot. The eye should never have to choose.
- Rounded corners (16 to 28 px at 1080p scale), soft shadows, no heavy borders.

---

## 7. Motion design system (the core of this document)

**Definition of the look.** Sharp and smooth means two things at once. Sharp is
timing and precision: arrivals land exactly on the beat, holds are dead still, cuts
are clean. Smooth is continuity: 60 fps, no stutter, no linear drift, no visible
jitter, and easing that never starts or stops abruptly.

**Frame and timing.**

- Build and judge at 60 fps. Deliver at 30 or 60.
- Word landings are 8 to 12 frames apart at 60 fps. Never faster than 6.
- A line holds for at least 24 frames before the next move.
- Cuts land on a musical beat or a deliberate silence, never mid-word.

**Easing.**

- Entrances: a stiff spring, damping around 0.8 to 0.9, mass around 0.7, no more
  than 2 to 3 percent overshoot.
- Exits and masks: ease-out-expo, roughly `cubic-bezier(0.16, 1, 0.3, 1)`.
- Never linear. Never ease-in-out for a word arrival. Never a bouncy cartoon spring.
- If the tool cannot do springs, approximate with a 10 to 14 frame ease-out and a
  2 percent scale settle.

**Kinetic typography rules.**

1. Words arrive one at a time, in reading order. A line is a sequence, not a block.
2. Each word rises 24 to 40 px (at 1080p), from 96% scale, with a 2 to 3% settle.
3. Opacity goes 0 to 1 in the first 3 frames. No long fades.
4. A mask wipe reveals the word in the reading direction. The mask edge is crisp.
5. Tracking settles from slightly loose to final in the last 4 frames.
6. Emphasis is scale and weight, not colour spam. One blue word per line at most.
7. Numbers count or resolve to the final value. They never spin or roll endlessly.
8. Maths tokens are typeset, aligned, and revealed with the narration beat.
9. The line holds dead still. No idle float, no breathing, no parallax on text.
10. Exit is a clean cut or a fast mask out. No shrink-to-nothing, no spin away.

**Camera.**

- Locked for most shots. One slow push (2 to 4 percent over the shot) is the
  maximum. No orbit, no handheld shake, no crash zoom.
- If a move is needed, it is a single deliberate dolly on a straight line.

**Transitions between scenes.**

- Hard cut on the beat is the default.
- A 6 to 10 frame mask wipe in the reading direction is the only ornament.
- Match cut on a shape or a colour: the blue underline becomes the blue button.
- No cross-dissolve longer than 8 frames. No glitch, no RGB split, no light leak.

**Texture and finish.**

- Flat paper background. Optional 1 to 2 percent paper grain, never heavy.
- No film grain, no vignette, no lens flare, no chromatic aberration.
- Shadows are soft and short, never long and dramatic.
- Contrast is high. Black on paper is the base.

**Audio.**

- No voice-over for the main cut. A minimal warm percussive bed, a soft tick on
  each word landing, a low swell into the close.
- Optional one Nigerian student voice line at the close, recorded, not synthetic.
- Sound must feel like a calm room, not a trailer.

---

## 8. Shot grammar (the reusable building blocks)

| Shot | Purpose | Motion |
|---|---|---|
| Word rise | A single line lands | Word-by-word rise, 96% to 100%, 2% settle |
| Mask wipe | A phrase reveals | Crisp left-to-right mask, 8 frames |
| Number resolve | A quantity appears | Count or snap to value, no spin |
| Ring fill | Progress | 0 to target over 20 to 30 frames, ease-out, then still |
| Card slide | A product idea | One card enters 24 px, settles, holds |
| Mascot pop | Warmth beat | Scale 0.75 to 1, 6 frames, small settle, then still |
| Match cut | Continuity | Blue underline becomes blue button |
| Hard cut | Scene change | On the beat, no transition |

---

## 9. Scene blocks (paste one at a time)

### 9a. Hook (4 seconds)

```text
Paper background #fffdf8. One line, centred, huge rounded display type in
#000000: "JAMB does not reward memorising."

Words arrive one at a time, left to right, 10 frames apart at 60 fps. Each word
rises 32 px from 96% scale, opacity 0 to 1 in 3 frames, settles with a 2% overshoot.
A crisp mask wipes each word in the reading direction. The line then holds dead
still for 30 frames. No camera move. No music yet, only a soft room tone.
```

### 9b. Turn (5 seconds)

```text
Same paper world. The Propeida mascot pops in at the top centre: scale 0.75 to 1
over 6 frames, small settle, then completely still. Below it, the line
"It rewards knowing why." lands word by word, same spring and mask rules.

The word "why" is the only blue (#2563eb) word. Everything else is ink. Hold 30
frames. A soft percussive tick lands on each word. No camera move.
```

### 9c. Mechanism (9 seconds, three shots)

```text
Shot 1 (3s): A lesson card slides up 24 px and settles. Headline "We teach before
we test." A worked example resolves line by line beneath it, each line masked in
over 6 frames, the reason in #3d4b63 beside the working. Numbers resolve, never spin.

Shot 2 (3s): A single question card. Four options. One is chosen. The wrong option
is outlined in amber, not red, and a caption lands: "A wrong answer is a diagnosis,
not a verdict." The correct option then settles in blue.

Shot 3 (3s): A review card returns. Caption: "It comes back before you forget it."
A ring fills from 0 to 72 percent over 24 frames, eases out, then holds dead still.

Hard cuts between shots, on the beat. Locked camera throughout.
```

### 9d. Proof (6 seconds)

```text
A progress ring, large, centred, on paper. It fills from 0 to the target over 30
frames with an ease-out, then holds. Inside the ring, a number counts up and snaps
to the final value. Caption below, word by word: "Every session ends with proof you
learned something."

One blue accent only. No confetti, no burst, no stock celebration. The stillness is
the reward. Hold 30 frames.
```

### 9e. Close (6 seconds)

```text
Paper background. The Propeida wordmark in blue display type, centred, settles from
96% over 8 frames. Beneath it: "Start free. No card needed." in ink, word by word.
Then "propeida.online" in #3d4b63, masked in over 6 frames.

A single blue underline wipes left to right beneath the wordmark and becomes the
button shape. Everything holds. Soft warm chord resolves. No fade to black longer
than 8 frames.
```

---

## 10. Negative list (paste into every prompt)

```text
Avoid: generic tech-ad gradients, purple-blue neon, glassmorphism, glowing
outlines, particle fields, floating 3D shapes, stock-photo students, drone shots,
rocket launches, light leaks, lens flare, film grain, heavy vignette, chromatic
aberration, glitch effects, RGB split, spinning text, endless number rolls,
bouncing cartoon springs, constant idle floating, parallax on text, handheld shake,
crash zooms, orbit camera moves, cross-dissolves longer than 8 frames,
leaderboards, rank tables, streak threats, red error cross marks, confetti bursts,
"official" or "guaranteed" claims, and any JAMB or exam-body logo.
```

---

## 11. Delivery specification

| Item | Spec |
|---|---|
| Master aspect | 16:10, 2560 x 1600 (MacBook Air native), landscape |
| Social vertical | 9:16, 1080 x 1920, keep type inside the middle 80 percent |
| Square | 1:1, 1080 x 1080 |
| Frame rate | 30 or 60 fps, judged at 60 |
| Duration | 10s cutdown, 20-30s brand, 6s bumper |
| Safe area | 8 percent margin all round, 12 percent top and bottom on vertical |
| Captions | Burned in for social, sentence case, Nunito 700, high contrast |
| Logo | Wordmark plus mark, blue on paper, minimum 120 px wide at 1080p |
| Audio | No voice-over on the main cut, percussive bed, soft tick per word |
| File | H.264 MP4, high bitrate, no watermark |

---

## 12. Consistency checklist before approving a render

- [ ] One blue accent per frame, everything else ink on paper.
- [ ] Every word lands on a spring, rises, settles 2 to 3 percent, then holds still.
- [ ] No linear motion anywhere. No idle float on text or mascot.
- [ ] Cuts land on the beat. No transition longer than 10 frames.
- [ ] Camera locked, or one slow straight push. No orbit, shake, or crash zoom.
- [ ] Maths and numbers are typeset and resolve, never spin.
- [ ] Mascot appears once per scene, settles, and stays calm.
- [ ] Copy follows the approved lines. British spelling. No em dashes.
- [ ] No "official", no "guaranteed", no exam-body logo, no rank or streak threat.
- [ ] Type is legible at 360 px wide on a phone.
- [ ] The final frame holds the wordmark, the promise, and "propeida.online".