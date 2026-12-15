export function splitCsvLine(line: string): string[] {
  const values: string[] = [];
  let value = '';
  let insideQuotes = false;
  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (insideQuotes && character === '"' && line[index + 1] === '"') {
      value += '"';
      index++;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === ',' && !insideQuotes) {
      values.push(value);
      value = '';
    } else {
      value += character;
    }
  }
  values.push(value);
  return values;
}
