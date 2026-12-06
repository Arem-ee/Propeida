# Motion Graphics: a concept-by-concept research reference

Compiled 2026-12-05 from published guidance and teardowns: Apple HIG (Motion),
Apple WWDC (Designing Fluid Interfaces 2018, Animate with Springs 2023),
IBM Design Language (classic principles, tips & techniques), Adobe and Toon
Boom animation principles, Figma's "Principles in Motion", the Design for
Motion textbook, Motionographer's teardown of Apple's "Don't Blink", Crafting
UI's teardown of Apple's "Intention", and current kinetic-typography guides.

---

## 1. What motion graphics is

Motion graphics is graphic design with time as a dimension: type, shape,
colour and image composed into change. It differs from character animation in
subject (information, brand, interface) not in principles. The recurring
finding across sources: **there is no good motion design without good graphic
design first**. Motion amplifies a strong frame; it cannot rescue a weak one.

Practical rule: design the frame, then design the change.

---

## 2. Composition and staging

**Staging** means directing attention. In motion it becomes visual hierarchy
over time: the viewer should always know where to look.

Key findings:
- One focal point at a time. When every element animates at once, the eye
  cannot choose (Adobe, Toon Boom, IBM).
- Use the rule of thirds and deliberate off-centre placement; layer foreground,
  midground and background for depth (Leyline Pro).
- Negative space is an active material, not leftover space: it creates
  breathing room and tension (Envato Tuts+).
- Complexity trade-off (IBM): simple compositions can carry expressive motion;
  dense compositions need subtle motion. Information density and animation
  density are inversely related.
- Group what belongs together, separate what can stand alone.

Checklist: squint at any frame. Is one thing clearly dominant? Can you name it?

---

## 3. Contrast and colour

**Contrast creates tension**, and tension is what holds attention: positive vs
negative space, light vs dark, large vs small, fast vs slow (Design for Motion).

Colour findings:
- Colour attracts attention, differentiates information and reinforces brand
  identity; consistency matters more than palette size (PolyCC fundamentals).
- Colour temperature sets emotional register: cool blues/teals read as trust
  and calm, warm oranges/reds as energy and urgency, neutrals as premium
  precision (Motion Story). The strongest use is a *shift* between sections -
  warm/agitated problem, cool/calm solution - so the viewer feels the turn.
- One or two accents, not five. If everything is coloured, nothing is.

Accessibility: text over motion needs 4.5:1 contrast (3:1 for large text)
across the *whole* reading interval, not just the brightest frame (W3C, Open
Design).

---

## 4. Typography in motion (kinetic type)

The evidence here is the most consistent of any concept:

- **Hierarchy: one loud thing per view.** If two elements animate at once,
  that is a fight, not a hierarchy (Art of Styleframe).
- **Reading time beats animation time.** Words that are still moving are not
  being read. Move in, settle, hold, then leave.
  - Hold rule of thumb: about one third of a second per word, plus one second,
    measured *after settling* (Gradiently).
  - Whole reveal under ~800ms; per-character stagger under ~40ms (Art of
    Styleframe).
  - Slower readers, small screens and second-language readers need more.
- **One entrance style for the piece.** Pick a motion language (rise, pop,
  wipe, typewriter) and keep it.
- **Avoid:** words moving while being read, every word animating differently,
  spinning/flipping letters, cuts faster than reading speed, motion unrelated
  to meaning.
- **Meaning-driven motion:** animate the signified. Apple's "Don't Blink"
  re-engineers the word "re-engineered"; "low-light" dims.
- **Semantic line breaks:** break at meaningful groups, never strand a modifier
  away from its noun (Open Design).
- **Spacing:** check real phrases, not lorem ipsum. Tight tracking that works in
  a static headline can crowd when moving or small.
- Test at the real display size: a 72px title shown at 360px wide is a 24px title.

---

## 5. Timing and rhythm

Timing is hierarchy in the fourth dimension (Envato Tuts+). It carries mood:
fast feels urgent, playful or careless; slow feels calm, premium or dramatic;
a short pause reads as confidence, a long one as tension (The Weight of Motion).

Findings:
- **Hold after settling.** The hold is the part people skip; it is what makes a
  line readable (Gradiently).
- **Rhythm comes from contrast**, not constant speed: calm moments make fast
  moments feel intentional (601MEDIA).
- Repetition of a beat creates rhythm; variation in composition creates rising
  and falling tension (Design for Motion).
- Pace to the slowest reader, not the designer who has seen it 50 times.

---

## 6. Easing and curves

- Slow in / slow out (ease) removes the mechanical feel of linear motion.
  Almost nothing in the physical world starts and stops at constant speed.
- **Avoid long exponential eases** as elements settle; they delay arrival (IBM).
- **Springs are the only animation type with continuous position and velocity**,
  so they handle gesture-driven and interrupted motion naturally; start with
  100% damping (no bounce) and add overshoot only when it means something
  (WWDC23 "Animate with Springs").
- Keep one or two curves per piece. Inconsistent easing reads as randomness.
- A common premium look: fast start, long gentle deceleration, very small settle.

---

## 7. The twelve principles, applied to graphics

From Adobe, Toon Boom and IBM's adapted interpretations:

1. **Squash & stretch** - restrained for graphics; precision over cartoonish deformation.
2. **Anticipation** - a small opposite move before the main action signals what is about to happen; also draws the eye.
3. **Staging** - composition, focus, and one action at a time.
4. **Pose to pose** - decide the few key frames first; everything else is interpolation.
5. **Follow-through & overlapping action** - parts of one object do not start or stop together; secondary elements lag. This is the most commonly skipped principle and one of the biggest quality differentiators.
6. **Slow in & slow out** - easing.
7. **Arc** - natural paths curve; IBM suggests single-axis translation with slight overlap instead of chaotic multi-axis moves.
8. **Secondary action** - enhances the main action without competing.
9. **Timing** - weight, mood, urgency.
10. **Exaggeration** - exaggerate function and meaning, not decoration.
11. **Solid drawing** - weight, momentum, believable volume.
12. **Appeal** - comes from the design: typography, silhouette, balance, colour.

---

## 8. Motion primitives, transitions and continuity

A motion system is a small set of reusable verbs (601MEDIA):
- Entrances/exits: fade+move, scale, mask reveal
- Emphasis: pop, underline sweep (sparingly - overuse reads as advertising)
- Transitions: cut, match cut, morph, directional wipe
- Camera language: when to pan, zoom, or simply cut

Continuity findings:
- Apple's "Intention" changes light/dark four times with only one hard cut; the
  rest are *moves* - a shape grows to cover the frame, or the old picture tips
  away to reveal the next. The eye keeps its place (Crafting UI).
- Spatial consistency: things should leave and re-enter on symmetric paths;
  motion should follow the direction of the gesture (WWDC18).
- Hard cuts are a tool: save them for the moment that should break the pattern.
- Match cuts connect shots through a shared shape, position or movement.

---

## 9. Shape, transformation and 3D space

- Morphing works when start and end share topology; otherwise use a mask wipe
  or a match cut.
- Draw strokes on (animate stroke weight from zero) rather than crossfading
  shapes; crossfades produce muddy in-between silhouettes (IBM).
- Depth cues available even in 2D: scale, blur (depth of field), shadow
  softness, parallax, occlusion, atmospheric dimming.
- Camera moves should be controlled and purposeful; chaotic camera motion
  reads as uncertainty (IBM). Push/pull/orbit, one axis at a time.
- 2D type in 3D space: put words on separate Z planes, blur the far ones
  slightly and let shadows fall off with depth.

---

## 10. Storytelling and structure

- Every piece needs an arc: exposition, rising action, climax, resolution
  (The Theory and Practice of Motion Design).
- Build a **beat map** before animating: for each beat, what changes, why now,
  and what should the viewer notice (601MEDIA).
- Front-load value in the first five seconds for marketing and social pieces;
  delay the logo, accelerate clarity.
- Problem → solution → proof is the common brand structure; contrast carries
  the emotional turn (Leyline Pro).

---

## 11. Sound design

Sound is structure, not polish (601MEDIA, Motion Story):
- Music sets the baseline emotion; SFX anchor events (clicks, whooshes, low
  hits on reveals); silence is a tool for emphasis.
- Animate to the audio, not the reverse: lock the track first, then time cuts.
- Mix for phone speakers.
- A piece should still work muted, but sound is roughly half of the perceived
  production value.

---

## 12. Style, visual language and the design system

- Create 3-6 **style frames** before animating: they prove typography,
  hierarchy, iconography, colour, grid and safe margins (Design for Motion).
- Pick a medium deliberately: 2D, 3D, illustration, collage, live action.
- Motion identity = a small vocabulary of movements used consistently
  (entrances, transitions, emphasis).
- "Appeal" is a design property: strong silhouette, balanced composition,
  considered colour contrast.

---

## 13. Technical craft

- Frame rate: 24fps for filmic feel, 30 for web/social, 60 for interaction.
  Smoothness is not just fps - it is how much changes between adjacent frames
  (WWDC18).
- Motion blur encodes movement the way the eye expects; motion stretching is
  a stylised alternative.
- Stop off-screen or backgrounded animation; animate only properties that
  the platform can composite cheaply (transform, opacity).
- Do not assume 60Hz; measure on the target device.
- Deliver at the right resolution and codec for the destination; check the
  actual compressed output, not the editor preview.

---

## 14. Accessibility and safety

From W3C WCAG, Chrome, MDN and the HIF guidelines:
- **Reduced motion must be a designed alternative, not a global
  `animation-duration: 0`.** Remove parallax, camera travel and large-field
  movement; keep state changes and essential feedback. A global 0.01ms hack can
  itself be jarring and can leave content hidden at `opacity: 0`.
- **Flashing:** no more than three flashes in any one second (WCAG 2.3.1);
  saturated red flashing is more dangerous; big contrast changes are triggers.
- **Pause/stop/hide** for anything that auto-runs longer than five seconds
  alongside other content (WCAG 2.2.2).
- Vestibular risks: parallax, opposing foreground/background motion, large
  zooms, spinning, auto-scroll, peripheral movement.
- Keep the final state: after disabling animation, content must still be
  visible and focusable.
- Provide a non-motion way to get any information that motion conveys.

---

## 15. Process that the sources agree on

1. Write the script and the takeaway.
2. Beat map: one idea per beat.
3. Storyboard for comprehension; mark the focal point per beat.
4. 3-6 style frames: typography, colour, grid, safe areas.
5. Animatic with the real timing and a scratch track - fix pacing here, where it is cheap.
6. Define the motion system (primitives, easing, durations).
7. Animate with continued hierarchy review.
8. Sound design and mix.
9. Test with someone who has not seen the script: what do they remember?

---

## 16. Failure modes worth memorising

- Everything animates at once (no hierarchy).
- Text moves while being read.
- Every word has a different animation.
- Linear easing on anything a person reads.
- Long exponential settles that make the piece feel late.
- No hold after a reveal.
- Decoration with no meaning.
- Crossfading silhouettes instead of drawing the shape.
- Inconsistent easing or direction across scenes.
- Ignoring reduced motion or flashing limits.
- Testing only on a large monitor with headphones.
