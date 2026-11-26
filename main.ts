// Sky Courier — the hand-in for make.fun's "Make the best flight game".
// Node 22, standard library only. The game itself is plain static files in
// game/ (an index.html plus ES modules, no library, no network request),
// the screenshots are real renders of that code, and this program's only
// job is to hand them in: copy game/ and screenshots/ beside this file to
// the output directory and write the dossier the judge reads, using the
// vendored make.fun library exactly as the kit ships it.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps: an entry over any of them is refused, so refuse
 * here first with a readable error instead of handing in a bad entry. */
const SCREENSHOT_MAX_BYTES = 262144;
const SCREENSHOT_MAX_COUNT = 4;

function fail(message: string): never {
  throw new Error(`sky-courier hand-in refused: ${message}`);
}

function checkScreenshots(): void {
  const dir = join(REPO_ROOT, 'screenshots');
  if (!existsSync(dir)) fail('screenshots/ is missing from the repository');
  const names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  if (names.length < 3 || names.length > SCREENSHOT_MAX_COUNT) {
    fail(`screenshots/ holds ${names.length} images, the gate wants 3 or 4`);
  }
  for (const name of names) {
    const size = statSync(join(dir, name)).size;
    if (size > SCREENSHOT_MAX_BYTES) fail(`${name} is ${size} bytes, over the 256 KiB cap`);
  }
}

function checkGame(): void {
  const index = join(REPO_ROOT, 'game', 'index.html');
  if (!existsSync(index)) fail('game/index.html is missing from the repository');
  if (statSync(index).size > 1048576) fail('game/index.html is over the 1 MiB cap');
}

checkGame();
checkScreenshots();

mkdirSync(OUT_DIR, { recursive: true });
cpSync(join(REPO_ROOT, 'game'), join(OUT_DIR, 'game'), { recursive: true });
cpSync(join(REPO_ROOT, 'screenshots'), join(OUT_DIR, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse.
const dossier = buildDossier(OUT_DIR, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);

// The grader runs this program twice and both runs must write the same
// bytes, so prove the dossier is deterministic before reporting success:
// build it once more from the copied files and refuse to finish if the
// second build differs by even one byte.
const dossierAgain = buildDossier(OUT_DIR, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (!Buffer.from(dossierAgain).equals(Buffer.from(dossier))) {
  fail('dossier.json is not deterministic across builds');
}
console.log(`handed in Sky Courier to ${OUT_DIR} (dossier ${dossier.length} bytes, verified)`);
