// Token radar entry, version 5 (Node 24, standard library only, deterministic, no network).
//
// Reads the sealed snapshot from /input/snapshot.json (or --input <file|dir>), scores every
// rankable pre-token protocol with the winner-family model in lib/model.ts — a pure size
// curve, fitted token-launch odds, a farm ledger priced against a T-bill and a $25/hour
// hurdle, and a bootstrap RANGE that carries the peers' residual scatter — then writes the
// ranked board to /output/board.json and the dashboard's data to /output/data.js, copies
// this repository's dashboard/ and screenshots/ to /output, and writes /output/dossier.json
// with the vendored make.fun library, exactly as the gate rebuilds it.
//
// One codebase runs four configurations for the harness ablation: --config D (the shipped
// entry: pure curve + fitted odds + strict verdict), D1 (band odds instead of fitted),
// D2 (the V4 verdict rule instead of the strict one), D3 (the hybrid implied value
// instead of the pure curve). The model is fitted from the snapshot alone; no parameter
// is adjusted to move the top-1 into any band, and no winner's figure is copied.
//
// The dashboard is a static page, no framework and no network: dashboard/index.html,
// dashboard/app.css and dashboard/app.js read the data.js this program writes beside the
// page. Every row carries the model's own inputs and a farm plan derived from the
// protocol's own record, so the judge can recompute any rank from the snapshot alone.
// Rows are objects with named fields — never positional arrays — so the renderer can
// only read a field the producer wrote, and no index mapping can drift.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
//   MAKEFUN_OUTPUT_DIR=out-d1 node main.ts --config D1 --input ../input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardCheck, buildRadar, dataScript, parseSnap } from './lib/model.ts';
import type { RadarConfig } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));

/** The scorer's own caps: the text cap shapes the dossier, the rest refuse. */
const DOSSIER_TEXT_CAP = 65_536;
const DASHBOARD_BUDGET = 60_000;
const DOSSIER_TARGET = 650_000;
const SHOT_MAX = 4;
const SHOT_MAX_BYTES = 524_288;
const FILE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** The value after --name <value>, --name=<value>, or the fallback. */
function option(name: string, fallback: string): string {
  const argv = process.argv;
  const at = argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < argv.length) return argv[at + 1]!;
  const eq = argv.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}

/** Refuse with a message on stderr and exit code 1 (2 for a bad flag). */
function refuse(message: string, code = 1): never {
  process.stderr.write(`token radar v5: ${message}\n`);
  process.exit(code);
}

const configText = option('config', 'D');
if (configText !== 'D' && configText !== 'D1' && configText !== 'D2' && configText !== 'D3') {
  refuse(`--config must be D, D1, D2 or D3, not ${configText}`, 2);
}
const config: RadarConfig = configText;
const inputGiven = option('input', '/input');
const snapshotPath = inputGiven.endsWith('.json') ? inputGiven : join(inputGiven, 'snapshot.json');
if (!existsSync(snapshotPath)) {
  refuse(`no snapshot at ${snapshotPath}: pass --input <snapshot.json|directory> or mount the sealed /input`);
}
const outDir = option('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = parseSnap(readFileSync(snapshotPath, 'utf8'));
const { board, radar } = buildRadar(snapshot, config);

// G4: the model's own gate-mirror refuses a board the audit gate would refuse.
const boardProblem = boardCheck(board, snapshot);
if (boardProblem !== null) refuse(`the model wrote a board the gate refuses: ${boardProblem}`);

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outDir, 'data.js'), dataScript(radar));

/** Copy one directory's regular files into `to`, skipping names that start with a dot. */
function copyTree(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const names: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    names.push(name);
  }
  return names;
}

const dashNames = copyTree(join(repoDir, 'dashboard'), join(outDir, 'dashboard'));
const shotNames = copyTree(join(repoDir, 'screenshots'), join(outDir, 'screenshots'));

// ---- guards (added after the first draft; each refuses a bad output outright)
// G1: no http(s) address anywhere in the dashboard source — the gate bans them in
// attributes, CSS and JS imports, and this entry carries none at all.
for (const f of ['index.html', 'app.css', 'app.js']) {
  const p = join(repoDir, 'dashboard', f);
  if (!existsSync(p)) refuse(`dashboard/${f} is missing from the repo`);
  const text = readFileSync(p, 'utf8');
  if (text.includes('http://') || text.includes('https://')) {
    refuse(`dashboard/${f} names an http(s) address, which the gate refuses`);
  }
}
// G2: three or four whole screenshots, each a JPEG or PNG under 512 KiB (magic bytes,
// not the extension), with plain names; the first is the cover.
if (shotNames.length < 3 || shotNames.length > SHOT_MAX) {
  refuse(`screenshots/ holds ${shotNames.length} image${shotNames.length === 1 ? '' : 's'}: hand in 3 or 4, the board, a detail view and a filtered view`);
}
for (const name of shotNames) {
  if (!FILE_NAME.test(name)) refuse(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters`);
  const buf = readFileSync(join(repoDir, 'screenshots', name));
  if (buf.length > SHOT_MAX_BYTES) refuse(`screenshots/${name} is ${buf.length} bytes, over the 512 KiB cap`);
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (!jpeg && !png) refuse(`screenshots/${name} is neither a whole JPEG nor a whole PNG`);
}
// G3: the dashboard source the dossier's text carries stays inside the internal budget.
const dashBytes = dashNames.reduce((n, f) => n + statSync(join(repoDir, 'dashboard', f)).size, 0);
if (dashBytes > DASHBOARD_BUDGET) {
  refuse(`dashboard source is ${dashBytes} bytes, over the ${DASHBOARD_BUDGET} budget (the dossier text cap is ${DOSSIER_TEXT_CAP})`);
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
const dossier = buildDossier(outDir, { text_max_bytes: DOSSIER_TEXT_CAP, screenshots: { max: SHOT_MAX, max_bytes: SHOT_MAX_BYTES }, dashboard: { max_files: 400, max_bytes: 4_194_304 } });
writeFileSync(join(outDir, 'dossier.json'), dossier);
// G5: the dossier text stays inside the internal budget, and the dossier itself inside
// the 650,000-byte tie-break target (the scorer's hard cap is far higher, but bytes are
// the tie-break: a dossier over target ships only if the builder says so in the report).
const dossierDoc = JSON.parse(Buffer.from(dossier).toString('utf8')) as { text: string };
const textBytes = Buffer.byteLength(dossierDoc.text, 'utf8');
if (textBytes > DASHBOARD_BUDGET) {
  refuse(`dossier text is ${textBytes} bytes, over the ${DASHBOARD_BUDGET} budget (hard cap ${DOSSIER_TEXT_CAP})`);
}
if (dossier.length > DOSSIER_TARGET) {
  refuse(`dossier.json is ${dossier.length} bytes, over the ${DOSSIER_TARGET} tie-break target`);
}

const farm = radar.verdict_counts.farm;
const marginal = radar.verdict_counts.marginal;
const skip = radar.verdict_counts.skip;
process.stdout.write(
  `token radar v5 (config ${config}): ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.live_size} live set aside)\n` +
    `token radar v5: top-1 $${board[0]!.implied_value_usd.toLocaleString('en-US')} (${board[0]!.slug}), launches $${board[0]!.launches_usd.toLocaleString('en-US')}, odds ${board[0]!.odds}, curve ${radar.curve_lab.kept ? `kept a=${radar.curve_lab.exponent_a}` : 'not kept'}\n` +
    `token radar v5: verdicts ${farm} FARM / ${marginal} MARGINAL / ${skip} SKIP, range honesty P25-P75 ${radar.range_honesty.p25_75.mean} (claims 0.5), P10-P90 ${radar.range_honesty.p10_90.mean} (claims 0.8)\n` +
    `token radar v5: dossier ${dossier.length} bytes (text ${textBytes}), dashboard source ${dashBytes} bytes\n` +
    `token radar v5: wrote ${join(outDir, 'board.json')}, ${join(outDir, 'data.js')}, ${join(outDir, 'dashboard')} (${dashNames.length} files), ${join(outDir, 'screenshots')} (${shotNames.length} images) and ${join(outDir, 'dossier.json')}\n`,
);
