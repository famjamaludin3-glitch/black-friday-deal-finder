// DealHound's hand-in program (Node 22, standard library only): the
// site is this directory's app/ folder — plain static files a browser
// opens at app/index.html, its 22 deals held in its own data.js, nothing
// it runs, styles or shows loaded over the network, and each deal linking
// out to its store. This program copies app/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the
// judge reads (the screenshots, the first load's files and bytes, and the
// source), with the vendored make.fun library. Leave
// vendor/makefun-frontend.ts as it is: the scorer requires dossier.json
// to be byte for byte what its own copy writes.
//
// Serve the site locally with a static server rooted at app/, then open
// http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";
import {
  APP_PATH_MAX_BYTES,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes
// shapes the bytes; the others refuse an entry the scorer would refuse
// (more than 4 screenshots or one over 256 KiB; more than 993 files and
// directories in app/ or 16 MiB of app files: app/ counts beside
// /output's own 1000-entry cap, its screenshots/ and dossier.json).
// Caps from the kit's own gate (reference/gate.json): 4 screenshots at
// most, 256 KiB each; app/ at most 993 files and directories and 16 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. The grader keeps a run's output
  // from you, so a local run (above) is where you read this before you
  // submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

function refusalReport(outDir: string, caps: DossierCaps, err: DossierError): string {
  const lines = ["dossier refused:"];
  for (const r of err.refusals ?? []) {
    lines.push(`- ${r.path}: ${r.message}`);
  }
  if (lines.length === 1) lines.push(`- ${err.message}`);
  lines.push(`caps: index.html at most ${INDEX_HTML_MAX_BYTES} bytes, dossier at most ${DOSSIER_MAX_BYTES} bytes`);
  void outDir;
  void caps;
  return lines.join("\n");
}
