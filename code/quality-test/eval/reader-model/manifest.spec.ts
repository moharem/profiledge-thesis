import { describe, expect, it } from 'vitest';
import {
  EVALUATION_COUNTS, formatManifest, hostMatchesSite, missingRows, newSnapshots, nextNumber, parseManifest,
  pickEvaluationRows, SEED, type Capture, type ChecklistRow,
} from './manifest.ts';

const PILOT_MANIFEST = [
  'id,posting_id,set,source,page_variant,url,captured_at,sha256',
  'p004,j004,pilot,indeed,list-panel,https://de.indeed.com/jobs?q=Softwareentwickler&l=Berlin&from=searchOnDesktopSerp&vjk=5b0912bc92de6f9f,2026-09-22,669ea7005e378871bce80ca777c0d4ac450a88c11c9524949bcdf107ad3d9ae3',
  'p018,j018,pilot,greenhouse,detail,https://job-boards.greenhouse.io/xapo61/jobs/7802655003,2026-09-22,cc91592a514f07687cb7429a1bfe2d7d4e70f1e7689a7422d7f9177a36bbb136',
].join('\n');

// Total checklist rows per site and language (WORKFLOW.md table, evaluation + training).
const CHECKLIST_TOTALS: Record<string, number> = {
  'linkedin/de': 9, 'linkedin/en': 11, 'indeed/de': 11, 'indeed/en': 7, 'stepstone/de': 11, 'stepstone/en': 4,
  'xing/de': 9, 'xing/en': 2, 'personio/de': 7, 'greenhouse/en': 9, 'lever/en': 7, 'ashby/en': 7, 'synmatch/en': 2,
  'company-site/de': 8, 'company-site/en': 6,
};

function fullChecklist(): ChecklistRow[] {
  return Object.entries(CHECKLIST_TOTALS)
    .flatMap(([key, total]) => Array.from({ length: total }, () => key.split('/') as [string, string]))
    .map(([site, language], i) => ({ row: i + 1, site, language, field: i % 2 === 0 ? 'it' : 'nursing' }));
}

describe('hostMatchesSite', () => {
  it('accepts pilot URLs on their own site', () => {
    expect(hostMatchesSite('https://www.linkedin.com/jobs/view/4468525004', 'linkedin')).toBe(true);
    expect(hostMatchesSite('https://jobs.ashbyhq.com/bio/a40c8d4d-c2e2-45eb-97a3-4d95f9846794', 'ashby')).toBe(true);
  });

  it('flags a hosted-site row saved on another host', () => {
    expect(hostMatchesSite('https://www.xing.com/jobs/aachen-frontend-softwareentwickler-155715846', 'stepstone')).toBe(false);
  });

  it('accepts any host for a company-site row', () => {
    expect(hostMatchesSite('https://jobs.bosch.de/job/Cyber-Security-Software-Engineer', 'company-site')).toBe(true);
  });
});

describe('parseManifest and formatManifest', () => {
  it('reads the pilot columns and writes them back with empty language and field', () => {
    const rows = parseManifest(PILOT_MANIFEST);
    expect(rows[0]?.url).toBe('https://de.indeed.com/jobs?q=Softwareentwickler&l=Berlin&from=searchOnDesktopSerp&vjk=5b0912bc92de6f9f');
    expect(formatManifest(rows).split('\n').slice(0, 2)).toEqual([
      'id,posting_id,set,source,page_variant,language,field,url,captured_at,sha256',
      'p004,j004,pilot,indeed,list-panel,,,https://de.indeed.com/jobs?q=Softwareentwickler&l=Berlin&from=searchOnDesktopSerp&vjk=5b0912bc92de6f9f,2026-09-22,669ea7005e378871bce80ca777c0d4ac450a88c11c9524949bcdf107ad3d9ae3',
    ]);
  });

  it('reads back a manifest it wrote', () => {
    const rows = parseManifest(PILOT_MANIFEST);
    expect(parseManifest(formatManifest(rows))).toEqual(rows);
  });
});

describe('nextNumber', () => {
  it('continues after the highest pilot id', () => {
    expect(nextNumber(['p004', 'p018', 'p007'], 'p')).toBe(19);
  });
});

describe('newSnapshots', () => {
  it('numbers the files in checklist-row order, after the last pilot ids', () => {
    const capture = (row: number): Capture => ({
      file: `row-${String(row).padStart(3, '0')}.json`,
      row,
      url: 'https://jobs.lever.co/avertium/b8eed3c9-a43e-4683-9201-b8cfc78fd218',
      capturedAt: '2026-10-29T10:15:00.000Z',
      sha256: 'abc',
    });
    const checklist: ChecklistRow[] = [
      { row: 2, site: 'lever', language: 'en', field: 'it' },
      { row: 17, site: 'lever', language: 'en', field: 'nursing' },
    ];
    const added = newSnapshots(parseManifest(PILOT_MANIFEST), [capture(17), capture(2)], checklist, new Set([17]));
    expect(added.map(({ file, row }) => [file, row.id, row.posting_id, row.set, row.field])).toEqual([
      ['row-002.json', 'p019', 'j019', 'training', 'it'],
      ['row-017.json', 'p020', 'j020', 'evaluation', 'nursing'],
    ]);
    expect(added[0]?.row).toMatchObject({ source: 'lever', page_variant: 'detail', language: 'en', captured_at: '2026-10-29' });
  });
});

describe('pickEvaluationRows', () => {
  it('picks exactly the WORKFLOW.md count in each site and language group', () => {
    const checklist = fullChecklist();
    const picked = pickEvaluationRows(checklist, EVALUATION_COUNTS, SEED);
    const perGroup: Record<string, number> = {};
    for (const item of checklist.filter((item) => picked.has(item.row))) {
      const key = `${item.site}/${item.language}`;
      perGroup[key] = (perGroup[key] ?? 0) + 1;
    }
    expect(picked.size).toBe(50);
    expect(perGroup).toEqual(EVALUATION_COUNTS);
  });

  it('picks the same rows every time with the same seed', () => {
    const checklist = fullChecklist();
    expect([...pickEvaluationRows(checklist, EVALUATION_COUNTS, SEED)]).toEqual([
      ...pickEvaluationRows([...checklist].reverse(), EVALUATION_COUNTS, SEED),
    ]);
  });

  it('stops when a group has fewer rows than its evaluation count', () => {
    const checklist: ChecklistRow[] = [{ row: 1, site: 'lever', language: 'en', field: 'it' }];
    expect(() => pickEvaluationRows(checklist, EVALUATION_COUNTS, SEED)).toThrow('lever/en: 1 rows, but 3');
  });
});

describe('missingRows', () => {
  it('lists the checklist rows that have no file', () => {
    const checklist = fullChecklist().slice(0, 4);
    const captures = [1, 3].map((row) => ({ file: '', row, url: '', capturedAt: '', sha256: '' }));
    expect(missingRows(checklist, captures)).toEqual([2, 4]);
  });
});
