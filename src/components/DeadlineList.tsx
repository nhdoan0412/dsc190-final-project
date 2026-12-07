import type { Application } from '../lib/model';
import { deadlines, priority } from '../lib/priority';
import { deadlineLabel } from '../lib/dates';
export function DeadlineList({
  apps,
  today,
  onOpen,
  limit,
}: {
  apps: Application[];
  today: string;
  onOpen: (app: Application) => void;
  limit?: number;
}) {
  const list = deadlines(apps, today).slice(0, limit);
  return (
    <div className="deadline-list">
      {list.length ? (
        list.map((app) => {
          const score = priority(app, today);
          return (
            <article className="deadline-row" key={app.id}>
              <div className={`score ${score.days !== null && score.days <= 0 ? 'urgent' : ''}`}>
                <strong>{score.score}</strong>
                <span>score</span>
              </div>
              <div className="grow">
                <button className="company-link" onClick={() => onOpen(app)}>
                  {app.company}
                </button>
                <p>{app.nextAction}</p>
                <div className="meta">
                  <span className={score.days !== null && score.days < 0 ? 'overdue' : ''}>
                    {deadlineLabel(app.deadline, today)}
                  </span>
                  <span>{app.deadline}</span>
                  <span>{app.status}</span>
                </div>
                <details>
                  <summary>Why this priority?</summary>
                  <ul>
                    {score.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </details>
              </div>
            </article>
          );
        })
      ) : (
        <div className="empty-small">
          <h3>No scheduled actions</h3>
          <p>Add a next action and deadline to an application to see it here.</p>
        </div>
      )}
    </div>
  );
}
