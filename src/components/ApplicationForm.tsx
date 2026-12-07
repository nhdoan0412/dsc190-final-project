import { useState, type FormEvent } from 'react';
import {
  applicationSchema,
  categories,
  statuses,
  interests,
  transition,
  explainError,
  type Application,
} from '../lib/model';
import { Modal } from './Modal';
export function ApplicationForm({
  initial,
  isNew,
  onSave,
  onClose,
  onDelete,
  saveError,
}: {
  initial: Application;
  isNew: boolean;
  onSave: (app: Application) => boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  saveError: string;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [taskText, setTaskText] = useState('');
  const [dirty, setDirty] = useState(false);
  function field<K extends keyof Application>(key: K, value: Application[K]) {
    setDraft((old) => ({ ...old, [key]: value }));
    setDirty(true);
  }
  function close() {
    if (!dirty || window.confirm('Discard unsaved changes?')) onClose();
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const updated = isNew
        ? {
            ...draft,
            history: [{ status: draft.status, at: new Date().toISOString() }],
            historyComplete: ['Saved', 'Applied'].includes(draft.status),
          }
        : transition({ ...draft, status: initial.status, history: initial.history }, draft.status);
      const valid = applicationSchema.parse(updated);
      if (onSave(valid)) onClose();
    } catch (e) {
      setError(explainError(e));
    }
  }
  const completed = draft.prep.filter((task) => task.done).length;
  return (
    <Modal
      title={isNew ? 'Add application' : `${initial.company} · Application details`}
      onClose={close}
    >
      <form onSubmit={submit}>
        {(error || saveError) && (
          <p className="notice error" role="alert">
            {error || saveError}
          </p>
        )}
        {draft.demo && (
          <p className="notice">
            This is a fictional demo record. Clearing demo data will remove it, including edits.
          </p>
        )}
        <div className="form-grid">
          <label>
            Company *
            <input
              autoFocus
              required
              maxLength={300}
              value={draft.company}
              onChange={(e) => field('company', e.target.value)}
            />
          </label>
          <label>
            Job title *
            <input
              required
              maxLength={300}
              value={draft.title}
              onChange={(e) => field('title', e.target.value)}
            />
          </label>
          <label>
            Role category
            <select
              value={draft.category}
              onChange={(e) => field('category', e.target.value as Application['category'])}
            >
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Application status
            <select
              value={draft.status}
              onChange={(e) => field('status', e.target.value as Application['status'])}
            >
              {statuses.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Location
            <input
              maxLength={300}
              value={draft.location}
              onChange={(e) => field('location', e.target.value)}
              placeholder="City or Remote"
            />
          </label>
          <label>
            Application date *
            <input
              type="date"
              required
              min="1900-01-01"
              max="2200-12-31"
              value={draft.applicationDate}
              onChange={(e) => field('applicationDate', e.target.value)}
            />
          </label>
          <label>
            Interest level
            <select
              value={draft.interest}
              onChange={(e) => field('interest', e.target.value as Application['interest'])}
            >
              {interests.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Salary range
            <input
              maxLength={300}
              value={draft.salary}
              onChange={(e) => field('salary', e.target.value)}
              placeholder="Optional, e.g. $100,000–$120,000"
            />
          </label>
          <label className="span-2">
            Job posting URL
            <input
              type="url"
              maxLength={2000}
              value={draft.url}
              onChange={(e) => field('url', e.target.value)}
              placeholder="https://…"
            />
          </label>
          <label>
            Next action
            <input
              maxLength={300}
              required={!!draft.deadline}
              value={draft.nextAction}
              onChange={(e) => field('nextAction', e.target.value)}
            />
          </label>
          <label>
            Next action deadline
            <input
              type="date"
              min="1900-01-01"
              max="2200-12-31"
              value={draft.deadline}
              onChange={(e) => field('deadline', e.target.value)}
            />
          </label>
          <label className="span-2">
            Notes
            <textarea
              rows={3}
              maxLength={20000}
              value={draft.notes}
              onChange={(e) => field('notes', e.target.value)}
            />
          </label>
        </div>
        {/^https?:\/\//i.test(draft.url) && (
          <p className="posting-link">
            <a href={draft.url} target="_blank" rel="noreferrer">
              Open job posting
            </a>
          </p>
        )}
        <section className="form-section" aria-labelledby="prep-title">
          <div className="section-heading">
            <h3 id="prep-title">Interview preparation</h3>
            <span>
              {completed} / {draft.prep.length} completed
            </span>
          </div>
          <progress
            value={completed}
            max={draft.prep.length || 1}
            aria-label="Preparation progress"
          />
          <div className="checklist">
            {draft.prep.map((task) => (
              <div className="check-row" key={task.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={(e) =>
                      field(
                        'prep',
                        draft.prep.map((t) =>
                          t.id === task.id ? { ...t, done: e.target.checked } : t,
                        ),
                      )
                    }
                  />
                  <span>{task.text}</span>
                </label>
                <button
                  type="button"
                  className="text-button"
                  aria-label={`Remove task ${task.text}`}
                  onClick={() => {
                    if (confirm(`Remove preparation task “${task.text}”?`))
                      field(
                        'prep',
                        draft.prep.filter((t) => t.id !== task.id),
                      );
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="inline-control">
            <label className="grow">
              Custom preparation task
              <input
                value={taskText}
                maxLength={300}
                onChange={(e) => setTaskText(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={!taskText.trim() || draft.prep.length >= 200}
              onClick={() => {
                field('prep', [
                  ...draft.prep,
                  { id: crypto.randomUUID(), text: taskText.trim(), done: false },
                ]);
                setTaskText('');
              }}
            >
              Add task
            </button>
          </div>
        </section>
        {!isNew && (
          <details className="form-section">
            <summary>Status history ({initial.history.length} events)</summary>
            <p className="muted">
              {initial.historyComplete
                ? 'History recorded since this application was added.'
                : 'Earlier history may be missing. No intermediate stages are inferred.'}
            </p>
            <ol className="history">
              {initial.history.map((entry, i) => (
                <li key={i}>
                  <strong>{entry.status}</strong>
                  <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
                </li>
              ))}
            </ol>
          </details>
        )}
        <div className="form-actions">
          {!isNew && (
            <button type="button" className="danger" onClick={() => onDelete(initial.id)}>
              Delete application
            </button>
          )}
          <span className="grow" />
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary" type="submit">
            Save application
          </button>
        </div>
      </form>
    </Modal>
  );
}
