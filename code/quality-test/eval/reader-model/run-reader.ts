import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { AutoModelForSequenceClassification, AutoTokenizer, Tensor } from '@huggingface/transformers';
import { splitIntoSentences } from '../../../supabase/functions/_shared/ad-sentences.ts';
import { parseManifest } from './manifest.ts';

const DATASET_DIR = '../profiledge-thesis/dataset';
const RESULTS_DIR = join('../profiledge-thesis/results', process.argv[2] ?? '');
const MODEL_ID = 'moharem96/profiledge-reader';
const MODEL_REVISION = 'e9cff0766de272f8238f7a70789e117c89433d7b';
const CONTEXT_CHARACTERS = 1000;
const MAX_TOKENS = 512;
const MAX_YEARS = 50;
const LABELS = ['other', 'task', 'requirement', 'nice-to-have', 'required-language'];

function writeResultFile(fileName: string, content: unknown): void {
  writeFileSync(join(RESULTS_DIR, fileName), JSON.stringify(content, null, 2) + '\n');
}

function languageNamesInEveryLocale(): Map<string, string> {
  const englishNames = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' });
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const languageCodes: string[] = [];
  for (const firstLetter of letters) {
    for (const secondLetter of letters) {
      const code = firstLetter + secondLetter;
      const englishName = englishNames.of(code);
      if (englishName && englishName !== code) {
        languageCodes.push(code);
      }
    }
  }
  const languageNames = new Map<string, string>();
  for (const locale of Intl.DisplayNames.supportedLocalesOf(languageCodes)) {
    const localNames = new Intl.DisplayNames([locale], { type: 'language', fallback: 'none' });
    for (const code of languageCodes) {
      const localName = localNames.of(code);
      if (localName) {
        languageNames.set(localName.toLocaleLowerCase(), englishNames.of(code)!);
      }
    }
  }
  return languageNames;
}

function findYears(sentence: string): number[] {
  const years: number[] = [];
  for (const match of sentence.matchAll(/(?<![\p{L}\p{N}])\d+(?![\p{L}\p{N}])/gu)) {
    const number = Number(match[0]);
    if (number >= 1 && number <= MAX_YEARS) {
      years.push(number);
    }
  }
  return years;
}

function findLanguages(sentence: string, languageNames: Map<string, string>): string[] {
  const languages: string[] = [];
  for (const word of sentence.toLocaleLowerCase().split(/[^\p{L}]+/u)) {
    for (const [localName, englishName] of languageNames) {
      if (word.startsWith(localName)) {
        languages.push(englishName);
      }
    }
  }
  return languages;
}

if (!process.argv[2]) {
  throw new Error('Name the results folder, for example: reader-model');
}
if (existsSync(join(RESULTS_DIR, 'run.json'))) {
  throw new Error(`${RESULTS_DIR} already holds a finished run`);
}

const abbreviations = JSON.parse(readFileSync(join(DATASET_DIR, 'abbreviations.json'), 'utf8')) as string[];
const manifestCsv = readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8');
const evaluationManifestRows = parseManifest(manifestCsv).filter((manifestRow) => manifestRow.set === 'evaluation');
if (evaluationManifestRows.length !== 50) {
  throw new Error(`manifest.csv has ${evaluationManifestRows.length} evaluation postings, not 50`);
}

const runStartedAt = new Date();
const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID, { revision: MODEL_REVISION });
const model = await AutoModelForSequenceClassification.from_pretrained(MODEL_ID, { revision: MODEL_REVISION, dtype: 'q8' });
const languageNames = languageNamesInEveryLocale();

for (const manifestRow of evaluationManifestRows) {
  const snapshotJson = readFileSync(join(DATASET_DIR, 'snapshots', `${manifestRow.id}.json`), 'utf8');
  const snapshot = JSON.parse(snapshotJson) as { text: string };
  const startTime = performance.now();

  const labelledSentences: { sentence: string; label: string }[] = [];
  const sentencesAbove: string[] = [];
  for (const sentence of splitIntoSentences(snapshot.text, abbreviations)) {
    const textAbove = sentencesAbove.join('\n').slice(-CONTEXT_CHARACTERS);
    const encoded = tokenizer(textAbove, { text_pair: sentence, return_tensor: false });
    const tokensOverLimit = encoded.input_ids.length - MAX_TOKENS;
    if (tokensOverLimit > 0) {
      encoded.input_ids.splice(1, tokensOverLimit);
      encoded.attention_mask.splice(1, tokensOverLimit);
    }
    const tokenCount = encoded.input_ids.length;
    const { logits } = await model({
      input_ids: new Tensor('int64', BigInt64Array.from(encoded.input_ids, BigInt), [1, tokenCount]),
      attention_mask: new Tensor('int64', BigInt64Array.from(encoded.attention_mask, BigInt), [1, tokenCount]),
    });
    const scores = Array.from(logits.data as Float32Array);
    const label = LABELS[scores.indexOf(Math.max(...scores))];
    labelledSentences.push({ sentence, label });
    sentencesAbove.push(sentence);
  }

  const requirements: string[] = [];
  const responsibilities: string[] = [];
  const niceToHave: string[] = [];
  const years: number[] = [];
  const languages: string[] = [];
  for (const { sentence, label } of labelledSentences) {
    if (label === 'requirement' || label === 'required-language') {
      requirements.push(sentence);
      for (const number of findYears(sentence)) {
        if (!years.includes(number)) {
          years.push(number);
        }
      }
    }
    if (label === 'required-language') {
      for (const language of findLanguages(sentence, languageNames)) {
        if (!languages.includes(language)) {
          languages.push(language);
        }
      }
    }
    if (label === 'task') {
      responsibilities.push(sentence);
    }
    if (label === 'nice-to-have') {
      niceToHave.push(sentence);
    }
  }
  const durationMs = Math.round(performance.now() - startTime);

  writeResultFile(`${manifestRow.id}.json`, {
    id: manifestRow.id,
    ms: durationMs,
    normalized: {
      requirements,
      responsibilities,
      nice_to_have: niceToHave,
      experience_years: years.map((number) => ({ years: number, area: '' })),
      language_requirements: languages.map((language) => ({ language, level: '' })),
    },
    sentences: labelledSentences,
  });
  console.log(`${manifestRow.id}: ${labelledSentences.length} sentences, ${durationMs} ms`);
}

const runFinishedAt = new Date();
writeResultFile('run.json', {
  app_commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  model: MODEL_ID,
  revision: MODEL_REVISION,
  machine: cpus()[0].model,
  duration_seconds: Math.round((runFinishedAt.getTime() - runStartedAt.getTime()) / 1000),
});
console.log('Done.');
