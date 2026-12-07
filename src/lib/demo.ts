import { newApplication, type Application, type Status, type categories } from './model';
import { addDays } from './dates';
const examples: [string, string, (typeof categories)[number], Status, number, string][] = [
  [
    'Northstar Labs',
    'Machine Learning Engineer',
    'AI/ML',
    'Technical Interview',
    1,
    'Practice model evaluation and system design',
  ],
  [
    'Cedar Systems',
    'Software Engineer',
    'SWE',
    'Online Assessment',
    -1,
    'Complete the coding assessment',
  ],
  [
    'Tidal Analytics',
    'Data Scientist',
    'Data Science',
    'Recruiter Screen',
    2,
    'Prepare for recruiter conversation',
  ],
  [
    'Juniper Robotics',
    'ML Platform Engineer',
    'AI/ML',
    'Final Interview',
    3,
    'Review the robotics system design brief',
  ],
  ['Orbit Software', 'Frontend Engineer', 'SWE', 'Applied', 0, 'Send recruiter follow-up'],
  ['Maple Health', 'Analytics Engineer', 'Data Science', 'Offer', 5, 'Review offer details'],
  [
    'Harbor Cloud',
    'Backend Engineer',
    'SWE',
    'Technical Interview',
    6,
    'Practice distributed systems questions',
  ],
  [
    'Lumen Research',
    'Research Engineer',
    'AI/ML',
    'Saved',
    8,
    'Tailor resume and submit application',
  ],
  ['Copper Finance', 'Data Analyst', 'Data Science', 'Rejected', -3, ''],
  ['Spruce Energy', 'Software Engineer', 'SWE', 'Applied', 7, 'Send recruiter follow-up'],
  ['Atlas Learning', 'Product Engineer', 'Other', 'Withdrawn', -2, ''],
  [
    'Meadow Networks',
    'Infrastructure Engineer',
    'SWE',
    'Online Assessment',
    4,
    'Complete networking assessment',
  ],
  ['Beacon Vision', 'Computer Vision Engineer', 'AI/ML', 'Applied', 10, 'Follow up on application'],
  ['Willow Insights', 'Data Scientist', 'Data Science', 'Saved', 12, 'Review job description'],
  [
    'Pebble Tools',
    'Developer Advocate',
    'Other',
    'Recruiter Screen',
    -2,
    'Reschedule recruiter conversation',
  ],
  ['Summit Compute', 'Systems Engineer', 'SWE', 'Rejected', -5, ''],
  ['Fern Intelligence', 'Applied ML Engineer', 'AI/ML', 'Applied', 14, 'Send recruiter follow-up'],
  ['River Studio', 'Software Engineer', 'SWE', 'Saved', 20, 'Prepare application materials'],
];
export function demoData(today: string): Application[] {
  return examples.map(([company, title, category, status, offset, nextAction], i) => {
    const applicationDate = addDays(today, -(40 - i * 2));
    const sequence: Status[] =
      status === 'Saved'
        ? ['Saved']
        : status === 'Applied'
          ? ['Applied']
          : status === 'Rejected'
            ? ['Applied', ...(i === 8 ? ['Recruiter Screen' as const] : []), 'Rejected']
            : status === 'Withdrawn'
              ? ['Applied', 'Withdrawn']
              : status === 'Online Assessment'
                ? ['Applied', 'Online Assessment']
                : [
                    'Applied',
                    'Recruiter Screen',
                    ...(['Technical Interview', 'Final Interview', 'Offer'].includes(status)
                      ? ['Technical Interview' as const]
                      : []),
                    ...(['Final Interview', 'Offer'].includes(status)
                      ? ['Final Interview' as const]
                      : []),
                    ...(status === 'Offer' ? ['Offer' as const] : []),
                  ];
    const base = newApplication(applicationDate);
    return {
      ...base,
      company,
      title,
      category,
      status,
      applicationDate,
      location: ['San Diego, CA', 'Remote', 'San Francisco, CA'][i % 3],
      interest: i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Low',
      salary: i === 5 ? '$105,000–$125,000' : '',
      nextAction,
      deadline: nextAction ? addDays(today, offset) : '',
      notes: 'Fictional application for demonstration. Replace with your own notes.',
      history: sequence.map((s, j) => ({
        status: s,
        at: `${addDays(applicationDate, j)}T12:00:00Z`,
      })),
      prep: base.prep.map((task, j) => ({ ...task, done: j < i % 6 })),
      demo: true,
    };
  });
}
