// Run once after collection (D-012). Reads the row-NNN.json files Omar moved into
// dataset/snapshots/, renames each to the next free pNNN.json in checklist-row order,
// appends its manifest row (sha256 of the file bytes; source, language and field from
// checklist.csv) and picks the evaluation set at random with a fixed seed.
// While checklist rows have no file, it only lists them and changes nothing.
// Env: THESIS_DATASET, the thesis repo's dataset folder (default ../profiledge-thesis/dataset).
// Run: node --experimental-strip-types quality-test/eval/reader-model/helpers/add-snapshots.ts
// Read a snapshot without changing it: jq -r .visible_text p019.json | less

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EVALUATION_COUNTS, formatManifest, hostMatchesSite, missingRows, newSnapshots, parseChecklist, parseManifest, pickEvaluationRows, SEED,
  type Capture,
} from '../manifest.ts';

const REPO_ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const DATASET = process.env['THESIS_DATASET'] ?? resolve(REPO_ROOT, '../profiledge-thesis/dataset');
const SNAPSHOTS = join(DATASET, 'snapshots');
const MANIFEST = join(DATASET, 'manifest.csv');

function readCapture(file: string): Capture {
  const bytes = readFileSync(join(SNAPSHOTS, file));
  const json = JSON.parse(bytes.toString('utf8')) as { url: string; captured_at: string; checklist_row: number };
  if (`row-${String(json.checklist_row).padStart(3, '0')}.json` !== file) {
    throw new Error(`${file}: checklist_row is ${json.checklist_row}`);
  }
  return {
    file,
    row: json.checklist_row,
    url: json.url,
    capturedAt: json.captured_at,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

const manifest = parseManifest(readFileSync(MANIFEST, 'utf8'));
const checklist = parseChecklist(readFileSync(join(DATASET, 'checklist.csv'), 'utf8'));
const captures = readdirSync(SNAPSHOTS).filter((file) => /^row-\d{3}\.json$/.test(file)).map(readCapture);

if (manifest.some((row) => row.set !== 'pilot')) throw new Error('manifest.csv already has new postings');
const unknown = captures.filter((capture) => !checklist.some((item) => item.row === capture.row));
if (unknown.length > 0) throw new Error(`Not in checklist.csv: ${unknown.map((capture) => capture.file).join(', ')}`);

const missing = missingRows(checklist, captures);
if (missing.length > 0) {
  console.log(`${captures.length} files found. Checklist rows with no file (${missing.length}): ${missing.join(', ')}`);
  console.log('Nothing changed.');
  process.exit(1);
}

for (const capture of captures) {
  const site = checklist.find((item) => item.row === capture.row)?.site ?? '';
  if (!hostMatchesSite(capture.url, site)) console.warn(`Warning: ${capture.file} is from ${capture.url}, not ${site}`);
}

const added = newSnapshots(manifest, captures, checklist, pickEvaluationRows(checklist, EVALUATION_COUNTS, SEED));
for (const { row } of added) {
  if (existsSync(join(SNAPSHOTS, `${row.id}.json`))) throw new Error(`${row.id}.json already exists`);
}
for (const { file, row } of added) renameSync(join(SNAPSHOTS, file), join(SNAPSHOTS, `${row.id}.json`));
writeFileSync(MANIFEST, formatManifest([...manifest, ...added.map(({ row }) => row)]));

const evaluation = added.filter(({ row }) => row.set === 'evaluation').length;
console.log(`Added ${added.length} snapshots: ${evaluation} evaluation, ${added.length - evaluation} training.`);
for (const { file, row } of added) console.log(`${file} -> ${row.id}.json  ${row.set}  ${row.source}`);
