import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseManifest } from './manifest.ts';

const DATASET_DIR = '../profiledge-thesis/dataset';
const RESULTS_DIR = '../profiledge-thesis/results';
const FIVE_FIELDS = ['requirements', 'responsibilities', 'nice_to_have', 'experience_years', 'language_requirements'];

const [comparisonName, firstRunFolder, secondRunFolder] = process.argv.slice(2);
if (!comparisonName || !firstRunFolder || !secondRunFolder) {
  throw new Error('Usage: compare-runs.ts <name> <first run folder> <second run folder>');
}

function readFiveFields(runFolder: string, postingId: string): Record<string, unknown> | null {
  const resultJson = readFileSync(join(RESULTS_DIR, runFolder, `${postingId}.json`), 'utf8');
  const result = JSON.parse(resultJson) as { normalized: Record<string, unknown> | null };
  return result.normalized;
}

const manifestCsv = readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8');
const evaluationIds: string[] = [];
for (const manifestRow of parseManifest(manifestCsv)) {
  if (manifestRow.set === 'evaluation') {
    evaluationIds.push(manifestRow.id);
  }
}

const csvLines = [['posting_id', ...FIVE_FIELDS].join(',')];
const sameCountPerField: Record<string, number> = {};
for (const fieldName of FIVE_FIELDS) {
  sameCountPerField[fieldName] = 0;
}
let postingsSameInAllFields = 0;

for (const postingId of evaluationIds) {
  const firstRun = readFiveFields(firstRunFolder, postingId);
  const secondRun = readFiveFields(secondRunFolder, postingId);
  const outcomes: string[] = [];
  for (const fieldName of FIVE_FIELDS) {
    let outcome = 'error';
    if (firstRun && secondRun) {
      if (JSON.stringify(firstRun[fieldName]) === JSON.stringify(secondRun[fieldName])) {
        outcome = 'same';
        sameCountPerField[fieldName] += 1;
      } else {
        outcome = 'different';
      }
    }
    outcomes.push(outcome);
  }
  if (outcomes.every((outcome) => outcome === 'same')) {
    postingsSameInAllFields += 1;
  }
  csvLines.push([postingId, ...outcomes].join(','));
}

writeFileSync(join(RESULTS_DIR, 'repeatability', `${comparisonName}.csv`), csvLines.join('\n') + '\n');
for (const fieldName of FIVE_FIELDS) {
  console.log(`${fieldName}: ${sameCountPerField[fieldName]} of ${evaluationIds.length} same`);
}
console.log(`All five fields same: ${postingsSameInAllFields} of ${evaluationIds.length}`);
