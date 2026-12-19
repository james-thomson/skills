# Code explainers

Short 3Blue1Brown-style animations that explain how a piece of code or a PR works, built on
[Canvas Commons](https://github.com/canvas-commons/canvas-commons) (the maintained fork of Motion Canvas).

## Run it

```bash
npm install
npm run voice      # optional: generate the voiceover (see "Voiceover" below)
npm start          # opens the editor at http://localhost:9000
```

Press play on the timeline to watch the example. To export, use **Video Settings → Rendering**:
pick **Video (WebCodecs)** for an MP4 (needs Chrome or Edge) or **Image sequence**, then **Render**.
Files go to `output/`.

## What's here

```
src/
  kit/                  the reusable component kit (this is the "framework")
    theme.ts            colours, fonts, sizes, timings: change the look in one place
    highlight.ts        syntax highlighting for java / ts / tsx / js
    geometry.ts         helpers for finding points on box edges
    CodePanel.tsx       code with highlighting and diff morphing
    ServiceBox.tsx      a class / component / service
    Message.tsx         data moving between boxes
    StateCard.tsx       a value that changes
    CallStack.tsx       frames pushing and popping
    Caption.tsx         one line of narration
    Pointer.tsx         dashed arrow from code to a box
    narration.ts        looks up narration lines and their voice clips
  narration/example.json  the example's narration lines (what's shown and said)
  generated/voice.json  clip lengths, written by `npm run voice` (don't edit)
  scenes/example.tsx    a full worked example using every component
  project.ts            lists the scenes
storyboards/
  example.md            the storyboard the example scene was built from
public/voice/           generated voice clips
voice.config.json       which voice engine to use, and its settings
tools/
  voice.mjs             the voiceover generator
  voice/engines/        one file per voice engine (piper, edge-tts, placeholder)
  stills.html/.ts/.py   renders still frames headlessly, for checking layouts without the editor
```

## The kit in one screen

Every animated method is a generator, so you `yield*` it, and combine with `all(...)` (at the same
time) or `sequence(delay, ...)` (staggered).

| Component | Make it | Animate it |
|---|---|---|
| `CodePanel` | `<CodePanel file="X.java" code={src} language="java" startLine={41} />` | `highlightLines(42, 44)` · `highlightText('insert')` · `clearHighlight()` · `changeTo(newSrc)` · `clearMarks()` |
| `ServiceBox` | `<ServiceBox kind="@Service" title="MessageService" members={['save()']} />` | `activate()` · `deactivate()` · `dim()` · `pulse(color)` · `highlightMember('save')` · `renameMember('save', 'upsert()')` |
| `Message` | `<Message label="save(msg)" payload={{id: 42}} />` then `placeAt(box, 'left')` | `appear()` · `open()` / `close()` · `travel(fromBox, toBox)` · `setField('id', 43)` · `relabel()` · `recolor()` · `clearTrails()` · `disappear()` |
| `StateCard` | `<StateCard label="rows" value={0} />` | `set(1, colors.removed)` · `calm()` |
| `CallStack` | `<CallStack title="call stack" />` | `push('Svc.save(msg)', 'Svc.java:42')` · `pop()` · `clear()` |
| `Caption` | `<Caption />` | `say(line('intro'))` or `say('plain text')` · `finish()` · `clear()` |
| `Pointer` | `<Pointer from={() => code().lineAnchor(45, view)} to={() => box().edge('left', view)} />` | `reveal()` · `hide()` |

`highlightLines` takes **real file line numbers** (set `startLine` to the snippet's first line), so they
match the `Source:` references in the storyboard.

Colours mean the same thing everywhere: grey = structure, blue = data, orange = focus,
green = added / fixed, red = removed / bug.

## Voiceover

Captions can be spoken. Each scene has a narration file, and a script turns it into audio clips.

**1. Write the lines** in `src/narration/<scene>.json`:

```json
{
  "intro": "Why does saving the same message twice create two rows?",
  "follow": {
    "caption": "Follow one save: message 42",
    "say": "Let's follow one save: message forty-two, called Login."
  }
}
```

A plain string is shown and spoken as-is. Use `caption` + `say` when the spoken version should be
fuller than the on-screen text, or when numbers and symbols need spelling out for the voice.

**2. Use them in the scene:**

```ts
import lines from '../narration/example.json';
const line = narrator('example', lines);

yield* caption().say(line('intro'));   // shows the text and starts the voice
yield* box().activate();               // animations play while it talks
yield* caption().say(line('follow'));  // waits for 'intro' to finish first
yield* caption().finish();             // wait for the voice explicitly
```

`say()` returns once the text is up, so animation runs over the voice. It always waits for the previous
line to finish, so lines never overlap and the pacing follows the voice.

**3. Generate the clips:** `npm run voice`. Only new or changed lines are regenerated. Clips land in
`public/voice/`, and the editor picks them up automatically. Until a line has a clip (or if its text
changed since), the scene uses an estimated duration and plays silently, so it never breaks.

**Changing the voice.** Everything is in `voice.config.json`. Change `"engine"` and re-run
`npm run voice`; every clip is regenerated with the new voice.

| Engine | Install | Notes |
|---|---|---|
| `piper` (default) | `pip install piper-tts` | Free, offline, nothing leaves your machine. The voice model downloads on first use. Try `en_GB-alan-medium`, `en_GB-northern_english_male-medium`, `en_GB-jenny_dioco-medium`, `en_GB-cori-high`. Samples: https://rhasspy.github.io/piper-samples/ |
| `edge-tts` | `pip install edge-tts` and `sudo apt install ffmpeg` | Free and more natural, but it's an unofficial use of Microsoft's online service and sends the text to Microsoft. British voices: `en-GB-RyanNeural`, `en-GB-SoniaNeural`, `en-GB-LibbyNeural`, `en-GB-ThomasNeural`. |
| `placeholder` | nothing | Silence of about the right length, for timing a scene before setting up a voice. |

To try an engine without changing the config: `npm run voice -- --engine edge-tts`.
Other options: `--scene <name>` and `--force` (regenerate everything).

**Adding another engine** (ElevenLabs, OpenAI, Azure…): copy `tools/voice/engines/edge-tts.mjs`, change
`name`, `fingerprint`, `prepare` and `synthesize`, add a settings block named after it in
`voice.config.json`, and set `"engine"` to it. `synthesize` just has to write a WAV file.

**Exporting.** The WebCodecs MP4 export mixes the voice clips into the video.

## Checking layouts without the editor

With `npm start` running in another terminal:

```bash
pip install playwright && playwright install chromium   # once
python3 tools/stills.py 2 5.5 12      # seconds to capture
```

Stills go to `output/stills/`. Handy for Claude Code to look at its own work.

## Gotchas found while building this

- **Don't name your own methods after built-in node methods.** `Node` already has `morphTo`, `draw`
  and `settle` (among others), and overriding them breaks rendering. TypeScript catches most of
  these; that's why the kit uses `changeTo`, `reveal` and `calm`.
- **Anything you overlay inside a layout needs `layout={false}`**, or it becomes a flex item and pushes
  everything around.
- **Don't add `@canvas-commons/ffmpeg` 0.4.0**: it stops the editor loading. WebCodecs works instead.
- The default code highlighter is empty in Canvas Commons, so always pass `highlighter` (the kit does
  this for you via `language`).
