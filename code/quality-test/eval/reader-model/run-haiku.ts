import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { callClaude } from '../../../supabase/functions/_shared/claude.ts';
import { normalizeParsedJd, type ParsedJobDescription } from '../../../supabase/functions/_shared/jd-normalize.ts';
import { JD_SYSTEM_PROMPT } from '../../../supabase/functions/_shared/jd-prompt.ts';
import { cleanJobTitle } from '../../../supabase/functions/_shared/job-title.ts';
import { parseManifest } from './manifest.ts';

const DATASET_DIR = '../profiledge-thesis/dataset';
const RESULTS_DIR = join('../profiledge-thesis/results', process.argv[2] ?? '');
const MODEL_ID = 'claude-haiku-4-5-20251001';

function writeResultFile(fileName: string, content: unknown): void {
  writeFileSync(join(RESULTS_DIR, fileName), JSON.stringify(content, null, 2) + '\n');
}

if (!process.argv[2]) {
  throw new Error('Name the results folder, for example: haiku-run2');
}
if (existsSync(join(RESULTS_DIR, 'run.json'))) {
  throw new Error(`${RESULTS_DIR} already holds a finished run`);
}

const manifestCsv = readFileSync(join(DATASET_DIR, 'manifest.csv'), 'utf8');
const evaluationManifestRows = parseManifest(manifestCsv).filter((manifestRow) => manifestRow.set === 'evaluation');
if (evaluationManifestRows.length !== 50) {
  throw new Error(`manifest.csv has ${evaluationManifestRows.length} evaluation postings, not 50`);
}

const evaluationPostings = evaluationManifestRows.map((manifestRow) => {
  const snapshotJson = readFileSync(join(DATASET_DIR, 'snapshots', `${manifestRow.id}.json`), 'utf8');
  const snapshot = JSON.parse(snapshotJson) as { text: string };
  return { postingId: manifestRow.id, adText: snapshot.text.trim() };
});

const globalScope = globalThis as { Deno?: unknown };
globalScope.Deno ??= { env: { get: (envKey: string) => process.env[envKey] } };

let lastRawResponse: unknown = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async (requestUrl, requestOptions) => {
  const apiResponse = await realFetch(requestUrl, requestOptions);
  if (apiResponse.ok) {
    lastRawResponse = await apiResponse.clone().json();
  }
  return apiResponse;
};

const runStartedAt = new Date();
for (const { postingId, adText } of evaluationPostings) {
  lastRawResponse = null;
  const startTime = performance.now();
  let normalizedJobAd: ParsedJobDescription | null = null;
  let errorMessage = '';
  try {
    const answerText = await callClaude([
      { role: 'system', content: JD_SYSTEM_PROMPT },
      { role: 'user', content: adText },
    ]);
    const normalizedAnswer = normalizeParsedJd(JSON.parse(answerText));
    normalizedJobAd = { ...normalizedAnswer, title: cleanJobTitle(normalizedAnswer.title) };
  } catch (caughtError) {
    if (lastRawResponse === null) {
      throw caughtError;
    }
    if (caughtError instanceof SyntaxError) {
      errorMessage = 'The answer is not valid JSON';
    } else {
      errorMessage = String((caughtError as Error).message);
    }
  }
  const durationMs = Math.round(performance.now() - startTime);
  writeResultFile(`${postingId}.json`, {
    id: postingId,
    ms: durationMs,
    error: errorMessage,
    normalized: normalizedJobAd,
    raw_response: lastRawResponse,
  });

  if (errorMessage) {
    console.log(`${postingId}: ${errorMessage}`);
  } else {
    console.log(postingId);
  }
}

const runFinishedAt = new Date();
writeResultFile('run.json', {
  app_commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  model: MODEL_ID,
  started_at: runStartedAt.toISOString(),
  finished_at: runFinishedAt.toISOString(),
  duration_seconds: Math.round((runFinishedAt.getTime() - runStartedAt.getTime()) / 1000),
});
console.log('Done.');
