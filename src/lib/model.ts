import { z } from 'zod';

export const statuses = [
  'Saved',
  'Applied',
  'Recruiter Screen',
  'Online Assessment',
  'Technical Interview',
  'Final Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
] as const;
export const categories = ['SWE', 'AI/ML', 'Data Science', 'Other'] as const;
export const interests = ['High', 'Medium', 'Low'] as const;
export type Status = (typeof statuses)[number];
export const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number(value.slice(0, 4)) >= 1900 &&
  Number(value.slice(0, 4)) <= 2200 &&
  Number.isFinite(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const date = z.string().refine(isDate, 'Use a valid calendar date between 1900 and 2200.');
const optionalDate = z.union([z.literal(''), date]);
const shortText = z.string().trim().max(300);
const timestamp = z.string().datetime({ offset: true });
export const applicationSchema = z
  .object({
    id: z.string().min(1).max(100),
    company: shortText.min(1, 'Company is required.'),
    title: shortText.min(1, 'Job title is required.'),
    category: z.enum(categories),
    url: z
      .string()
      .trim()
      .max(2000)
      .refine(
        (value) =>
          !value ||
          (() => {
            try {
              return ['https:', 'http:'].includes(new URL(value).protocol);
            } catch {
              return false;
            }
          })(),
        'Use an http:// or https:// job URL.',
      ),
    location: shortText,
    applicationDate: date,
    status: z.enum(statuses),
    salary: shortText,
    interest: z.enum(interests),
    nextAction: shortText,
    deadline: optionalDate,
    notes: z.string().max(20000),
    history: z
      .array(z.object({ status: z.enum(statuses), at: timestamp }))
      .min(1)
      .max(1000),
    historyComplete: z.boolean(),
    prep: z
      .array(
        z.object({
          id: z.string().min(1).max(100),
          text: z.string().trim().min(1).max(300),
          done: z.boolean(),
        }),
      )
      .max(200),
    demo: z.boolean(),
  })
  .superRefine((app, ctx) => {
    if (app.history.at(-1)?.status !== app.status)
      ctx.addIssue({
        code: 'custom',
        path: ['history'],
        message: 'The last history entry must match the current status.',
      });
    if (
      app.history.some(
        (entry, i) => i > 0 && Date.parse(entry.at) < Date.parse(app.history[i - 1].at),
      )
    )
      ctx.addIssue({
        code: 'custom',
        path: ['history'],
        message: 'History timestamps must be chronological.',
      });
    if (new Set(app.prep.map((task) => task.id)).size !== app.prep.length)
      ctx.addIssue({
        code: 'custom',
        path: ['prep'],
        message: 'Preparation task IDs must be unique.',
      });
    if (app.deadline && !app.nextAction)
      ctx.addIssue({
        code: 'custom',
        path: ['nextAction'],
        message: 'Describe the next action for this deadline.',
      });
  });
export type Application = z.infer<typeof applicationSchema>;
export const defaultPrep = [
  'Review the job description',
  'Research the company',
  'Practice data structures and algorithms',
  'Prepare behavioral answers',
  'Review technical concepts',
  'Complete a mock interview',
  'Send a recruiter follow-up',
];
export function newApplication(today: string): Application {
  return {
    id: crypto.randomUUID(),
    company: '',
    title: '',
    category: 'SWE',
    url: '',
    location: '',
    applicationDate: today,
    status: 'Saved',
    salary: '',
    interest: 'Medium',
    nextAction: '',
    deadline: '',
    notes: '',
    history: [{ status: 'Saved', at: new Date().toISOString() }],
    historyComplete: true,
    prep: defaultPrep.map((text) => ({ id: crypto.randomUUID(), text, done: false })),
    demo: false,
  };
}
export function transition(
  app: Application,
  status: Status,
  at = new Date().toISOString(),
): Application {
  if (app.status === status) return app;
  const result = { ...app, status, history: [...app.history, { status, at }] };
  return applicationSchema.parse(result);
}
export function validateApplications(value: unknown): Application[] {
  return z
    .array(applicationSchema)
    .max(5000, 'A maximum of 5,000 records is supported.')
    .parse(value);
}
export function explainError(error: unknown): string {
  if (error instanceof z.ZodError)
    return error.issues
      .slice(0, 4)
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join(' ');
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
export const identity = (app: Application) =>
  [app.company, app.title, app.location].map((s) => s.trim().toLocaleLowerCase()).join('\u0000');
export function mergeApplications(
  existing: Application[],
  incoming: Application[],
): { applications: Application[]; skipped: number } {
  const ids = new Set(existing.map((app) => app.id));
  const keys = new Set(existing.map(identity));
  const applications = [...existing];
  let skipped = 0;
  for (const app of incoming) {
    if (ids.has(app.id) || keys.has(identity(app))) {
      skipped++;
      continue;
    }
    applications.push(app);
    ids.add(app.id);
    keys.add(identity(app));
  }
  return { applications: validateApplications(applications), skipped };
}
