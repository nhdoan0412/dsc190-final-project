import { useEffect, useRef, useState } from 'react';
import {
  newApplication,
  transition,
  identity,
  explainError,
  mergeApplications,
  type Application,
  type Status,
} from './lib/model';
import { load, save, STORAGE_KEY } from './lib/storage';
import { download } from './lib/portability';
import { todayLocal } from './lib/dates';
import { demoData } from './lib/demo';
import { defaultFilters } from './lib/filter';
import { ApplicationForm } from './components/ApplicationForm';
import { Applications } from './components/Applications';
import { Dashboard } from './components/Dashboard';
import { DeadlineList } from './components/DeadlineList';
import { DataPage } from './components/DataPage';
const views = ['dashboard', 'applications', 'pipeline', 'deadlines', 'data'] as const;
type View = (typeof views)[number];
const titles: Record<View, string> = {
  dashboard: 'Your job search, at a glance',
  applications: 'Applications',
  pipeline: 'Application pipeline',
  deadlines: 'Deadlines & priorities',
  data: 'Data & backups',
};
const subtitles: Record<View, string> = {
  dashboard: 'Keep the next step in sight.',
  applications: 'Every opportunity, with a clear next step.',
  pipeline: 'See where each opportunity stands.',
  deadlines: 'A practical order for what needs your attention.',
  data: 'Keep control of your application history.',
};
const currentView = (): View =>
  views.includes(location.hash.slice(1) as View) ? (location.hash.slice(1) as View) : 'dashboard';
function initialStorage() {
  try {
    return load(localStorage);
  } catch {
    return {
      applications: [],
      error: 'Browser storage is unavailable. Enable storage and reload.',
      raw: null,
    };
  }
}
export default function App() {
  const [initial] = useState(initialStorage);
  const [apps, setApps] = useState<Application[]>(initial.applications);
  const [storageError, setStorageError] = useState(initial.error);
  const raw = useRef(initial.raw);
  const [view, setView] = useState<View>(currentView);
  const [today, setToday] = useState(todayLocal);
  const [editing, setEditing] = useState<{ app: Application; isNew: boolean } | null>(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const onHash = () => setView(currentView());
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null)
        setStorageError(
          'CareerTrack data changed in another tab. Reload this page before making changes.',
        );
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('storage', onStorage);
    const timer = setInterval(() => setToday(todayLocal()), 60000);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('storage', onStorage);
      clearInterval(timer);
    };
  }, []);
  function persist(next: Application[]): boolean {
    setError('');
    setNotice('');
    if (storageError) {
      setError(storageError);
      return false;
    }
    try {
      if (localStorage.getItem(STORAGE_KEY) !== raw.current) {
        setStorageError(
          'CareerTrack data changed in another tab. Reload this page before making changes.',
        );
        return false;
      }
      raw.current = save(localStorage, next);
      setApps(next);
      return true;
    } catch (e) {
      setError(explainError(e));
      return false;
    }
  }
  function saveApplication(app: Application) {
    if (apps.some((other) => other.id !== app.id && identity(other) === identity(app))) {
      setError(
        'An application with this company, job title, and location already exists. Edit that record or use a distinct job title or location.',
      );
      return false;
    }
    const exists = apps.some((other) => other.id === app.id);
    if (
      persist(exists ? apps.map((other) => (other.id === app.id ? app : other)) : [...apps, app])
    ) {
      setNotice('Application saved.');
      return true;
    }
    return false;
  }
  function changeStatus(app: Application, status: Status) {
    try {
      saveApplication(transition(app, status));
    } catch (e) {
      setError(explainError(e));
    }
  }
  function remove(id: string) {
    const app = apps.find((a) => a.id === id);
    if (
      confirm(
        `Delete ${app?.company} and its entire application history? This cannot be undone.`,
      ) &&
      persist(apps.filter((a) => a.id !== id))
    ) {
      setEditing(null);
      setNotice('Application deleted.');
    }
  }
  function loadDemo() {
    try {
      const result = mergeApplications(apps, demoData(today));
      if (persist(result.applications))
        setNotice(
          `Demo loaded. ${result.applications.length - apps.length} fictional records added; ${result.skipped} duplicates skipped.`,
        );
    } catch (e) {
      setError(explainError(e));
    }
  }
  function clearDemo() {
    if (
      confirm(
        'Remove all demo records, including any edits to those records? Your own applications will remain.',
      ) &&
      persist(apps.filter((app) => !app.demo))
    )
      setNotice('Demo data cleared.');
  }
  function reset() {
    if (!confirm('Permanently remove all CareerTrack data in this browser? Export a backup first.'))
      return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      raw.current = null;
      setApps([]);
      setStorageError('');
      setError('');
      setNotice('All browser data reset.');
    } catch {
      setError('Could not reset browser storage. Check browser permissions.');
    }
  }
  const open = (app: Application) => setEditing({ app, isNew: false });
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className="sidebar">
        <a className="brand" href="#dashboard">
          <span className="brand-mark">CT</span>
          <span>
            CareerTrack<small>JOB SEARCH WORKSPACE</small>
          </span>
        </a>
        <nav aria-label="Main navigation">
          {views.map((item, i) => (
            <a key={item} href={`#${item}`} aria-current={view === item ? 'page' : undefined}>
              <span className="nav-icon" aria-hidden="true">
                {['▦', '▤', '▥', '◷', '▣'][i]}
              </span>
              {item === 'data' ? 'Data & backups' : item[0].toUpperCase() + item.slice(1)}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-indicator">Browser storage</div>
          <p>
            Your records stay on this device.
            <br />
            Export a backup regularly.
          </p>
          <a href="../">Project guide</a>
          <a
            href="https://github.com/nhdoan0412/dsc190-final-project"
            target="_blank"
            rel="noreferrer"
          >
            Source repository
          </a>
        </div>
      </aside>
      <main id="main-content" tabIndex={-1}>
        <div className="topline">
          <span>Job Application and Interview Preparation Dashboard</span>
          <time dateTime={today}>
            {new Date(`${today}T12:00:00`).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </time>
        </div>
        <header className="page-heading">
          <div>
            <p className="eyebrow">{view === 'dashboard' ? 'OVERVIEW' : 'WORKSPACE'}</p>
            <h1>{titles[view]}</h1>
            <p>{subtitles[view]}</p>
          </div>
          <button
            className="primary"
            disabled={!!storageError}
            onClick={() => {
              setError('');
              setEditing({ app: newApplication(today), isNew: true });
            }}
          >
            <span aria-hidden="true">＋ </span>Add application
          </button>
        </header>
        {storageError && (
          <div className="notice error" role="alert">
            <p>{storageError}</p>
            <button onClick={() => location.reload()}>Reload page</button>{' '}
            <button
              onClick={() => {
                try {
                  download(
                    localStorage.getItem(STORAGE_KEY) ?? '',
                    'careertrack-recovery.txt',
                    'text/plain',
                  );
                } catch {
                  setError('Stored data could not be read.');
                }
              }}
            >
              Download stored data for recovery
            </button>
            <p>Reset is available in Data & backups after you save a recovery copy.</p>
          </div>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="notice success" role="status">
            {notice}
          </p>
        )}
        {!!apps.filter((app) => app.demo).length && (
          <div className="demo-banner">
            <span>
              <strong>Demo data</strong> · {apps.filter((app) => app.demo).length} fictional
              applications in this workspace
            </span>
            <a href="#data">Manage demo data</a>
          </div>
        )}
        {apps.length === 0 && view !== 'data' && (
          <section className="welcome panel">
            <div>
              <h2>Make room for your next opportunity.</h2>
              <p>
                Add an application to start tracking your search, or explore the workspace with 18
                fictional examples.
              </p>
            </div>
            <button onClick={loadDemo} disabled={!!storageError}>
              Load demo data
            </button>
          </section>
        )}
        {view === 'dashboard' && <Dashboard apps={apps} today={today} onOpen={open} />}
        {(view === 'applications' || view === 'pipeline') && (
          <Applications
            apps={apps}
            filters={filters}
            onFilter={setFilters}
            today={today}
            pipeline={view === 'pipeline'}
            onOpen={open}
            onStatus={changeStatus}
          />
        )}
        {view === 'deadlines' && (
          <>
            <div className="two-col deadline-layout">
              <section className="panel">
                <h2>Next actions</h2>
                <p className="muted">
                  Highest priority first. Rejected and withdrawn applications are excluded; offer
                  decisions remain actionable.
                </p>
                <DeadlineList apps={apps} today={today} onOpen={open} />
              </section>
              <section className="panel formula">
                <h2>How priority is calculated</h2>
                <p>
                  <strong>Score = deadline urgency + stage + interest</strong>
                </p>
                <h3>Deadline urgency</h3>
                <ul>
                  <li>Overdue: 60 points</li>
                  <li>Due today: 50 points</li>
                  <li>In 1–2 days: 40 points</li>
                  <li>In 3–7 days: 25 points</li>
                  <li>In 8–14 days: 10 points</li>
                  <li>Later or no deadline: 0 points</li>
                </ul>
                <h3>Application stage</h3>
                <p>
                  Saved 0 · Applied 5 · Recruiter Screen 10 · Online Assessment 15 · Technical
                  Interview 20 · Final Interview 25 · Offer 20.
                </p>
                <h3>Your interest</h3>
                <p>High 15 · Medium 8 · Low 0.</p>
                <p className="muted">
                  No-deadline applications retain stage and interest points in application views,
                  but do not appear in this deadline queue. Ties use the earlier deadline, then
                  company name. Scores update with your local calendar date.
                </p>
              </section>
            </div>
          </>
        )}
        {view === 'data' && (
          <DataPage
            apps={apps}
            onReplace={persist}
            onDemo={loadDemo}
            onClearDemo={clearDemo}
            onReset={reset}
            storageError={storageError}
          />
        )}
        <footer className="app-footer">
          <span>CareerTrack · A clearer next step</span>
          <span>{apps.length} records · stored locally</span>
        </footer>
      </main>
      {editing && (
        <ApplicationForm
          initial={editing.app}
          isNew={editing.isNew}
          onSave={saveApplication}
          onClose={() => setEditing(null)}
          onDelete={remove}
          saveError={error || storageError}
        />
      )}
    </div>
  );
}
