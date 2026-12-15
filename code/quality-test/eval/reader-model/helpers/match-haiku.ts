import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { splitCsvLine } from '../csv.ts';
import { parseManifest } from '../manifest.ts';

const DATASET_DIR = '../profiledge-thesis/dataset';
const RESULTS_DIR = '../profiledge-thesis/results';
const ITEM_LISTS = ['requirements', 'responsibilities', 'nice_to_have'];

function comparableText(text: string): string {
  return text.replace(/\s+/gu, ' ').trim().replace(/[\p{P}\s]+$/u, '');
}

function quoteCsv(text: string): string {
  return `"${text.replaceAll('"', '""')}"`;
}

const manifestCsv = readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8');
const evaluationIds: string[] = [];
for (const manifestRow of parseManifest(manifestCsv)) {
  if (manifestRow.set === 'evaluation') {
    evaluationIds.push(manifestRow.id);
  }
}

let itemCount = 0;
let filledCount = 0;
for (const postingId of evaluationIds) {
  const labelSheet = readFileSync(join(DATASET_DIR, 'labels', 'evaluation', `${postingId}.csv`), 'utf8');
  const sentenceNumbersByText = new Map<string, string[]>();
  for (const line of labelSheet.trim().split('\n').slice(1)) {
    const [sentenceNo, sentence] = splitCsvLine(line);
    const text = comparableText(sentence);
    sentenceNumbersByText.set(text, [...(sentenceNumbersByText.get(text) ?? []), sentenceNo]);
  }

  const haikuResultJson = readFileSync(join(RESULTS_DIR, 'haiku-run1', `${postingId}.json`), 'utf8');
  const haikuResult = JSON.parse(haikuResultJson) as { normalized: Record<string, string[]> };

  let sheet = 'item_no,list,item,sentence_nos,adds_fact\n';
  let itemNo = 0;
  for (const listName of ITEM_LISTS) {
    for (const item of haikuResult.normalized[listName]) {
      itemNo++;
      const sentenceNumbers = sentenceNumbersByText.get(comparableText(item)) ?? [];
      if (sentenceNumbers.length > 0) {
        filledCount++;
      }
      sheet += `${itemNo},${listName},${quoteCsv(item)},${sentenceNumbers.join(' ')},\n`;
    }
  }
  writeFileSync(join(DATASET_DIR, 'haiku-match', `${postingId}.csv`), sheet, { flag: 'wx' });
  itemCount += itemNo;
}

console.log(`${evaluationIds.length} match sheets, ${itemCount} items, ${filledCount} filled, ${itemCount - filledCount} left for Omar`);
