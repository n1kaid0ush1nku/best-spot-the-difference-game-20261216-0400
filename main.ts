// Twin Postcards — entry hand-in program (Node 22+, standard library only).
//
// The game lives in game/ as plain static files: open game/index.html in a
// desktop browser and it plays offline, no build step, no network. This
// program is only the courier. It copies game/ and screenshots/ from beside
// itself into the output directory (/output in the grader, or
// MAKEFUN_OUTPUT_DIR when run locally) and writes dossier.json there with
// the vendored make.fun library, which is the summary the judge reads.
//
//   node serve.ts                                  # play it locally
//   MAKEFUN_OUTPUT_DIR=out node main.ts            # rehearse the hand-in
//
// Before copying, it sanity-checks the parcel the way a post clerk would:
// the game page exists, and screenshots/ holds three or four JPEG/PNG
// pictures of a sane size. Anything off is reported in plain words and the
// program exits 1, because a refused parcel helps nobody.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer applies, mirrored here so a local run refuses exactly
// what the grader would refuse: dossier text budget, at most four
// screenshots of 256 KiB, and the game tree's file/byte/path limits.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

/** Complaints about the parcel, in words; empty when it is fit to send. */
function inspectParcel(): string[] {
  const complaints: string[] = [];
  const page = join(root, 'game', 'index.html');
  if (!existsSync(page)) complaints.push('game/index.html is missing — there is no game to hand in');
  else if (statSync(page).size > 1_048_576) complaints.push('game/index.html is over 1 MiB');

  const shotsDir = join(root, 'screenshots');
  if (!existsSync(shotsDir)) {
    complaints.push('screenshots/ is missing — the judge needs pictures of the game');
    return complaints;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    complaints.push(`screenshots/ holds ${shots.length} files; it must hold 3 or 4`);
  }
  for (const name of shots) {
    if (!/\.(jpe?g|png)$/i.test(name)) complaints.push(`screenshots/${name} is not a JPEG or PNG`);
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > 262_144) complaints.push(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
  }
  return complaints;
}

const complaints = inspectParcel();
if (complaints.length > 0) {
  for (const line of complaints) console.error(`main.ts: ${line}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: game, screenshots and dossier.json (${dossier.length} bytes) written to ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier builder refused this entry: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
