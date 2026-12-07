import type { Application } from '../lib/model';
import { analytics } from '../lib/analytics';
import { BarChart } from './Charts';
import { DeadlineList } from './DeadlineList';
export function Dashboard({
  apps,
  today,
  onOpen,
}: {
  apps: Application[];
  today: string;
  onOpen: (app: Application) => void;
}) {
  const stats = analytics(apps, today);
  const cards = [
    ['Total applications', stats.total, 'All saved and submitted roles'],
    ['Active applications', stats.active, 'Excludes offers and closed roles'],
    ['Upcoming assessments', stats.assessments, 'Due today through the next 7 days'],
    ['Upcoming interviews', stats.interviewsUpcoming, 'Technical or final · next 7 days'],
    ['Pending follow-ups', stats.followups, 'Active roles with unfinished follow-ups'],
    ['Offers', stats.offers, 'Currently at offer stage'],
    ['Rejections', stats.rejections, 'Currently rejected'],
    ['Overdue tasks', stats.overdue, 'Next actions past their deadline'],
  ] as const;
  return (
    <>
      <div className="stats-grid">
        {cards.map(([label, value, note]) => (
          <section
            className={`stat ${label === 'Overdue tasks' && value ? 'stat-alert' : ''}`}
            key={label}
          >
            <h3>{label}</h3>
            <strong data-testid={`metric-${label}`}>{value}</strong>
            <p>{note}</p>
          </section>
        ))}
      </div>
      <div className="dashboard-split">
        <section className="panel">
          <div className="section-heading">
            <h2>Focus next</h2>
            <a href="#deadlines">All deadlines</a>
          </div>
          <p className="muted">Your next actions, ranked by urgency, stage, and interest.</p>
          <DeadlineList apps={apps} today={today} onOpen={onOpen} limit={4} />
        </section>
        <div className="stack">
          <BarChart title="Application pipeline" data={stats.statusCounts} />
          <BarChart title="Roles you're pursuing" data={stats.roleCounts} />
        </div>
      </div>
      <section className="panel">
        <div className="section-heading">
          <h2>Search performance</h2>
          <span className="muted">{stats.submitted} submitted applications</span>
        </div>
        <div className="rate-grid">
          {[
            ['Response rate', stats.responseRate, stats.responses],
            ['Interview rate', stats.interviewRate, stats.interviews],
            ['Offer rate', stats.offerRate, stats.offersEver],
          ].map(([label, rate, count]) => (
            <div key={label}>
              <h3>{label}</h3>
              <strong>{stats.submitted ? `${rate}%` : '—'}</strong>
              <p>
                {count} / {stats.submitted} submitted
              </p>
            </div>
          ))}
        </div>
        <details>
          <summary>How these metrics work</summary>
          <p>
            A submitted application has a recorded Applied, Recruiter Screen, Online Assessment,
            Technical Interview, Final Interview, Offer, or Rejected event. Advanced stages imply a
            submission, but never imply intermediate stages. Saved-only and withdrawn-only records
            are excluded.
          </p>
          <p>
            Responses include any recorded recruiter screen, assessment, interview, offer, or
            rejection. Interviews require a technical or final interview event. Offers require an
            offer event. Each rate divides unique applications with that event by submitted
            applications. Historical events still count after rejection or withdrawal. No
            denominator is displayed as “—”.
          </p>
        </details>
      </section>
      <div className="two-col">
        <BarChart
          title="Application activity by week"
          data={stats.weekly}
          note="Submitted records grouped by application date; weeks start Monday. Weeks without applications are omitted."
        />
        <section className="panel">
          <h3>Observed stage conversions</h3>
          <p className="muted">
            A later recorded destination event / all records with the source event.
          </p>
          <ul className="conversions">
            {stats.conversions.map((row) => (
              <li key={row.from}>
                <span>
                  {row.from} → {row.to}
                </span>
                <strong>
                  {row.denominator ? `${row.rate}%` : '—'}{' '}
                  <small>
                    ({row.converted}/{row.denominator})
                  </small>
                </strong>
              </li>
            ))}
          </ul>
          <p className="muted">
            Stages can be skipped. These are observed transitions, not a complete recruiting funnel.{' '}
            {stats.incomplete} records have incomplete earlier history.
          </p>
        </section>
      </div>
      <section className="panel">
        <h3>Application outcomes</h3>
        <div className="outcomes">
          <span>
            Open / saved <strong>{stats.active}</strong>
          </span>
          <span>
            Offers <strong>{stats.offers}</strong>
          </span>
          <span>
            Rejected <strong>{stats.rejections}</strong>
          </span>
          <span>
            Withdrawn <strong>{apps.filter((a) => a.status === 'Withdrawn').length}</strong>
          </span>
        </div>
      </section>
    </>
  );
}
