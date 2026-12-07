import { newApplication, validateApplications, type Application } from './model';
import { todayLocal } from './dates';
import { MAX_BYTES } from './storage';
export const columns = [
  'id',
  'company',
  'title',
  'category',
  'url',
  'location',
  'applicationDate',
  'status',
  'salary',
  'interest',
  'nextAction',
  'deadline',
  'notes',
  'history',
  'historyComplete',
  'prep',
  'demo',
] as const;
const protect = (value: string) => (/^[=+\-@\t\r\n']/.test(value) ? `'${value}` : value);
const unprotect = (value: string) => (/^'[=+\-@\t\r\n']/.test(value) ? value.slice(1) : value);
export function toCSV(apps: Application[]): string {
  const quote = (value: string) => `"${protect(value).replaceAll('"', '""')}"`;
  return [
    columns.join(','),
    ...apps.map((app) =>
      columns
        .map((key) =>
          quote(typeof app[key] === 'string' ? (app[key] as string) : JSON.stringify(app[key])),
        )
        .join(','),
    ),
  ].join('\r\n');
}
export function parseCSV(text: string): string[][] {
  if (new Blob([text]).size > MAX_BYTES) throw new Error('Files must be smaller than 5 MB.');
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let endedQuote = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = false;
          endedQuote = true;
        }
      } else value += c;
      continue;
    }
    if (c === ',' || c === '\n' || c === '\r') {
      row.push(value);
      value = '';
      endedQuote = false;
      if (c !== ',') {
        rows.push(row);
        row = [];
        if (c === '\r' && text[i + 1] === '\n') i++;
      }
    } else if (c === '"') {
      if (value || endedQuote) throw new Error('Invalid quote in CSV.');
      quoted = true;
    } else {
      if (endedQuote) throw new Error('Unexpected text after a quoted CSV field.');
      value += c;
    }
  }
  if (quoted) throw new Error('Unclosed quoted CSV field.');
  if (value || row.length || endedQuote) {
    row.push(value);
    rows.push(row);
  }
  return rows;
}
export function fromCSV(text: string): Application[] {
  const [headers, ...rows] = parseCSV(text);
  if (!headers || !headers.includes('company') || !headers.includes('title'))
    throw new Error('CSV requires company and title column headers. Export CSV to get a template.');
  if (new Set(headers).size !== headers.length)
    throw new Error('CSV has duplicate column headers.');
  if (headers.some((key) => !(columns as readonly string[]).includes(key)))
    throw new Error('CSV contains an unknown column. Use the exported template.');
  const applications = rows
    .filter((row) => row.some((value) => value !== ''))
    .map((row, i) => {
      if (row.length !== headers.length)
        throw new Error(`CSV row ${i + 2} has ${row.length} fields; expected ${headers.length}.`);
      const fields = Object.fromEntries(headers.map((key, j) => [key, unprotect(row[j])]));
      const base = newApplication(todayLocal());
      const status = fields.status || 'Saved';
      const at = new Date().toISOString();
      const json = (key: string, fallback: unknown) => {
        if (!fields[key]) return fallback;
        try {
          return JSON.parse(fields[key]);
        } catch {
          throw new Error(`CSV row ${i + 2}: invalid ${key} JSON.`);
        }
      };
      return {
        ...base,
        ...fields,
        id: fields.id || base.id,
        status,
        history: json('history', [{ status, at }]),
        historyComplete: fields.history ? json('historyComplete', false) : false,
        prep: json('prep', base.prep),
        demo: json('demo', false),
      };
    });
  return validateApplications(applications);
}
export function download(text: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
