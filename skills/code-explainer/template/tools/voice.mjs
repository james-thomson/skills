#!/usr/bin/env node
/**
 * Turns narration lines into audio clips.
 *
 *   npm run voice                      generate anything new or changed
 *   npm run voice -- --engine edge-tts use a different engine just this once
 *   npm run voice -- --scene example   only one scene
 *   npm run voice -- --force           regenerate everything
 *
 * Reads   src/narration/<scene>.json        { "intro": "Text to show and say", ... }
 *         (or { "intro": { "caption": "Short text", "say": "Fuller spoken version" } })
 * Writes  public/voice/<scene>/<key>-<hash>.wav
 *         src/generated/voice.json          durations, used by the scenes for timing
 *
 * The engine and its settings live in voice.config.json. Each engine is one file in
 * tools/voice/engines/, so adding another (ElevenLabs, OpenAI…) means adding one file.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {wavDuration} from './voice/wav.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const narrationDir = path.join(root, 'src/narration');
const audioRoot = path.join(root, 'public/voice');
const manifestPath = path.join(root, 'src/generated/voice.json');
const enginesDir = path.join(root, 'tools/voice/engines');

// ── Arguments ─────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const option = name => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const available = fs
  .readdirSync(enginesDir)
  .filter(f => f.endsWith('.mjs'))
  .map(f => f.replace(/\.mjs$/, ''));

if (flag('help') || flag('list')) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*\n?/, ''));
  console.log(`Engines available: ${available.join(', ')}`);
  process.exit(0);
}

// ── Config and engine ─────────────────────────────────────────────────
const config = JSON.parse(fs.readFileSync(path.join(root, 'voice.config.json'), 'utf8'));
const engineName = option('engine') ?? config.engine;
if (!available.includes(engineName)) {
  fail(`Unknown engine "${engineName}". Available: ${available.join(', ')}`);
}
const engine = (await import(pathToFileURL(path.join(enginesDir, `${engineName}.mjs`)).href)).default;
const settings = config[engineName] ?? {};
const fingerprint = engine.fingerprint(settings);

try {
  engine.prepare(settings);
} catch (e) {
  fail(e.message);
}

// ── Narration files ───────────────────────────────────────────────────
const onlyScene = option('scene');
const force = flag('force');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

const scenes = fs.existsSync(narrationDir)
  ? fs.readdirSync(narrationDir).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, ''))
  : [];
if (scenes.length === 0) fail(`No narration files in ${path.relative(root, narrationDir)}/`);
if (onlyScene && !scenes.includes(onlyScene)) fail(`No narration file for scene "${onlyScene}"`);

// Drop scenes whose narration file has gone.
for (const scene of Object.keys(manifest)) {
  if (!scenes.includes(scene)) {
    delete manifest[scene];
    fs.rmSync(path.join(audioRoot, scene), {recursive: true, force: true});
  }
}

console.log(`Voice: ${engineName} (${fingerprint.split('|').slice(1).join(', ')})`);
let made = 0;
let kept = 0;
let failed = 0;

for (const scene of scenes) {
  if (onlyScene && scene !== onlyScene) continue;
  const lines = JSON.parse(fs.readFileSync(path.join(narrationDir, `${scene}.json`), 'utf8'));
  const sceneDir = path.join(audioRoot, scene);
  fs.mkdirSync(sceneDir, {recursive: true});
  const entries = (manifest[scene] ??= {});
  console.log(`\n${scene}`);

  for (const [key, value] of Object.entries(lines)) {
    if (key.startsWith('_')) continue; // "_comment" etc.
    const text = typeof value === 'string' ? value : value?.say ?? value?.caption;
    if (typeof text !== 'string' || text.trim() === '') continue;

    const hash = crypto.createHash('sha1').update(`${fingerprint}\n${text}`).digest('hex').slice(0, 8);
    const fileName = `${key}-${hash}.${engine.extension}`;
    const filePath = path.join(sceneDir, fileName);
    const existing = entries[key];

    if (!force && existing?.hash === hash && fs.existsSync(filePath)) {
      kept++;
      continue;
    }

    try {
      process.stdout.write(`  ${key} … `);
      engine.synthesize(text, filePath, settings);
      const duration = Math.round(wavDuration(filePath) * 1000) / 1000;
      entries[key] = {file: `/voice/${scene}/${fileName}`, duration, text, hash, engine: fingerprint};
      console.log(`${duration.toFixed(1)}s`);
      made++;
    } catch (e) {
      console.log('failed');
      console.error(indent(e.message));
      failed++;
    }
  }

  // Forget lines that were removed from the narration file.
  for (const key of Object.keys(entries)) {
    if (!(key in lines)) delete entries[key];
  }
  // Delete clips nothing points at any more (old versions of changed lines).
  const inUse = new Set(Object.values(entries).map(e => path.basename(e.file)));
  for (const f of fs.readdirSync(sceneDir)) {
    if (!inUse.has(f)) fs.rmSync(path.join(sceneDir, f), {force: true});
  }
}

fs.mkdirSync(path.dirname(manifestPath), {recursive: true});
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

console.log(`\n${made} generated, ${kept} unchanged${failed ? `, ${failed} failed` : ''}.`);
if (made > 0) console.log('The editor reloads automatically if it is running.');
process.exit(failed ? 1 : 0);

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function indent(text) {
  return text
    .split('\n')
    .map(l => `    ${l}`)
    .join('\n');
}
