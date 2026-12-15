// Pure helpers for helpers/add-snapshots.ts: read and write manifest.csv and checklist.csv, name
// the new snapshots, and pick the evaluation set (D-011, D-012). No file access here.

export interface ManifestRow {
  readonly id: string;
  readonly posting_id: string;
  readonly set: string;
  readonly source: string;
  readonly page_variant: string;
  readonly language: string;
  readonly field: string;
  readonly url: string;
  readonly captured_at: string;
  readonly sha256: string;
}

export interface ChecklistRow {
  readonly row: number;
  readonly site: string;
  readonly language: string;
  readonly field: string;
}

// One row-NNN.json file in dataset/snapshots/.
export interface Capture {
  readonly file: string;
  readonly row: number;
  readonly url: string;
  readonly capturedAt: string;
  readonly sha256: string;
}

export const MANIFEST_COLUMNS: readonly (keyof ManifestRow)[] = [
  'id', 'posting_id', 'set', 'source', 'page_variant', 'language', 'field', 'url', 'captured_at', 'sha256',
];

// Evaluation postings per checklist site and language (WORKFLOW.md table); the rest are training.
export const EVALUATION_COUNTS: Readonly<Record<string, number>> = {
  'linkedin/de': 4, 'linkedin/en': 5,
  'indeed/de': 5, 'indeed/en': 3,
  'stepstone/de': 5, 'stepstone/en': 2,
  'xing/de': 4, 'xing/en': 1,
  'personio/de': 3,
  'greenhouse/en': 4,
  'lever/en': 3,
  'ashby/en': 3,
  'synmatch/en': 1,
  'company-site/de': 4, 'company-site/en': 3,
};

// Fixed before collection so the evaluation set cannot be steered (D-011).
export const SEED = 20261028;

// The URL may hold commas, so it is everything between the columns before it and the last two.
export function parseManifest(csv: string): ManifestRow[] {
  const [header = '', ...lines] = csv.trim().split('\n');
  const urlIndex = header.split(',').indexOf('url');
  const hasLanguage = urlIndex === 7;
  return lines.map((line) => {
    const cols = line.split(',');
    const col = (i: number): string => cols.at(i) ?? '';
    return {
      id: col(0),
      posting_id: col(1),
      set: col(2),
      source: col(3),
      page_variant: col(4),
      language: hasLanguage ? col(5) : '',
      field: hasLanguage ? col(6) : '',
      url: cols.slice(urlIndex, -2).join(','),
      captured_at: col(-2),
      sha256: col(-1),
    };
  });
}

export function formatManifest(rows: readonly ManifestRow[]): string {
  const lines = rows.map((row) => MANIFEST_COLUMNS.map((column) => row[column]).join(','));
  return [MANIFEST_COLUMNS.join(','), ...lines].join('\n') + '\n';
}

// checklist.csv: row,site,language,field,search_term (the search term is not needed here).
export function parseChecklist(csv: string): ChecklistRow[] {
  return csv
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => {
      const [row = '', site = '', language = '', field = ''] = line.split(',');
      return { row: Number(row), site, language, field };
    });
}

// False when a hosted site's URL is on another host (a file saved on the wrong site);
// company-site pages can be on any host.
export function hostMatchesSite(url: string, site: string): boolean {
  if (site === 'company-site') return true;
  return new URL(url).hostname.includes(site === 'ashby' ? 'ashbyhq' : site);
}

// The number after the highest id with this prefix: p018 -> 19.
export function nextNumber(ids: readonly string[], prefix: string): number {
  const numbers = ids.filter((id) => id.startsWith(prefix)).map((id) => Number(id.slice(prefix.length)));
  return Math.max(0, ...numbers) + 1;
}

export function missingRows(checklist: readonly ChecklistRow[], captures: readonly Capture[]): number[] {
  const captured = new Set(captures.map((capture) => capture.row));
  return checklist.map((item) => item.row).filter((row) => !captured.has(row));
}

// mulberry32: a small seeded random number generator, the same numbers on every run.
export function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

// The checklist rows that go to evaluation: inside each site and language group (in
// sorted group order, rows ascending), a seeded shuffle and the group's first N rows.
export function pickEvaluationRows(
  checklist: readonly ChecklistRow[],
  counts: Readonly<Record<string, number>>,
  seed: number,
): Set<number> {
  const groups = new Map<string, number[]>();
  for (const item of checklist) {
    const key = `${item.site}/${item.language}`;
    groups.set(key, [...(groups.get(key) ?? []), item.row]);
  }
  const random = seededRandom(seed);
  const picked = new Set<number>();
  for (const key of [...groups.keys()].sort()) {
    const rows = [...(groups.get(key) ?? [])].sort((a, b) => a - b);
    const count = counts[key] ?? 0;
    if (rows.length < count) throw new Error(`${key}: ${rows.length} rows, but ${count} are needed for evaluation`);
    for (const row of shuffled(rows, random).slice(0, count)) picked.add(row);
  }
  return picked;
}

// Each capture's new manifest row in checklist-row order, ids continuing after the manifest's last ones.
export function newSnapshots(
  manifest: readonly ManifestRow[],
  captures: readonly Capture[],
  checklist: readonly ChecklistRow[],
  evaluationRows: ReadonlySet<number>,
): { readonly file: string; readonly row: ManifestRow }[] {
  const firstId = nextNumber(manifest.map((row) => row.id), 'p');
  const firstPosting = nextNumber(manifest.map((row) => row.posting_id), 'j');
  const byRow = new Map(checklist.map((item) => [item.row, item]));
  return [...captures]
    .sort((a, b) => a.row - b.row)
    .map((capture, i) => ({
      file: capture.file,
      row: {
        id: `p${String(firstId + i).padStart(3, '0')}`,
        posting_id: `j${String(firstPosting + i).padStart(3, '0')}`,
        set: evaluationRows.has(capture.row) ? 'evaluation' : 'training',
        source: byRow.get(capture.row)?.site ?? '',
        page_variant: 'detail',
        language: byRow.get(capture.row)?.language ?? '',
        field: byRow.get(capture.row)?.field ?? '',
        url: capture.url,
        captured_at: capture.capturedAt.slice(0, 10),
        sha256: capture.sha256,
      },
    }));
}
