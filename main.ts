// HomeLedger — the hand-in program for a household budget site (Node 22, standard library only).
// The site lives in this directory's app/ folder: plain static files a browser opens at
// app/index.html (ES modules and CSS, no build step), its content held in its own files —
// nothing it runs, styles or shows loads over the network. This program copies app/ and
// screenshots/ from beside itself into the output directory and writes /output/dossier.json,
// the summary the judge reads (the screenshots, the first load's files and bytes, and the
// source), using the vendored make.fun library. Leave vendor/makefun-frontend.ts alone:
// the scorer requires dossier.json to be byte for byte what its own copy writes.
//
// The site itself: five pages for one household's money — a dashboard (cash flow, spending
// donut, upcoming bills), transactions (search, filter, add, delete), budgets (a limit per
// category, all editable), savings goals (contributions included) and reports (six-month
// trend, category table, computed insights). Edits persist in the browser's localStorage
// over the seeded demo history.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the rest refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files (app/ counts beside /output's own 1000-entry
// cap, its screenshots/ and dossier.json).
const DOSSIER_OPTS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function copyEntry() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

copyEntry();
writeFileSync(join(out, 'dossier.json'), buildDossier(out, DOSSIER_OPTS));
