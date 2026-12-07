import { test, expect, type Page } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on('pageerror', (error) => list.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().includes('dsc190-final-project'))
      list.push(`${response.status()} ${response.url()}`);
  });
  await page.goto('app/');
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page), 'No browser errors or failed application assets').toEqual([]);
});
async function demo(page: Page) {
  await page.getByRole('button', { name: 'Load demo data', exact: true }).click();
  await expect(page.getByTestId('metric-Total applications')).toHaveText('18');
}
async function nav(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name, exact: true })
    .click();
}
async function create(page: Page, company = 'Test Company') {
  await page.getByRole('button', { name: 'Add application', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Company *', { exact: true }).fill(company);
  await dialog.getByLabel('Job title *', { exact: true }).fill('Software Engineer');
  await dialog.getByRole('button', { name: 'Save application', exact: true }).click();
  await expect(dialog).not.toBeVisible();
}
test('demo, analytics, filtering, pipeline and persistent status changes', async ({ page }) => {
  await demo(page);
  await expect(page.getByTestId('metric-Active applications')).toHaveText('14');
  await expect(page.getByTestId('metric-Offers')).toHaveText('1');
  await expect(page.getByTestId('metric-Overdue tasks')).toHaveText('2');
  await nav(page, 'Applications');
  await page.getByLabel('Search applications').fill('northstar');
  await expect(page.getByRole('button', { name: 'Northstar Labs', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Role filter', exact: true }).selectOption('SWE');
  await expect(page.getByText('No matching applications')).toBeVisible();
  await page.getByRole('combobox', { name: 'Role filter', exact: true }).selectOption('AI/ML');
  await page.getByLabel('Priority filter').selectOption('High');
  await page.getByLabel('Status filter').selectOption('Technical Interview');
  await nav(page, 'Pipeline');
  await page.getByLabel('Status for Northstar Labs').selectOption('Offer');
  await page.getByLabel('Status filter').selectOption('');
  await expect(page.getByLabel('Status for Northstar Labs')).toHaveValue('Offer');
  await page.reload();
  await expect(page.getByLabel('Status for Northstar Labs')).toHaveValue('Offer');
  await nav(page, 'Dashboard');
  await expect(page.getByTestId('metric-Offers')).toHaveText('2');
});
test('create, edit, preparation, history, persistence and confirmed deletion', async ({ page }) => {
  await create(page);
  await nav(page, 'Applications');
  await page.getByRole('button', { name: 'Test Company', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Application status').selectOption('Applied');
  await dialog.getByLabel('Next action', { exact: true }).fill('Recruiter follow-up');
  await dialog.getByLabel('Next action deadline').fill('2026-12-10');
  await dialog.getByLabel('Review the job description', { exact: true }).check();
  await dialog.getByLabel('Custom preparation task').fill('Practice graph algorithms');
  await dialog.getByRole('button', { name: 'Add task', exact: true }).click();
  await dialog.getByLabel('Practice graph algorithms', { exact: true }).check();
  await dialog.getByRole('button', { name: 'Save application', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Test Company', exact: true }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Application status')).toHaveValue('Applied');
  await expect(dialog.getByLabel('Practice graph algorithms', { exact: true })).toBeChecked();
  await expect(dialog.getByText('2 / 8 completed')).toBeVisible();
  await dialog.getByText('Status history (2 events)').click();
  await expect(dialog.locator('.history li')).toHaveCount(2);
  page.once('dialog', (d) => d.dismiss());
  await dialog.getByRole('button', { name: 'Delete application', exact: true }).click();
  await expect(dialog).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await dialog.getByRole('button', { name: 'Delete application', exact: true }).click();
  await expect(page.getByText('Application deleted.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Test Company', exact: true })).toHaveCount(0);
});
test('JSON and CSV export/import, duplicates, malformed files and replacement confirmation', async ({
  page,
}) => {
  await demo(page);
  await nav(page, 'Data & backups');
  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  const jsonPath = await (await jsonDownload).path();
  const json = await readFile(jsonPath!);
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const csvPath = await (await csvDownload).path();
  const csv = await readFile(csvPath!);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Clear demo data', exact: true }).click();
  await page
    .getByLabel('Import file')
    .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: json });
  await expect(page.getByText(/18 incoming records/)).toBeVisible();
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(
    page.getByText('Import complete. 18 records in total; 0 duplicates skipped.'),
  ).toBeVisible();
  await page
    .getByLabel('Import file')
    .setInputFiles({ name: 'backup.csv', mimeType: 'text/csv', buffer: csv });
  await expect(page.getByText(/18 duplicates skipped · 18 total/)).toBeVisible();
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await page.getByLabel('Import file').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{bad'),
  });
  await expect(page.getByRole('alert')).toContainText(
    'Import rejected. Your existing data is unchanged.',
  );
  await page.reload();
  await nav(page, 'Dashboard');
  await expect(page.getByTestId('metric-Total applications')).toHaveText('18');
  await nav(page, 'Data & backups');
  await page.getByLabel('Replace existing records (confirmation required)').check();
  await page.getByLabel('Import file').setInputFiles({
    name: 'empty.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":1,"applications":[]}'),
  });
  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.locator('.app-footer')).toContainText('18 records');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.locator('.app-footer')).toContainText('0 records');
  await page
    .getByLabel('Import file')
    .setInputFiles({ name: 'backup.csv', mimeType: 'text/csv', buffer: csv });
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.locator('.app-footer')).toContainText('18 records');
});
test('validation, duplicate detection and unsaved edit confirmation', async ({ page }) => {
  await create(page);
  await page.getByRole('button', { name: 'Add application', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Save application', exact: true }).click();
  expect(
    await dialog
      .getByLabel('Company *', { exact: true })
      .evaluate((el) => (el as HTMLInputElement).validity.valueMissing),
  ).toBe(true);
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Company *', { exact: true }).fill('Test Company');
  await dialog.getByLabel('Job title *', { exact: true }).fill('Software Engineer');
  await dialog.getByRole('button', { name: 'Save application', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('already exists');
  page.once('dialog', (d) => d.dismiss());
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).not.toBeVisible();
});
test('corrupt storage is preserved until an explicit reset', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('careertrack.v1', '{corrupt'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('has not been overwritten');
  await expect(page.getByRole('button', { name: 'Add application', exact: true })).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem('careertrack.v1'))).toBe('{corrupt');
  await nav(page, 'Data & backups');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Reset all data', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add application', exact: true })).toBeEnabled();
});
test('cross-tab updates prevent stale overwrites', async ({ page, context }) => {
  await create(page);
  const second = await context.newPage();
  await second.goto('app/');
  await nav(page, 'Data & backups');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Reset all data', exact: true }).click();
  await expect(second.getByRole('alert')).toContainText('changed in another tab');
  await expect(second.getByRole('button', { name: 'Add application', exact: true })).toBeDisabled();
  await second.close();
});
test('demo clearing preserves personal records and keyboard navigation works', async ({ page }) => {
  await create(page, 'Personal record');
  await nav(page, 'Data & backups');
  await page.getByRole('button', { name: 'Load demo data', exact: true }).click();
  await expect(page.locator('.app-footer')).toContainText('19 records');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Clear demo data', exact: true }).click();
  await expect(page.locator('.app-footer')).toContainText('1 records');
  await nav(page, 'Applications');
  await expect(page.getByRole('button', { name: 'Personal record', exact: true })).toBeVisible();
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);
});
test('capture documentation screenshots from the working application', async ({
  page,
}, testInfo) => {
  test.skip(
    !process.env.CAPTURE_SCREENSHOTS || testInfo.project.name !== 'desktop',
    'Run npm run screenshots to refresh documentation images.',
  );
  await mkdir('public/screenshots', { recursive: true });
  await demo(page);
  await page.screenshot({ path: 'public/screenshots/dashboard.png', fullPage: true });
  await nav(page, 'Applications');
  await page.screenshot({ path: 'public/screenshots/applications.png', fullPage: true });
  await nav(page, 'Pipeline');
  await page.screenshot({ path: 'public/screenshots/pipeline.png', fullPage: false });
  await nav(page, 'Deadlines');
  await page.getByText('Why this priority?', { exact: true }).first().click();
  await page.screenshot({ path: 'public/screenshots/deadlines.png', fullPage: false });
  await page.getByRole('button', { name: 'Northstar Labs', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByLabel('Custom preparation task', { exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'public/screenshots/preparation.png', fullPage: false });
});

test('storage quota errors preserve the saved record set', async ({ page }) => {
  await create(page, 'Existing record');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Add application', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Company *', { exact: true }).fill('Unsaved record');
  await dialog.getByLabel('Job title *', { exact: true }).fill('Engineer');
  await dialog.getByRole('button', { name: 'Save application', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('No changes were applied');
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('careertrack.v1')!).applications.length,
    ),
  ).toBe(1);
});
test('documentation images, internal links and responsive layout', async ({
  page,
  request,
}, testInfo) => {
  await demo(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  if (testInfo.project.name === 'mobile')
    await page.screenshot({ path: testInfo.outputPath('mobile-dashboard.png'), fullPage: true });
  await page.goto('./');
  await expect(
    page.getByRole('heading', { name: 'One workspace for your next career step.' }),
  ).toBeVisible();
  for (const url of await page
    .locator('img')
    .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src))) {
    const response = await request.get(url);
    expect(response.ok(), url).toBe(true);
    expect(response.headers()['content-type']).toContain('image/');
  }
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  if (testInfo.project.name === 'mobile')
    await page.screenshot({ path: testInfo.outputPath('mobile-guide.png'), fullPage: true });
  await page.getByRole('link', { name: 'Open CareerTrack', exact: true }).click();
  await expect(page.getByTestId('metric-Total applications')).toHaveText('18');
  await page.reload();
  await expect(page.getByTestId('metric-Total applications')).toHaveText('18');
});
