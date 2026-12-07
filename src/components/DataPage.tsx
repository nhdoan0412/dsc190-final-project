import { useState } from 'react';
import { mergeApplications, explainError, type Application } from '../lib/model';
import { fromJSON, toJSON, MAX_BYTES } from '../lib/storage';
import { fromCSV, toCSV, download } from '../lib/portability';
export function DataPage({
  apps,
  onReplace,
  onDemo,
  onClearDemo,
  onReset,
  storageError,
}: {
  apps: Application[];
  onReplace: (apps: Application[]) => boolean;
  onDemo: () => void;
  onClearDemo: () => void;
  onReset: () => void;
  storageError: string;
}) {
  const [incoming, setIncoming] = useState<Application[] | null>(null);
  const [mode, setMode] = useState('merge');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [filename, setFilename] = useState('');
  async function importFile(file?: File) {
    setIncoming(null);
    setError('');
    setMessage('');
    if (!file) return;
    try {
      if (file.size > MAX_BYTES) throw new Error('Files must be smaller than 5 MB.');
      if (!/\.(csv|json)$/i.test(file.name)) throw new Error('Choose a .json or .csv file.');
      const text = await file.text();
      const parsed = /\.csv$/i.test(file.name) ? fromCSV(text) : fromJSON(text);
      setIncoming(parsed);
      setFilename(file.name);
    } catch (e) {
      setError(`Import rejected. Your existing data is unchanged. ${explainError(e)}`);
    }
  }
  let preview: ReturnType<typeof mergeApplications> | null = null;
  let previewError = '';
  try {
    preview = incoming ? mergeApplications(mode === 'merge' ? apps : [], incoming) : null;
  } catch (e) {
    previewError = explainError(e);
  }
  function apply() {
    if (!preview) return;
    if (
      mode === 'replace' &&
      !confirm(
        `Replace all ${apps.length} existing applications with ${preview.applications.length} imported records? Export a JSON backup first.`,
      )
    )
      return;
    if (onReplace(preview.applications)) {
      setMessage(
        `Import complete. ${preview.applications.length} records in total; ${preview.skipped} duplicates skipped.`,
      );
      setIncoming(null);
    }
  }
  return (
    <div className="data-layout">
      <section className="panel">
        <h2>Your data stays in this browser</h2>
        <p>
          CareerTrack stores applications in localStorage on this browser and origin. It does not
          send your records to a server. Data does not sync between devices and may be removed by
          browser cleanup or private browsing.
        </p>
        <p>
          <strong>Export JSON regularly for a complete backup.</strong> JSON and CareerTrack CSV
          both retain status history and preparation checklists. Job posting links open external
          websites only when you select them.
        </p>
        <div className="button-row">
          <button
            onClick={() => download(toJSON(apps), 'careertrack-backup.json', 'application/json')}
          >
            Export JSON
          </button>
          <button onClick={() => download(toCSV(apps), 'careertrack-applications.csv', 'text/csv')}>
            Export CSV
          </button>
        </div>
      </section>
      <section className="panel">
        <h2>Import applications</h2>
        <p>
          Choose a CareerTrack JSON backup or a CSV with <code>company</code> and <code>title</code>{' '}
          headers. Export CSV for the complete column template. Imports are validated before any
          changes are made.
        </p>
        <label>
          Import file
          <input
            type="file"
            accept=".json,.csv"
            onChange={(e) => {
              void importFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        <fieldset>
          <legend>Import behavior</legend>
          <label className="radio-label">
            <input
              type="radio"
              name="mode"
              value="merge"
              checked={mode === 'merge'}
              onChange={() => setMode('merge')}
            />
            Merge with existing records
          </label>
          <label className="radio-label">
            <input
              type="radio"
              name="mode"
              value="replace"
              checked={mode === 'replace'}
              onChange={() => setMode('replace')}
            />
            Replace existing records (confirmation required)
          </label>
        </fieldset>
        <p className="muted">
          Duplicate policy: the first record wins. Matching IDs, or matching company + job title +
          location (ignoring case and surrounding spaces), are skipped. Imports never silently
          update existing records. Max 5 MB and 5,000 records.
        </p>
        {(error || previewError) && (
          <p role="alert" className="notice error">
            {error || previewError}
          </p>
        )}
        {message && (
          <p role="status" className="notice success">
            {message}
          </p>
        )}
        {preview && (
          <div className="import-preview">
            <h3>Ready to import: {filename}</h3>
            <p>
              {incoming?.length} incoming records · {preview.skipped} duplicates skipped ·{' '}
              {preview.applications.length} total after import
            </p>
            <div className="button-row">
              <button className="primary" disabled={!!storageError} onClick={apply}>
                Apply import
              </button>
              <button onClick={() => setIncoming(null)}>Cancel import</button>
            </div>
          </div>
        )}
      </section>
      <section className="panel">
        <h2>Explore with demo data</h2>
        <p>
          Load 18 fictional applications with dates relative to today. Demo records are labeled and
          can be removed separately. Existing records are preserved; duplicates are skipped.
        </p>
        <div className="button-row">
          <button onClick={onDemo} disabled={!!storageError}>
            Load demo data
          </button>
          <button onClick={onClearDemo} disabled={!apps.some((a) => a.demo) || !!storageError}>
            Clear demo data
          </button>
        </div>
      </section>
      <section className="panel">
        <h2>Reset browser data</h2>
        <p>
          This removes all CareerTrack records from this browser. Export a backup before resetting.
          A confirmation is required.
        </p>
        <button className="danger" onClick={onReset}>
          Reset all data
        </button>
      </section>
    </div>
  );
}
