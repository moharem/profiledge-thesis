// Cleans a job-ad title for display on the CV header and the cover letter.
// Job ads pad the role name with extras that look machine-copied on a document:
// gender markers ("m/w/d", "(f/m/x)", "all genders") and bracketed qualifiers
// ("(Frontend focused)", "[Remote]"). This keeps only the role name, e.g.
// "Full Stack Engineer (Frontend focused) m/f/d" → "Full Stack Engineer".
// Anything it misses can be edited by hand on the CV and cover letter.

// One gender token: m, w, f, d, x, i, div, divers, nb.
const GENDER_TOKEN = String.raw`(?:m|w|f|d|x|i|div\.?|divers|nb)`;

// Two or more gender tokens joined by "/", "|" or ",", standing as a whole word.
const GENDER_MARKER = new RegExp(
  String.raw`(^|\s)${GENDER_TOKEN}(?:\s*[/|,]\s*${GENDER_TOKEN}){1,3}(?=\s|$)`,
  'gi',
);

const BRACKETED = /\([^()]*\)|\[[^\[\]]*\]|\{[^{}]*\}/g;

const ALL_GENDERS = /\b(?:all genders|alle geschlechter|gn)\b/gi;

// Separators left dangling at either end once the extras are gone.
const EDGE_PUNCTUATION = /^[\s\-–—|/,:;*]+|[\s\-–—|/,:;*]+$/g;

export function cleanJobTitle(title: string | null | undefined): string {
  const original = (title ?? '').replace(/\s+/g, ' ').trim();

  const cleaned = original
    .replace(BRACKETED, ' ')
    .replace(GENDER_MARKER, '$1')
    .replace(ALL_GENDERS, ' ')
    .replace(/\s+/g, ' ')
    .replace(EDGE_PUNCTUATION, '')
    .trim();

  // A title made only of extras: keep what the ad said rather than nothing.
  return cleaned || original;
}
