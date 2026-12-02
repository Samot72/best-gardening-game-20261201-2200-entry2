// Bramblewick Garden — hand-in program for make.fun.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with the kit's buildDossier,
// exactly as the grader expects. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: the dossier text cap shapes the
// bytes; the rest refuse anything the scorer itself would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageIntoOutput(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  const shotsDir = join(outDir, 'screenshots');
  mkdirSync(shotsDir, { recursive: true });
  if (existsSync(join(repoDir, 'screenshots'))) {
    cpSync(join(repoDir, 'screenshots'), shotsDir, { recursive: true });
  }
}

function main(): void {
  stageIntoOutput();
  try {
    const dossier = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier refuses this entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
