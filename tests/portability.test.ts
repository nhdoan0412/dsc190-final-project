import { describe, it, expect } from 'vitest';
import { fromCSV, toCSV, parseCSV } from '../src/lib/portability';
import { demoData } from '../src/lib/demo';
import { validateApplications, mergeApplications } from '../src/lib/model';
import { fromJSON, toJSON, MAX_BYTES } from '../src/lib/storage';
const demo = demoData('2026-12-06');
describe('data portability', () => {
  it('validates all 18 demo records and does not duplicate demo loads', () => {
    expect(validateApplications(demo)).toHaveLength(18);
    expect(mergeApplications(demo, demoData('2026-12-07')).skipped).toBe(18);
  });
  it('round-trips every field in JSON and CSV', () => {
    expect(fromJSON(toJSON(demo))).toEqual(demo);
    expect(fromCSV(toCSV(demo))).toEqual(demo);
  });
  it('preserves commas, quotes, multiline notes, Unicode and formula-like text', () => {
    const records = [
      {
        ...demo[0],
        company: '=HYPERLINK("x")',
        notes: 'Line 1, "quoted"\r\nLine 2 日本語',
        salary: "'starts with apostrophe",
      },
    ];
    const csv = toCSV(records);
    expect(csv).toContain("'=HYPERLINK");
    expect(fromCSV(csv)).toEqual(records);
  });
  it('accepts minimal CSV and marks missing history incomplete', () => {
    const [record] = fromCSV('company,title,status\r\nExample,Engineer,Technical Interview\r\n');
    expect(record.historyComplete).toBe(false);
    expect(record.history.map((e) => e.status)).toEqual(['Technical Interview']);
  });
  it.each([
    'company,title\n"unfinished,x',
    'company,title\nx',
    'company,title,title\nx,y,z',
    'company,title,unknown\nx,y,z',
    'company,title\n"x"bad,y',
    'company,title\nx,y"z',
  ])('rejects malformed CSV %s', (text) => expect(() => fromCSV(text)).toThrow());
  it('rejects invalid enums and malicious URL schemes in imported data', () => {
    expect(() => fromCSV('company,title,status\nx,y,Hired')).toThrow();
    expect(() => fromJSON(toJSON([{ ...demo[0], url: 'data:text/html,<h1>bad</h1>' }]))).toThrow();
  });
  it('rejects malformed JSON and unsupported versions', () => {
    expect(() => fromJSON('null')).toThrow();
    expect(() => fromJSON('[]')).toThrow();
    expect(() => fromJSON('{"version":1,"applications":[{}]}')).toThrow();
  });
  it('rejects oversized files before parsing', () =>
    expect(() => fromJSON('x'.repeat(MAX_BYTES + 1))).toThrow('5 MB'));
  it('supports BOM and empty exported CSV', () => {
    expect(parseCSV('\uFEFFcompany,title\nx,y')).toEqual([
      ['company', 'title'],
      ['x', 'y'],
    ]);
    expect(fromCSV(toCSV([]))).toEqual([]);
  });
});
