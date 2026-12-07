import type { Application, Status } from './model';
import { daysUntil } from './dates';
export const active = (app: Application) =>
  !['Rejected', 'Withdrawn', 'Offer'].includes(app.status);
const stagePoints: Record<Status, number> = {
  Saved: 0,
  Applied: 5,
  'Recruiter Screen': 10,
  'Online Assessment': 15,
  'Technical Interview': 20,
  'Final Interview': 25,
  Offer: 20,
  Rejected: 0,
  Withdrawn: 0,
};
export function priority(app: Application, today: string) {
  if (['Rejected', 'Withdrawn'].includes(app.status))
    return {
      score: 0,
      reasons: ['Closed application; excluded from deadline prioritization.'],
      days: null,
    };
  const days = app.deadline ? daysUntil(app.deadline, today) : null;
  const urgency =
    days === null
      ? 0
      : days < 0
        ? 60
        : days === 0
          ? 50
          : days <= 2
            ? 40
            : days <= 7
              ? 25
              : days <= 14
                ? 10
                : 0;
  const interest = { High: 15, Medium: 8, Low: 0 }[app.interest];
  return {
    score: urgency + stagePoints[app.status] + interest,
    days,
    reasons: [
      `${days === null ? 'No deadline' : days < 0 ? `${-days} days overdue` : `Due in ${days} days`}: +${urgency}`,
      `${app.status}: +${stagePoints[app.status]}`,
      `${app.interest} interest: +${interest}`,
    ],
  };
}
export function deadlines(apps: Application[], today: string) {
  return apps
    .filter((app) => app.deadline && !['Rejected', 'Withdrawn'].includes(app.status))
    .sort(
      (a, b) =>
        priority(b, today).score - priority(a, today).score ||
        a.deadline.localeCompare(b.deadline) ||
        a.company.localeCompare(b.company),
    );
}
