const MIN_DOTTED = 3;
const DOTTED_TO_PLAIN = 4;

type Word = { text: string; dotted: boolean };

function toWord(chunk: string): Word {
  return {
    text: chunk.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase(),
    dotted: /\.[^\p{L}\p{N}]*$/u.test(chunk),
  };
}

function namesOf(word: Word, wordBefore: Word | undefined): string[] {
  if (wordBefore?.dotted) {
    return [word.text, `${wordBefore.text}. ${word.text}`];
  }
  return [word.text];
}

export function learnAbbreviations(texts: string[]): string[] {
  const dottedCounts = new Map<string, number>();
  const plainCounts = new Map<string, number>();
  const distinctLines = new Set(texts.flatMap((text) => text.split('\n')));

  for (const line of distinctLines) {
    const words = line.split(/\s+/).filter((chunk) => chunk !== '').map(toWord);
    for (const [index, word] of words.entries()) {
      const isLastWord = index === words.length - 1;
      if (word.text === '' || (word.dotted && isLastWord)) {
        continue;
      }
      const counts = word.dotted ? dottedCounts : plainCounts;
      for (const name of namesOf(word, words[index - 1])) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
  }

  const abbreviations: string[] = [];
  for (const [name, dottedCount] of dottedCounts) {
    const plainCount = plainCounts.get(name) ?? 0;
    if (dottedCount >= MIN_DOTTED && dottedCount >= DOTTED_TO_PLAIN * plainCount) {
      abbreviations.push(name);
    }
  }
  return abbreviations.sort();
}

function splitLine(line: string, abbreviations: Set<string>): string[] {
  const chunks = line.match(/\S+\s*/g) ?? [];
  const words = chunks.map(toWord);
  const sentences: string[] = [];
  let currentSentence = '';

  for (const [index, chunk] of chunks.entries()) {
    currentSentence += chunk;
    const lastCharacter = chunk.trimEnd().at(-1) ?? '';
    const isAbbreviation =
      lastCharacter === '.' && namesOf(words[index], words[index - 1]).some((name) => abbreviations.has(name));
    if ('.!?;'.includes(lastCharacter) && !isAbbreviation) {
      sentences.push(currentSentence);
      currentSentence = '';
    }
  }
  sentences.push(currentSentence);
  return sentences;
}

export function splitIntoSentences(text: string, abbreviations: string[]): string[] {
  const knownAbbreviations = new Set(abbreviations);
  return text
    .split('\n')
    .flatMap((line) => splitLine(line, knownAbbreviations))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== '');
}
