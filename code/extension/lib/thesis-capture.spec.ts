import { describe, expect, it } from 'vitest';
import { captureFileName, captureJson, checklistRow } from './thesis-capture';

describe('checklistRow', () => {
  it('reads a typed row number, ignoring spaces', () => {
    expect(checklistRow(' 17 ')).toBe(17);
  });

  it('rejects empty, zero, decimal, too large and non-numeric answers', () => {
    expect(['', '0', '1.5', '1000', 'abc'].map(checklistRow)).toEqual([null, null, null, null, null]);
  });
});

describe('captureFileName', () => {
  it('pads the row number to three digits', () => {
    expect([7, 17, 110].map(captureFileName)).toEqual(['row-007.json', 'row-017.json', 'row-110.json']);
  });
});

describe('captureJson', () => {
  it('writes the D-012 fields in order, on one line', () => {
    const page = {
      url: 'https://jobs.lever.co/avertium/b8eed3c9-a43e-4683-9201-b8cfc78fd218',
      text: 'Security Engineer\n\nWhat you will do',
      visibleText: 'What you will do',
      html: '<html><body>What you will do</body></html>',
    };
    const json = captureJson(page, 17, new Date('2026-10-29T10:15:00Z'));
    expect(json).toBe(
      '{"url":"https://jobs.lever.co/avertium/b8eed3c9-a43e-4683-9201-b8cfc78fd218",' +
        '"captured_at":"2026-10-29T10:15:00.000Z","checklist_row":17,' +
        '"text":"Security Engineer\\n\\nWhat you will do","visible_text":"What you will do",' +
        '"html":"<html><body>What you will do</body></html>"}',
    );
  });
});
