import {spawnSync} from 'node:child_process';

/** Runs a command, feeding `input` on stdin. Throws with its stderr if it fails. */
export function run(cmd, args, {input} = {}) {
  const result = spawnSync(cmd, args, {input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (result.error) {
    if (result.error.code === 'ENOENT') throw new Error(`'${cmd}' isn't installed or isn't on PATH`);
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${cmd} failed (exit ${result.status}):\n${(result.stderr || result.stdout || '').trim()}`);
  }
  return result.stdout;
}

/** True if `cmd` can be run. */
export function has(cmd) {
  const result = spawnSync(cmd, ['--help'], {encoding: 'utf8'});
  return !result.error;
}
