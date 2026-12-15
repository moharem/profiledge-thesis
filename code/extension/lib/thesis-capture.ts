/**
 * Thesis only (branch thesis/reader-model, D-012): the "Save for thesis" file.
 * The background asks for the checklist row in the page, reads the page with
 * scrapeJobPage(..., capture = true) and downloads row-NNN.json to Downloads.
 * The JSON is written once with JSON.stringify and never reformatted. Nothing goes to Supabase.
 *
 * askChecklistRow, downloadFile and showMessage are injected into the page with
 * chrome.scripting.executeScript, so they cannot use anything outside their own body.
 */

export interface CapturedPage {
  readonly url: string;
  readonly text: string;
  readonly visibleText: string;
  readonly html: string;
}

/** The typed row number, or null when it is not a whole number from 1 to 999. */
export function checklistRow(answer: string): number | null {
  const row = Number(answer.trim());
  return Number.isInteger(row) && row >= 1 && row <= 999 ? row : null;
}

export function captureFileName(row: number): string {
  return `row-${String(row).padStart(3, '0')}.json`;
}

export function captureJson(page: CapturedPage, row: number, capturedAt: Date): string {
  return JSON.stringify({
    url: page.url,
    captured_at: capturedAt.toISOString(),
    checklist_row: row,
    text: page.text,
    visible_text: page.visibleText,
    html: page.html,
  });
}

export function askChecklistRow(): string | null {
  return window.prompt('Save for thesis: checklist row number');
}

export function downloadFile(fileName: string, content: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  link.download = fileName;
  link.click();
}

export function showMessage(message: string): void {
  window.alert(message);
}
