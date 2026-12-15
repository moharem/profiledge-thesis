import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { learnAbbreviations } from '../../../../supabase/functions/_shared/ad-sentences.ts';
import { parseManifest } from '../manifest.ts';

const DATASET_DIR = '../profiledge-thesis/dataset';

const manifestCsv = readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8');
const trainingManifestRows = parseManifest(manifestCsv).filter((manifestRow) => manifestRow.set === 'training');

const trainingAdTexts = trainingManifestRows.map((manifestRow) => {
  const snapshotJson = readFileSync(join(DATASET_DIR, 'snapshots', `${manifestRow.id}.json`), 'utf8');
  const snapshot = JSON.parse(snapshotJson) as { text: string };
  return snapshot.text;
});

const abbreviations = learnAbbreviations(trainingAdTexts);
writeFileSync(join(DATASET_DIR, 'abbreviations.json'), JSON.stringify(abbreviations, null, 2) + '\n');
console.log(`${abbreviations.length} abbreviations from ${trainingManifestRows.length} training postings: ${abbreviations.join(', ')}`);
