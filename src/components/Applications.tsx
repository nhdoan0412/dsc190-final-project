import { categories, interests, statuses, type Application, type Status } from '../lib/model';
import { filterApplications, type Filters } from '../lib/filter';
import { priority } from '../lib/priority';
import { deadlineLabel } from '../lib/dates';
export function Applications({
  apps,
  filters,
  onFilter,
  today,
  pipeline,
  onOpen,
  onStatus,
}: {
  apps: Application[];
  filters: Filters;
  onFilter: (filters: Filters) => void;
  today: string;
  pipeline: boolean;
  onOpen: (app: Application) => void;
  onStatus: (app: Application, status: Status) => void;
}) {
  const list = filterApplications(apps, filters, today);
  const set = (key: keyof Filters, value: string) => onFilter({ ...filters, [key]: value });
  return (
    <>
      <div className="filters panel">
        <label className="search">
          Search applications
          <input
            type="search"
            placeholder="Company or job title"
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />
        </label>
        <label>
          Status filter
          <select value={filters.status} onChange={(e) => set('status', e.target.value)}>
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Role filter
          <select value={filters.category} onChange={(e) => set('category', e.target.value)}>
            <option value="">All roles</option>
            {categories.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Priority filter
          <select value={filters.interest} onChange={(e) => set('interest', e.target.value)}>
            <option value="">All interest levels</option>
            {interests.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="priority">Priority score</option>
            <option value="deadline">Deadline · soonest</option>
            <option value="date">Application date · newest</option>
          </select>
        </label>
      </div>
      <div className="list-caption">
        <p>
          {list.length} of {apps.length} applications
        </p>
        <p className="muted">Select a company to edit details and preparation.</p>
      </div>
      {list.length === 0 ? (
        <section className="panel empty-small">
          <h2>No matching applications</h2>
          <p>Try a different search or filter, or add your first application.</p>
        </section>
      ) : pipeline ? (
        <div className="pipeline" aria-label="Application pipeline">
          {statuses
            .filter((s) => !filters.status || filters.status === s)
            .map((status) => (
              <section className="pipeline-column" key={status}>
                <h2>
                  {status}
                  <span>{list.filter((app) => app.status === status).length}</span>
                </h2>
                {list
                  .filter((app) => app.status === status)
                  .map((app) => (
                    <article className="pipeline-card" key={app.id}>
                      <div className="meta">
                        <span>{app.category}</span>
                        <span>{app.interest} interest</span>
                      </div>
                      <button className="company-link" onClick={() => onOpen(app)}>
                        {app.company}
                      </button>
                      <p>{app.title}</p>
                      <div className="meta">
                        <span>{deadlineLabel(app.deadline, today)}</span>
                        <strong>{priority(app, today).score} pts</strong>
                      </div>
                      <label className="sr-only" htmlFor={`stage-${app.id}`}>
                        Status for {app.company}
                      </label>
                      <select
                        id={`stage-${app.id}`}
                        value={app.status}
                        onChange={(e) => onStatus(app, e.target.value as Status)}
                      >
                        {statuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                      <PrepProgress app={app} />
                    </article>
                  ))}
              </section>
            ))}
        </div>
      ) : (
        <div className="table-wrap panel">
          <table>
            <caption className="sr-only">Job applications</caption>
            <thead>
              <tr>
                <th>Company / role</th>
                <th>Status</th>
                <th>Next action</th>
                <th>Priority</th>
                <th>Preparation</th>
                <th>Applied</th>
              </tr>
            </thead>
            <tbody>
              {list.map((app) => (
                <tr key={app.id}>
                  <td>
                    <button className="company-link" onClick={() => onOpen(app)}>
                      {app.company}
                    </button>
                    <p>{app.title}</p>
                    <span className="muted">
                      {app.category} · {app.location || 'Location unspecified'}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge status-${app.status.toLowerCase().replaceAll(' ', '-')}`}
                    >
                      {app.status}
                    </span>
                  </td>
                  <td>
                    <p>{app.nextAction || 'No next action'}</p>
                    <span
                      className={
                        app.deadline &&
                        app.deadline < today &&
                        !['Rejected', 'Withdrawn'].includes(app.status)
                          ? 'overdue'
                          : 'muted'
                      }
                    >
                      {deadlineLabel(app.deadline, today)}
                    </span>
                  </td>
                  <td>
                    <strong>{priority(app, today).score}</strong>
                    <p className="muted">{app.interest} interest</p>
                  </td>
                  <td>
                    <PrepProgress app={app} />
                  </td>
                  <td className="date-cell">{app.applicationDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
function PrepProgress({ app }: { app: Application }) {
  const done = app.prep.filter((t) => t.done).length;
  return (
    <div className="prep-progress">
      <span>
        {done}/{app.prep.length} complete
      </span>
      <progress
        aria-label={`Preparation for ${app.company}`}
        value={done}
        max={app.prep.length || 1}
      />
    </div>
  );
}
