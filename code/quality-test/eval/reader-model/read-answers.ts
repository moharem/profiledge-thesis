import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ParsedJobDescription } from '../../../supabase/functions/_shared/jd-normalize.ts';
import { splitCsvLine } from './csv.ts';

export const DATASET_DIR = '../profiledge-thesis/dataset';
export const RESULTS_DIR = '../profiledge-thesis/results';
export const LIST_NAMES = ['requirements', 'responsibilities', 'nice_to_have'];
export const FIELD_NAMES = [...LIST_NAMES, 'experience_years', 'language_requirements'];
const LIST_FOR_LABEL: Record<string, string> = {
  'requirement': 'requirements',
  'required-language': 'requirements',
  'task': 'responsibilities',
  'nice-to-have': 'nice_to_have',
};

type SetPerField = Record<string, Set<string>>;

export interface AnswerKey {
  readonly sentences: Map<string, string>;
  readonly fields: SetPerField;
}

export interface ParserAnswer {
  readonly fields: SetPerField;
  readonly inventedItems: number;
  readonly itemsThatAddAFact: number;
}

function readCsvRows(filePath: string): string[][] {
  const lines = readFileSync(filePath, 'utf8').trim().split('\n');
  return lines.slice(1).map((line) => splitCsvLine(line));
}

function emptySetPerField(): SetPerField {
  const fields: SetPerField = {};
  for (const fieldName of FIELD_NAMES) {
    fields[fieldName] = new Set();
  }
  return fields;
}

export function readAnswerKey(postingId: string): AnswerKey {
  const labelsFolder = join(DATASET_DIR, 'labels', 'evaluation');
  const sentences = new Map<string, string>();
  const fields = emptySetPerField();
  for (const [sentenceNumber, sentence, label] of readCsvRows(join(labelsFolder, `${postingId}.csv`))) {
    sentences.set(sentenceNumber, sentence);
    if (label !== '') {
      fields[LIST_FOR_LABEL[label]].add(sentenceNumber);
    }
  }
  for (const [factsPostingId, years, languages] of readCsvRows(join(labelsFolder, 'facts.csv'))) {
    if (factsPostingId === postingId && years !== '') {
      fields['experience_years'] = new Set(years.split(';'));
    }
    if (factsPostingId === postingId && languages !== '') {
      fields['language_requirements'] = new Set(languages.split(';'));
    }
  }
  return { sentences, fields };
}

function addYearsAndLanguages(fields: SetPerField, parsedAd: ParsedJobDescription): void {
  for (const requirement of parsedAd.experience_years) {
    fields['experience_years'].add(String(requirement.years));
  }
  for (const requirement of parsedAd.language_requirements) {
    if ('any_of' in requirement) {
      for (const choice of requirement.any_of) {
        fields['language_requirements'].add(choice.language);
      }
    } else {
      fields['language_requirements'].add(requirement.language);
    }
  }
}

export function readHaikuAnswer(postingId: string, key: AnswerKey): ParserAnswer {
  const fields = emptySetPerField();
  let inventedItems = 0;
  let itemsThatAddAFact = 0;
  const matchSheetRows = readCsvRows(join(DATASET_DIR, 'haiku-match', `${postingId}.csv`));
  for (const [itemNumber, listName, item, sentenceNumbers, addsFact] of matchSheetRows) {
    if (addsFact !== '' && addsFact !== 'x') {
      throw new Error(`${postingId}, item "${item}": adds_fact must be x or empty, not "${addsFact}"`);
    }
    if (sentenceNumbers === '') {
      inventedItems += 1;
      fields[listName].add(`invented item ${itemNumber}`);
      continue;
    }
    for (const sentenceNumber of sentenceNumbers.split(' ')) {
      if (!key.sentences.has(sentenceNumber)) {
        throw new Error(`${postingId}, item "${item}": the key has no sentence "${sentenceNumber}"`);
      }
      fields[listName].add(sentenceNumber);
    }
    if (addsFact === 'x') {
      itemsThatAddAFact += 1;
    }
  }
  const resultJson = readFileSync(join(RESULTS_DIR, 'haiku-run1', `${postingId}.json`), 'utf8');
  const result = JSON.parse(resultJson) as { normalized: ParsedJobDescription };
  addYearsAndLanguages(fields, result.normalized);
  return { fields, inventedItems, itemsThatAddAFact };
}

export function readReaderAnswer(postingId: string, key: AnswerKey): ParserAnswer {
  const resultJson = readFileSync(join(RESULTS_DIR, 'reader-run1', `${postingId}.json`), 'utf8');
  const result = JSON.parse(resultJson) as {
    normalized: ParsedJobDescription;
    sentences: { sentence: string; label: string }[];
  };
  if (result.sentences.length !== key.sentences.size) {
    throw new Error(`${postingId}: the reader model and the answer key do not have the same number of sentences`);
  }
  const fields = emptySetPerField();
  let sentenceNumber = 0;
  for (const { sentence, label } of result.sentences) {
    sentenceNumber += 1;
    if (sentence !== key.sentences.get(String(sentenceNumber))) {
      throw new Error(`${postingId}: sentence ${sentenceNumber} of the reader model is not the one in the answer key`);
    }
    if (label !== 'other') {
      fields[LIST_FOR_LABEL[label]].add(String(sentenceNumber));
    }
  }
  addYearsAndLanguages(fields, result.normalized);
  return { fields, inventedItems: 0, itemsThatAddAFact: 0 };
}
