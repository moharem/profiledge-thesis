import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { splitIntoSentences } from '../../../../supabase/functions/_shared/ad-sentences.ts';
import { parseManifest } from '../manifest.ts';

const DATASET_DIR = '../profiledge-thesis/dataset';

const abbreviations = JSON.parse(readFileSync(join(DATASET_DIR, 'abbreviations.json'), 'utf8')) as string[];
const manifestRows = parseManifest(readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8'));
const trainingManifestRows = manifestRows.filter((manifestRow) => manifestRow.set === 'training');
const evaluationManifestRows = manifestRows.filter((manifestRow) => manifestRow.set === 'evaluation');

let sentenceCount = 0;
for (const manifestRow of [...trainingManifestRows, ...evaluationManifestRows]) {
  const snapshotJson = readFileSync(join(DATASET_DIR, 'snapshots', `${manifestRow.id}.json`), 'utf8');
  const snapshot = JSON.parse(snapshotJson) as { text: string };
  const sentences = splitIntoSentences(snapshot.text, abbreviations);

  let sheet = 'sentence_no,sentence,label,mixed\n';
  for (const [index, sentence] of sentences.entries()) {
    sheet += `${index + 1},"${sentence.replaceAll('"', '""')}",,\n`;
  }
  writeFileSync(join(DATASET_DIR, 'labels', manifestRow.set, `${manifestRow.id}.csv`), sheet, { flag: 'wx' });
  sentenceCount += sentences.length;
}

console.log(`${trainingManifestRows.length} training sheets, ${evaluationManifestRows.length} evaluation sheets, ${sentenceCount} sentences`);
