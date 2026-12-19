---
name: code-explainer
description: Turn a PR, diff or piece of code into a short 3Blue1Brown-style animated explainer using Canvas Commons (the Motion Canvas fork) and a ready-made component kit. Use when asked to visually explain how code or a PR works.
---

# Code explainer animations

The goal: point at some code or a PR and get a short animation that makes it *click*, the way a
3Blue1Brown video makes a maths idea click. Not an animated debugger, and not a slideshow of boxes.

The stack is **Canvas Commons** 0.4 (the maintained fork of Motion Canvas; imports come from
`@canvas-commons/*`) plus the **component kit** in this skill's `template/` folder. Scenes are
TypeScript generator functions built from kit components.

## First time in a repo: set up the project

If there's no `explainers/` folder yet:

1. Copy this skill's `template/` folder to `explainers/` at the repo root (or wherever the user
   prefers; keep it outside the main app's build).
2. `cd explainers && npm install`.
3. Read `explainers/README.md`: it has the kit's full API table and the gotchas.
4. `npm start` opens the editor at http://localhost:9000 with the worked example.

If `explainers/` already exists, use the kit that's there. It may have been customised.

## The flow

Work through these in order. Don't skip step 3.

### 1. Pin down the question

Every video answers **one** question. If the user just says "explain this PR", suggest two or three
candidate questions and let them pick. Good questions look like:

- "How does a save request get from the editor to the database?"
- "What changes about how the tree re-renders after this PR?"
- "Why does the resize happen here and not there?"

Bad: "explain the architecture", "walk through all the changes".

### 2. Gather

- Read the diff or target files.
- Read the callers and callees one level out, so you know where data comes from and where it goes.
- Pick **one concrete example** to follow through the code: a real request, a real object, real
  values. Take it from a test, fixture or log if one exists.
- If the flow is genuinely unclear from reading (async, events, framework magic like Spring proxies
  or React effects), say so and suggest running a test or adding a log line, rather than guessing.

### 3. Write the storyboard, then stop

Write `explainers/storyboards/<slug>.md` using the format below. **Stop and ask the user to check it
before building anything.** Fixing a wrong story in markdown is cheap; fixing it in animation code
isn't.

### 4. Build the scene

- Start from a copy of `src/scenes/example.tsx`. It shows every component, the section structure
  and typical pacing.
- Name the scene `src/scenes/<slug>.tsx` and add it to `src/project.ts`.
- Put every caption in `src/narration/<slug>.json` (one key per caption, taken from the storyboard's
  `Caption:` lines) and use them with `narrator('<slug>', lines)` and `caption().say(line('key'))`.
  When the spoken version should differ from the screen text (fuller sentence, numbers spelt out,
  `insert()` said as "insert"), use `{ "caption": "...", "say": "..." }`.
- One commented section per storyboard section (`// ── 2. The old flow ──`).
- Build from the kit. Only draw something custom if nothing fits; if you do, add it to `src/kit/`
  as a class following the same pattern (constructor sets defaults from `theme.ts`, animated
  methods are generators).
- Code snippets: crop to the lines that matter (15 at most) and set `startLine` to the real first
  line, so `highlightLines()` uses the same numbers as the storyboard's `Source:` lines.

### 5. Voice and check

- Run `npm run voice` to generate the voiceover. The engine is set in `voice.config.json`
  (`piper` by default, `edge-tts` as the alternative, `placeholder` for silent timing). Don't change
  the engine unless the user asks. If the engine isn't installed, tell the user the install command
  from the error and carry on with `npm run voice -- --engine placeholder` so the timing is right.
- `npx tsc --noEmit` must pass.
- With `npm start` running, capture stills at the key moments:
  `python3 tools/stills.py 3 8.5 14 ...` (seconds). Look at every image in `output/stills/`.
- Fix overlaps, text running off screen or out of its box, arrows pointing at nothing, and code
  too small to read.
- Re-check every beat against its source reference. If the animation now claims something the code
  doesn't do, fix the animation.

### 6. Hand over

Tell the user to run `npm start`, which scene to pick, roughly how long it runs, which voice it used
(or that it's silent placeholder timing), and anything still marked unverified. To export: Video
Settings → Rendering → **Video (WebCodecs)** → Render; the voice is mixed into the MP4.

## Storyboard format

```markdown
# <The question, as a question>

**Example we follow:** <the concrete thing, with real values>
**Audience:** <e.g. team devs who know React but not this module>
**Length:** <target, usually 60–180s>

## 1. <Section name>   (~20s)

**Beat 1.1**: <what the viewer should understand after this beat, one sentence>
- On screen: <which components, where>
- Motion: <what moves, appears, highlights>
- Caption: <short, under ~12 words, or none>
- Say: <spoken version, only if it should differ from the caption>
- Source: `path/to/File.java:120-134`

**Beat 1.2**: ...

## Unverified
- <anything inferred rather than read or observed, and how to confirm it>
```

A typical shape for a PR explainer (the example scene follows it):

1. **The problem**: what was wrong or missing, shown with the example
2. **The old flow**: the example travelling through the code as it was
3. **The change**: `CodePanel.changeTo()` morphing old code to new
4. **The new flow**: the same example, same layout, travelling the new way
5. **Why it matters**: the visible difference (fewer rows, no race, fewer re-renders)

Keeping the same example and layout across 2 and 4 is what makes the difference obvious.

## Kit cheat sheet

Full details are in `explainers/README.md`. All animated methods are generators: `yield*` them, and
combine with `all(...)` or `sequence(delay, ...)` from `@canvas-commons/core`.

- `CodePanel`: `highlightLines(from, to)`, `highlightText(pattern)`, `clearHighlight()`,
  `changeTo(newCode)` (red/green diff marks), `clearMarks()`, `lineAnchor(line, view)`
- `ServiceBox`: `activate()`, `deactivate()`, `dim()`, `pulse(color)`, `highlightMember(text)`,
  `renameMember(match, text)`, `edge(side, view)`
- `Message`: `placeAt(box, side)`, `appear()`, `open()`, `close()`, `travel(from, to, {trail})`,
  `setField(key, value)`, `relabel(text)`, `recolor(color)`, `clearTrails()`, `disappear()`.
  Add messages to `view`, not inside a layout.
- `StateCard`: `set(value, tone)`, `calm()`
- `CallStack`: `push(name, detail)`, `pop()`, `clear()`
- `Caption`: `say(line('key'))` shows the text and starts the voice, returning once the text is up
  (animations run over the voice; the next `say` waits for the previous line). `finish()` waits for
  the voice. Plain strings still work for unspoken text.
- `narrator(scene, lines)`: looks up narration lines; falls back to estimated timing with no audio
  if a clip is missing or stale
- `Pointer`: pass `from`/`to` as functions so it follows nodes; `reveal()`, `hide()`

## Animation rules

- **One idea per beat.** Roughly 5–15 seconds each. If a beat needs two captions, split it.
- **Things persist.** Once an object is on screen it keeps its identity: move it, change it,
  highlight it, but don't remove it and redraw it.
- **Highlight, don't cut.** Dim what isn't relevant rather than hiding it.
- **Fixed colour meanings** (in `theme.ts`): grey structure, blue data, orange focus, green
  added/fixed, red removed/bug. Don't use them for anything else.
- **Pace for a first-time viewer.** `waitFor(timing.beat)` after anything important lands.
- **Let the voice set the pace.** Don't hand-tune waits around narration; `say()` and `finish()`
  already wait for the clip. Write narration to be heard: short sentences, no symbols or code syntax.
- **Prefer motion over text.** If a caption is explaining what's moving, the motion isn't clear
  enough yet.

## Accuracy rules

These matter more than how it looks. A good-looking wrong explanation does damage.

- Every beat has a `Source:` pointing at real files and lines, or at a test or log that showed it.
- Anything inferred goes under **Unverified** in the storyboard and is flagged when handing over.
- Don't simplify in a way that becomes false. Leaving out detail is fine; showing a call order that
  doesn't happen is not.
- If the code changes after the storyboard was approved, re-check the affected beats.

## Gotchas

- Never give a kit class a method named after a built-in node method (`morphTo`, `draw`, `settle`,
  `remove`, `add` and others). Overriding them breaks rendering. `tsc` usually catches it.
- Overlays placed inside a layout need `layout={false}` or they get pushed into the flex flow.
- Don't add `@canvas-commons/ffmpeg` 0.4.0: it stops the editor loading.
- Check the Canvas Commons API in `node_modules/@canvas-commons/2d/lib/*.d.ts` rather than trusting
  memory of Motion Canvas; it's close but not identical.
