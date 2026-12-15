// Shapes the job-ad parser's AI answer before it leaves parse-jd / scrape-jd.
//
// The web app and the extension insert the returned object into job_descriptions by
// spreading it, so every key becomes a column. Keeping only the known keys means an
// extra key from the AI cannot break the save, and fixing the types means a stray
// null or number cannot either. Missing fields become "" / [] — a row parsed by this
// version always has them; rows saved before the fields existed read as null.

export interface ExperienceRequirement {
  years: number;
  area: string;
}

// A language the candidate must use; level is '' when the ad states none.
export interface LanguageRequirement {
  language: string;
  level: string;
}

// The ad accepts any ONE of these languages ("Deutsch, Englisch oder Russisch").
// It has no `language` key, so it cannot be read as one required language.
export interface LanguageChoice {
  any_of: LanguageRequirement[];
}

export type SkillCategory = 'Technical' | 'Tools' | 'Soft' | 'Other';

// A skill the ad asks for. name is in English, because the CV is written in English;
// ad_name is the ad's own wording ("Wundversorgung" for "Wound care"), so a vault skill
// saved under either name counts as owned.
export interface JobAdSkill {
  name: string;
  ad_name: string;
  category: SkillCategory;
}

export interface ParsedJobDescription {
  title: string;
  company: string;
  location: string;
  employment_type: string;
  salary_range: string;
  industry: string;
  requirements: string[];
  responsibilities: string[];
  nice_to_have: string[];
  keywords: string[];
  licences: string[];
  experience_years: ExperienceRequirement[];
  language_requirements: (LanguageRequirement | LanguageChoice)[];
  skills: JobAdSkill[];
  summary: string;
}

type Raw = Record<string, unknown>;

function isObject(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(text).filter((item) => item.length > 0);
}

// No job ad asks for more; a bigger number is a calendar year ("seit 1954") taken by mistake.
const MAX_YEARS = 50;

// The model is asked for a number but now and then answers "3+", "3-5", "3 bis 5" or
// "2 Jahre"; the minimum is the leading number. Any other text ("6 months", "mehrjährig")
// is dropped rather than read as years.
const YEARS_TEXT =
  /^(\d+(?:[.,]\d+)?)\s*(?:\+|(?:-|–|bis|to)\s*\d+(?:[.,]\d+)?)?\s*(?:years?|yrs?|jahre?n?)?\s*\+?$/i;

function yearsFromText(value: unknown): number {
  const match = YEARS_TEXT.exec(text(value));
  return match ? Number(match[1].replace(',', '.')) : Number.NaN;
}

function minYears(value: unknown): number | null {
  const n = typeof value === 'number' ? value : yearsFromText(value);
  return Number.isFinite(n) && n > 0 && n <= MAX_YEARS ? n : null;
}

function experienceList(value: unknown): ExperienceRequirement[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isObject(item)) return [];
    const min = minYears(item['years']);
    return min === null ? [] : [{ years: min, area: text(item['area']) }];
  });
}

function languageOption(value: unknown): LanguageRequirement[] {
  if (typeof value === 'string') {
    const name = text(value);
    return name ? [{ language: name, level: '' }] : [];
  }
  if (!isObject(value)) return [];
  const name = text(value['language']);
  return name ? [{ language: name, level: text(value['level']) }] : [];
}

// A plain entry is a required language: the shape every answer had before groups
// existed. A group left with one usable option is just that language, required.
function languageEntry(value: unknown): (LanguageRequirement | LanguageChoice)[] {
  if (!isObject(value) || !('any_of' in value)) return languageOption(value);
  const options = Array.isArray(value['any_of']) ? value['any_of'].flatMap(languageOption) : [];
  return options.length > 1 ? [{ any_of: options }] : options;
}

function languageList(value: unknown): (LanguageRequirement | LanguageChoice)[] {
  return Array.isArray(value) ? value.flatMap(languageEntry) : [];
}

const SKILL_CATEGORIES: readonly SkillCategory[] = ['Technical', 'Tools', 'Soft', 'Other'];

// The vault's categories, read in any case; anything else is filed under Other rather
// than losing the skill.
function skillCategory(value: unknown): SkillCategory {
  const wanted = text(value).toLowerCase();
  return SKILL_CATEGORIES.find((category) => category.toLowerCase() === wanted) ?? 'Other';
}

// An entry needs an English name. A bare string is dropped: nothing says it is English.
function skillList(value: unknown): JobAdSkill[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isObject(item)) return [];
    const name = text(item['name']);
    if (!name) return [];
    return [{ name, ad_name: text(item['ad_name']) || name, category: skillCategory(item['category']) }];
  });
}

export function normalizeParsedJd(raw: unknown): ParsedJobDescription {
  if (!isObject(raw)) throw new Error('Job-ad parser returned no JSON object');
  return {
    title: text(raw['title']),
    company: text(raw['company']),
    location: text(raw['location']),
    employment_type: text(raw['employment_type']),
    salary_range: text(raw['salary_range']),
    industry: text(raw['industry']),
    requirements: textList(raw['requirements']),
    responsibilities: textList(raw['responsibilities']),
    nice_to_have: textList(raw['nice_to_have']),
    keywords: textList(raw['keywords']),
    licences: textList(raw['licences']),
    experience_years: experienceList(raw['experience_years']),
    language_requirements: languageList(raw['language_requirements']),
    skills: skillList(raw['skills']),
    summary: text(raw['summary']),
  };
}
