// DUSKLINE entry builder: copies game/ and screenshots/ into the output
// directory and writes dossier.json via the vendored make.fun library.
// Run with: node main.ts   (MAKEFUN_OUTPUT_DIR overrides /output)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// The output directory is used exactly as given: on the scorer it is an
// absolute path outside this repository, so it must never be joined onto
// the repo path.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });

// Clear only our own two subdirectories; anything else in the output
// directory belongs to the harness.
for (const sub of ['game', 'screenshots']) {
  const target = join(outDir, sub);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('dossier.json written to ' + join(outDir, 'dossier.json') +
  ' (' + dossier.length + ' bytes)');
