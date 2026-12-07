# CareerTrack

CareerTrack is a browser-based job application and interview preparation dashboard for students and new graduates. It brings application history, next actions, deadlines, and preparation into one workspace. A deterministic priority queue and history-based analytics help answer two practical questions: what should I work on next, and how is my search progressing?

- [Open CareerTrack](https://nhdoan0412.github.io/dsc190-final-project/app/)
- [Project guide and screenshots](https://nhdoan0412.github.io/dsc190-final-project/)

## Using CareerTrack

Open the app and choose **Load demo data** to explore 18 fictional applications. Dates are relative to the day the demo is loaded. Demo loading merges with existing records and never replaces them. **Data & backups → Clear demo data** removes only records marked as demo, including any edits to those records.

To start your own search:

1. Choose **Add application**. Enter the company, role, application date, category, status, interest, and any notes or posting URL.
2. Add a concrete next action and optional calendar deadline. For example, “Complete coding assessment” due tomorrow.
3. Open **Deadlines** for a ranked action list. Expand **Why this priority?** to see the score breakdown.
4. Open a company in the table, pipeline, dashboard, or deadline queue to edit details, check preparation tasks, and add custom tasks. Choose **Save application** to persist edits.
5. Change status in the details form or directly on a pipeline card. Each actual change appends a timestamped event; selecting the same status does not add an event.
6. Use **Dashboard** to review the current pipeline, weekly activity, outcomes, and historical response/interview/offer rates.
7. Export JSON from **Data & backups** regularly.

The table and pipeline share search, status, role, and interest filters. Sort by calculated priority, earliest deadline, or newest application date. The priority filter uses your High/Medium/Low interest level; the priority sort uses the full computed score. Records without deadlines sort last in deadline order. Navigation uses URL fragments so refreshing a view works on GitHub Pages.

Saved roles can use their saved date initially; update the application date when you submit. For analytics, application date means the date you actually submitted. Deleting an application or resetting data requires confirmation. Closing an edited form prompts before discarding changes.

## Priority scoring

**Score = deadline urgency + application stage + interest.** The maximum is 100.

| Deadline relative to today's local calendar date | Points |
| ------------------------------------------------ | -----: |
| Overdue                                          |     60 |
| Today                                            |     50 |
| In 1–2 days                                      |     40 |
| In 3–7 days                                      |     25 |
| In 8–14 days                                     |     10 |
| Later, or no deadline                            |      0 |

| Stage               | Points |
| ------------------- | -----: |
| Saved               |      0 |
| Applied             |      5 |
| Recruiter Screen    |     10 |
| Online Assessment   |     15 |
| Technical Interview |     20 |
| Final Interview     |     25 |
| Offer               |     20 |

Interest adds **High: 15**, **Medium: 8**, or **Low: 0**. Rejected and withdrawn records always score zero and never enter the deadline queue. Offers remain eligible because an offer decision may have a deadline. “Active applications” on the dashboard excludes offers, rejected records, and withdrawn records.

For example, a high-interest technical interview tomorrow scores **40 + 20 + 15 = 75**. An overdue assessment with medium interest scores **60 + 15 + 8 = 83**.

Records without deadlines retain stage and interest points in the application views but do not enter the deadline queue. Queue ties use the earlier deadline, then company name. Application-view priority ties use company name. Priority is a transparent planning aid, not a prediction of hiring success.

Dates are stored as `YYYY-MM-DD` calendar dates. Date arithmetic uses UTC day numbers, while “today” comes from the user's local calendar; daylight-saving changes do not shift deadlines. Status event timestamps are ISO instants and displayed in local time. Scores refresh at least once per minute while the page is open.

## Analytics definitions

A **submitted application** has a recorded Applied, Recruiter Screen, Online Assessment, Technical Interview, Final Interview, Offer, or Rejected event. Advanced stages imply a submission but do not imply any missing intermediate stage. Saved-only and withdrawn-only histories do not enter the denominator.

| Metric                                   | Numerator                                                                                             | Denominator                        |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Response rate                            | Unique submitted records with a recorded recruiter screen, assessment, interview, offer, or rejection | Submitted records                  |
| Interview rate                           | Unique submitted records with a technical or final interview event                                    | Submitted records                  |
| Offer rate                               | Unique submitted records with an offer event                                                          | Submitted records                  |
| Observed source → destination conversion | Records with a destination event after a recorded source event                                        | All records with that source event |

A rejection counts as a response; the response rate is not a positive-response rate. Historical interviews and offers still count after a later rejection or withdrawal. Rates show a dash when the denominator is zero. Percentages round to the nearest whole number.

Pipeline, role groups, and outcomes use current records and statuses. Weekly activity groups submitted records by their application date into Monday-starting weeks; zero-activity weeks are omitted. Upcoming assessments/interviews have a deadline from today through seven days ahead, inclusive, and the corresponding current status. Pending follow-ups count active applications with a follow-up in the next action or an unfinished preparation task containing “follow-up,” “follow up,” or “followup.” Overdue tasks count eligible next-action deadlines before today, including offer decisions.

Conversions use observed event order, never just current statuses. Skipped stages do not count as conversions through those stages. Records created directly at an advanced stage and CSV imports without history are flagged as having incomplete earlier history. These metrics describe recorded data, not a complete or statistically causal recruiting funnel. Editing the application date changes its weekly activity bucket.

## Storage, backups, and imports

All application records stay in **localStorage**, under `careertrack.v1`. The app has no backend, account, external API, tracking, or data synchronization. Its hosting provider serves static assets; CareerTrack does not send application records to it. Opening a job posting follows an external link chosen by the user.

Storage belongs to this browser profile and origin. Clearing site data, private browsing, changing browsers/devices, or a browser storage eviction can remove access to records. JSON export is the recommended backup. Storage failures are surfaced, and a failed save does not update the visible data. A changed record set in another tab locks writes until reload to prevent stale overwrites. Corrupt saved data is preserved and can be downloaded for recovery before an explicit reset.

### JSON

Exports have the envelope `{ "version": 1, "applications": [...] }`. They preserve every supported field, status history, preparation tasks, and demo flags. Only version 1 is currently supported. Files are validated in full before an import preview is shown.

### CSV

Choose **Export CSV** for a complete template. Headers are case-sensitive. `company` and `title` are required; supported columns are:

```text
id,company,title,category,url,location,applicationDate,status,salary,interest,nextAction,deadline,notes,history,historyComplete,prep,demo
```

Minimal example:

```csv
company,title,category,status,location,nextAction,deadline
Example Labs,Software Engineer,SWE,Applied,Remote,Send follow-up,2026-12-10
```

Missing optional columns receive defaults: a new ID, SWE category, Saved status, Medium interest, today's application date, default preparation tasks, and empty optional text. If history is absent, the current status becomes a single timestamped event and earlier history is marked incomplete. Omitted `demo` defaults to false. Use empty strings for optional text, but omit columns such as category or applicationDate to use their defaults instead of providing invalid empty values.

Full CSV exports encode `history` and `prep` as JSON cells and booleans as `true`/`false`. Quoted commas, double quotes, Unicode, and multiline notes are supported. Formula-leading exported cells are prefixed with an apostrophe to avoid spreadsheet formula execution; CareerTrack removes that protection on re-import. Exported CSV is lossless, though spreadsheet editors may alter dates or cell values if opened and resaved.

### Import policy

Imports support **merge** (default) or **replace** (requires confirmation). The first record wins: duplicates match either ID or normalized company + job title + location, ignoring case and surrounding whitespace. Duplicates within an import are also skipped, with counts shown in the preview. Records are never silently updated by imports. To track separate openings with identical titles and locations, distinguish their job titles, for example with a requisition ID.

Malformed files, invalid enum values, invalid dates, unsafe URL schemes, inconsistent histories, and invalid checklist items are rejected before storage changes. A deadline requires a next action. Files are limited to 5 MB; datasets to 5,000 records; checklists to 200 tasks; histories to 1,000 events per record. Browser quota may be lower. Failed imports preserve existing valid data.

## Local development

Requires Node.js 24 and npm. From the project root:

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/dsc190-final-project/app/`. The project guide is at the repository base path. No environment variables, API keys, database, or server application are needed.

```bash
npm run lint
npm run typecheck
npm test
npm run build
PLAYWRIGHT_BROWSERS_PATH=./work/browsers npx playwright install chromium
npm run test:e2e
```

If you prefer an already installed Google Chrome, run `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` instead of installing Chromium. The same override works with `npm run screenshots`.

End-to-end tests start **Vite preview against the production `dist` build**, using the exact GitHub Pages repository subpath. They run on desktop and mobile Chromium. Run `npm run build` before browser tests; `npm run check` runs all checks including the build in order. Playwright downloads and temporary artifacts are ignored by Git.

To refresh the real documentation images after building:

```bash
npm run screenshots
npm run build
```

Screenshots are captured from synthetic demo records in `public/screenshots/`. Browser tests check console errors, failed application assets, persistence, CRUD, history, preparation, filters, status changes, import/export, malformed files, confirmation behavior, corrupt storage, and cross-tab conflict protection. Unit tests cover calendar arithmetic, priority boundaries, historical analytics, filtering, schema validation, duplicate handling, and data round trips.

## Architecture

- `src/lib/model.ts`: Zod schema, data types, actual status transitions, and duplicate policy.
- `src/lib/dates.ts`, `priority.ts`, `analytics.ts`, `filter.ts`: pure business functions independent of React and storage.
- `src/lib/storage.ts`, `portability.ts`: validated browser persistence and portable JSON/CSV formats.
- `src/lib/demo.ts`: fictional applications generated relative to a supplied date.
- `src/components/`: application form, charts, dashboard, table/pipeline, deadline list, and import/export controls.
- `src/App.tsx`: shared application state, navigation, and explicit save/reset operations.
- `index.html`: static documentation page; `app/index.html`: React app entry.
- `tests/` and `e2e/`: unit and production browser tests.

React and TypeScript provide the UI, Vite builds both entry points, and lightweight CSS provides responsive layouts and chart bars. No charting service or remote fonts are required. Each view derives from the same record array, so edits stay consistent across views. Validation is shared between forms, storage, and imports. Import preview computes the entire proposed dataset before an atomic localStorage write.

## Deployment

The GitHub Actions workflow in `.github/workflows/pages.yml` installs locked dependencies, runs linting, type checks, unit tests, the production build, and desktop/mobile browser tests. A successful push to `main` then deploys `dist` to GitHub Pages. Pull requests run verification without deployment.

In repository **Settings → Pages**, the build source must be **GitHub Actions**. Vite's base is `/dsc190-final-project/`; the documentation is at that base and the app at `app/`. Fragment navigation avoids deep-route 404s. If the repository name changes, update the Vite base, test base URL, and public links together.

To test the deployed application with isolated synthetic browser data:

```bash
CAREERTRACK_BASE_URL=https://nhdoan0412.github.io/dsc190-final-project/ npm run test:e2e
```

## Limitations

There is no cloud sync, encryption, email integration, automatic job scraping, notification service, or cross-device access. Other users of the same browser profile can access its records. Salary is descriptive text, not normalized compensation data. Each application has one next action and deadline; preparation tasks have completion flags but no independent deadlines. Earlier unrecorded status events cannot be reconstructed. The priority formula is intentionally fixed and transparent. The pipeline scrolls horizontally on smaller screens. Browser automation covers Chromium desktop/mobile emulation, not every browser engine.

For the course submission, keep the repository public and GitHub Pages enabled until final grades have been submitted. Upload only `submission.txt` to Gradescope after its URLs have been verified.
