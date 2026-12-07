import { statuses, categories, type Application, type Status } from './model';
import { active, deadlines } from './priority';
import { daysUntil, weekStart } from './dates';
const submittedStages: Status[] = [
  'Applied',
  'Recruiter Screen',
  'Online Assessment',
  'Technical Interview',
  'Final Interview',
  'Offer',
  'Rejected',
];
const responseStages: Status[] = [
  'Recruiter Screen',
  'Online Assessment',
  'Technical Interview',
  'Final Interview',
  'Offer',
  'Rejected',
];
const interviewStages: Status[] = ['Technical Interview', 'Final Interview'];
const ever = (app: Application, stages: Status[]) =>
  app.history.some((entry) => stages.includes(entry.status));
export const percent = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
export function analytics(apps: Application[], today: string) {
  const submitted = apps.filter((app) => ever(app, submittedStages));
  const responses = submitted.filter((app) => ever(app, responseStages)).length;
  const interviews = submitted.filter((app) => ever(app, interviewStages)).length;
  const offers = submitted.filter((app) => ever(app, ['Offer'])).length;
  const due = deadlines(apps, today);
  const upcoming = (stages: Status[]) =>
    due.filter(
      (app) =>
        stages.includes(app.status) &&
        daysUntil(app.deadline, today) >= 0 &&
        daysUntil(app.deadline, today) <= 7,
    ).length;
  const weeks = new Map<string, number>();
  submitted.forEach((app) => {
    const week = weekStart(app.applicationDate);
    weeks.set(week, (weeks.get(week) ?? 0) + 1);
  });
  const pairs: [Status, Status][] = [
    ['Applied', 'Recruiter Screen'],
    ['Recruiter Screen', 'Technical Interview'],
    ['Technical Interview', 'Final Interview'],
    ['Final Interview', 'Offer'],
  ];
  return {
    total: apps.length,
    active: apps.filter(active).length,
    assessments: upcoming(['Online Assessment']),
    interviewsUpcoming: upcoming(interviewStages),
    followups: apps.filter(
      (app) =>
        active(app) &&
        (/follow[ -]?up/i.test(app.nextAction) ||
          app.prep.some((task) => !task.done && /follow[ -]?up/i.test(task.text))),
    ).length,
    offers: apps.filter((app) => app.status === 'Offer').length,
    rejections: apps.filter((app) => app.status === 'Rejected').length,
    overdue: due.filter((app) => daysUntil(app.deadline, today) < 0).length,
    submitted: submitted.length,
    responses,
    interviews,
    offersEver: offers,
    responseRate: percent(responses, submitted.length),
    interviewRate: percent(interviews, submitted.length),
    offerRate: percent(offers, submitted.length),
    statusCounts: statuses.map((label) => ({
      label,
      count: apps.filter((app) => app.status === label).length,
    })),
    roleCounts: categories.map((label) => ({
      label,
      count: apps.filter((app) => app.category === label).length,
    })),
    weekly: [...weeks.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, count]) => ({ label, count })),
    incomplete: apps.filter((app) => !app.historyComplete).length,
    conversions: pairs.map(([from, to]) => {
      const cohort = apps.filter((app) => ever(app, [from]));
      const converted = cohort.filter((app) => {
        const i = app.history.findIndex((entry) => entry.status === from);
        return app.history.slice(i + 1).some((entry) => entry.status === to);
      }).length;
      return {
        from,
        to,
        denominator: cohort.length,
        converted,
        rate: percent(converted, cohort.length),
      };
    }),
  };
}
