// Aurora Post hand-in program.
//
// The playable game lives in game/ as plain static files (index.html plus
// ES modules, canvas art and WebAudio synth, no network and no library).
// This program stages that folder and the four screenshots into the output
// directory the grader gives us, then asks the vendored make.fun library to
// summarise the staged tree into dossier.json, which is what the judge
// reads. Staging is a plain recursive copy in sorted name order, so two
// runs over the same repository produce byte-identical output.
//
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:  node serve.ts   (then open the printed address)

import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier text budget for this bounty: 160 KiB of source text. Only
// this cap shapes the dossier bytes, so it is the one number we pass on;
// the remaining caps merely refuse, and the gate applies its own.
const DOSSIER_TEXT_BUDGET = 163_840;

function stageTree(sourceDir: string, targetDir: string): number {
  mkdirSync(targetDir, { recursive: true });
  chmodSync(targetDir, 0o755);
  let copied = 0;
  for (const name of readdirSync(sourceDir).sort()) {
    const from = join(sourceDir, name);
    const to = join(targetDir, name);
    if (statSync(from).isDirectory()) {
      copied += stageTree(from, to);
    } else {
      copyFileSync(from, to);
      chmodSync(to, 0o644);
      copied += 1;
    }
  }
  return copied;
}

for (const part of ['game', 'screenshots']) {
  const source = join(repoRoot, part);
  if (!existsSync(source)) {
    throw new Error(`Aurora Post: repository is missing its ${part}/ folder`);
  }
  const files = stageTree(source, join(outputRoot, part));
  console.log(`staged ${part}/ (${files} files)`);
}

const dossier = buildDossier(outputRoot, { text_max_bytes: DOSSIER_TEXT_BUDGET });
writeFileSync(join(outputRoot, 'dossier.json'), dossier);
chmodSync(join(outputRoot, 'dossier.json'), 0o644);
console.log(`wrote dossier.json (${dossier.length} bytes)`);
