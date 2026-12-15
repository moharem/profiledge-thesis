import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseManifest, SEED, seededRandom } from './manifest.ts';
import type { AnswerKey, ParserAnswer } from './read-answers.ts';
import { DATASET_DIR, FIELD_NAMES, LIST_NAMES, RESULTS_DIR } from './read-answers.ts';
import { readAnswerKey, readHaikuAnswer, readReaderAnswer } from './read-answers.ts';

type ParserName = 'haiku' | 'reader';

const NUMBER_OF_DRAWS = 10000;
const PARSER_NAMES: ParserName[] = ['haiku', 'reader'];

interface FieldScores {
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
}

interface Ad {
  readonly id: string;
  readonly language: string;
  readonly jobField: string;
  readonly key: AnswerKey;
  readonly answers: Record<ParserName, ParserAnswer>;
  readonly scores: Record<ParserName, Record<string, FieldScores>>;
}

interface AdGroup {
  readonly name: string;
  readonly ads: Ad[];
  readonly draws: Ad[][];
}

function scoreField(inKey: Set<string>, inAnswer: Set<string>): FieldScores {
  const truePositives = [...inAnswer].filter((entry) => inKey.has(entry)).length;
  const falsePositives = inAnswer.size - truePositives;
  const falseNegatives = inKey.size - truePositives;
  let precision = 0;
  let recall = 0;
  let f1 = 0;
  if (inKey.size === 0 && inAnswer.size === 0) {
    precision = 1;
    recall = 1;
    f1 = 1;
  } else if (truePositives > 0) {
    precision = truePositives / inAnswer.size;
    recall = truePositives / inKey.size;
    f1 = (2 * precision * recall) / (precision + recall);
  }
  return { truePositives, falsePositives, falseNegatives, precision, recall, f1 };
}

function scoreAllFields(key: AnswerKey, answer: ParserAnswer): Record<string, FieldScores> {
  const scores: Record<string, FieldScores> = {};
  for (const fieldName of FIELD_NAMES) {
    scores[fieldName] = scoreField(key.fields[fieldName], answer.fields[fieldName]);
  }
  return scores;
}

function countOutcomes(ads: Ad[], parserName: ParserName): number[] {
  let correct = 0;
  let wrongGroup = 0;
  let missing = 0;
  let extra = 0;
  let inventedItems = 0;
  let itemsThatAddAFact = 0;
  let inventedYears = 0;
  let inventedLanguages = 0;
  for (const ad of ads) {
    const answer = ad.answers[parserName];
    for (const sentenceNumber of ad.key.sentences.keys()) {
      const listInKey = LIST_NAMES.find((listName) => ad.key.fields[listName].has(sentenceNumber));
      const listsInAnswer = LIST_NAMES.filter((listName) => answer.fields[listName].has(sentenceNumber));
      if (listInKey && listsInAnswer.includes(listInKey)) {
        correct += 1;
      } else if (listInKey && listsInAnswer.length > 0) {
        wrongGroup += 1;
      } else if (listInKey) {
        missing += 1;
      } else if (listsInAnswer.length > 0) {
        extra += 1;
      }
    }
    inventedItems += answer.inventedItems;
    itemsThatAddAFact += answer.itemsThatAddAFact;
    inventedYears += ad.scores[parserName]['experience_years'].falsePositives;
    inventedLanguages += ad.scores[parserName]['language_requirements'].falsePositives;
  }
  return [correct, wrongGroup, missing, extra, inventedItems, itemsThatAddAFact, inventedYears, inventedLanguages];
}

function makeAdGroup(name: string, ads: Ad[], random: () => number): AdGroup {
  const draws: Ad[][] = [];
  for (let draw = 0; draw < NUMBER_OF_DRAWS; draw++) {
    const drawnAds: Ad[] = [];
    while (drawnAds.length < ads.length) {
      const position = Math.floor(random() * ads.length);
      drawnAds.push(ads[position]);
    }
    draws.push(drawnAds);
  }
  return { name, ads, draws };
}

function average(ads: Ad[], parserName: ParserName, fieldName: string, scoreName: 'precision' | 'recall' | 'f1'): number {
  let sum = 0;
  for (const ad of ads) {
    sum += ad.scores[parserName][fieldName][scoreName];
  }
  return sum / ads.length;
}

function interval95(resultsOfAllDraws: number[]): number[] {
  const sortedResults = [...resultsOfAllDraws].sort((first, second) => first - second);
  const cutOnEachSide = Math.floor(NUMBER_OF_DRAWS * 0.025);
  return [sortedResults[cutOnEachSide], sortedResults[NUMBER_OF_DRAWS - 1 - cutOnEachSide]];
}

function f1WithInterval(group: AdGroup, parserName: ParserName, fieldName: string): number[] {
  const f1 = average(group.ads, parserName, fieldName, 'f1');
  const f1OfAllDraws: number[] = [];
  for (const drawnAds of group.draws) {
    f1OfAllDraws.push(average(drawnAds, parserName, fieldName, 'f1'));
  }
  return [f1, ...interval95(f1OfAllDraws)];
}

function f1DifferenceWithInterval(
  firstGroup: AdGroup,
  firstParser: ParserName,
  secondGroup: AdGroup,
  secondParser: ParserName,
  fieldName: string,
): number[] {
  const firstF1 = average(firstGroup.ads, firstParser, fieldName, 'f1');
  const secondF1 = average(secondGroup.ads, secondParser, fieldName, 'f1');
  const differenceOfAllDraws: number[] = [];
  for (let draw = 0; draw < NUMBER_OF_DRAWS; draw++) {
    const firstF1OfDraw = average(firstGroup.draws[draw], firstParser, fieldName, 'f1');
    const secondF1OfDraw = average(secondGroup.draws[draw], secondParser, fieldName, 'f1');
    differenceOfAllDraws.push(firstF1OfDraw - secondF1OfDraw);
  }
  return [firstF1 - secondF1, ...interval95(differenceOfAllDraws)];
}

function csvLine(cells: (string | number)[]): string {
  return cells.join(',') + '\n';
}

function formatScores(scores: number[]): string[] {
  return scores.map((score) => score.toFixed(4));
}

const ads: Ad[] = [];
const manifestCsv = readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8');
for (const manifestRow of parseManifest(manifestCsv)) {
  if (manifestRow.set === 'evaluation') {
    const key = readAnswerKey(manifestRow.id);
    const haiku = readHaikuAnswer(manifestRow.id, key);
    const reader = readReaderAnswer(manifestRow.id, key);
    ads.push({
      id: manifestRow.id,
      language: manifestRow.language,
      jobField: manifestRow.field,
      key,
      answers: { haiku, reader },
      scores: { haiku: scoreAllFields(key, haiku), reader: scoreAllFields(key, reader) },
    });
  }
}

let perAdCsv = 'posting_id,parser,field,true_positives,false_positives,false_negatives,precision,recall,f1\n';
for (const ad of ads) {
  for (const parserName of PARSER_NAMES) {
    for (const fieldName of FIELD_NAMES) {
      const scores = ad.scores[parserName][fieldName];
      const counts = [scores.truePositives, scores.falsePositives, scores.falseNegatives];
      const formattedScores = formatScores([scores.precision, scores.recall, scores.f1]);
      perAdCsv += csvLine([ad.id, parserName, fieldName, ...counts, ...formattedScores]);
    }
  }
}

const random = seededRandom(SEED);
const all = makeAdGroup('all', ads, random);
const german = makeAdGroup('german', ads.filter((ad) => ad.language === 'de'), random);
const english = makeAdGroup('english', ads.filter((ad) => ad.language === 'en'), random);
const it = makeAdGroup('it', ads.filter((ad) => ad.jobField === 'it'), random);
const nonIt = makeAdGroup('non-it', ads.filter((ad) => ad.jobField !== 'it'), random);

let summaryCsv = 'ads,parser,correct,wrong_group,missing,extra,invented_items,items_that_add_a_fact,invented_years,invented_languages\n';
let perFieldCsv = 'ads,parser,field,precision,recall,f1,f1_interval_low,f1_interval_high\n';
for (const group of [all, german, english, it, nonIt]) {
  for (const parserName of PARSER_NAMES) {
    summaryCsv += csvLine([group.name, parserName, ...countOutcomes(group.ads, parserName)]);
  }
  for (const fieldName of FIELD_NAMES) {
    for (const parserName of PARSER_NAMES) {
      const precision = average(group.ads, parserName, fieldName, 'precision');
      const recall = average(group.ads, parserName, fieldName, 'recall');
      const scores = formatScores([precision, recall, ...f1WithInterval(group, parserName, fieldName)]);
      perFieldCsv += csvLine([group.name, parserName, fieldName, ...scores]);
    }
    const difference = formatScores(f1DifferenceWithInterval(group, 'reader', group, 'haiku', fieldName));
    perFieldCsv += csvLine([group.name, 'reader minus haiku', fieldName, '', '', ...difference]);
  }
}
for (const parserName of PARSER_NAMES) {
  for (const fieldName of FIELD_NAMES) {
    const difference = formatScores(f1DifferenceWithInterval(german, parserName, english, parserName, fieldName));
    perFieldCsv += csvLine(['german minus english', parserName, fieldName, '', '', ...difference]);
  }
}

writeFileSync(join(RESULTS_DIR, 'scores', 'summary.csv'), summaryCsv);
writeFileSync(join(RESULTS_DIR, 'scores', 'per-field.csv'), perFieldCsv);
writeFileSync(join(RESULTS_DIR, 'scores', 'per-ad.csv'), perAdCsv);
console.log(`${ads.length} ads scored`);
