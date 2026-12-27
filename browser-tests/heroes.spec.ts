import { expect, test, type Page } from '@playwright/test';

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const search = (page: Page) => page.getByRole('textbox', { name: 'Find a hero' });
const rows = (page: Page) => page.getByRole('row').filter({ has: page.getByRole('link') });
const extraWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

test('opens a hero from the tier list, and Back returns to the same place', async ({ page }) => {
  await page.goto('/heroes');
  const last = page.getByRole('main').getByRole('region').last().getByRole('link').last();
  const address = await last.getAttribute('href');
  if (!address) throw new Error('The last hero has no address');
  await last.hover();
  const before = await scrolled(page);
  expect(before).toBeGreaterThan(0);

  await last.click();
  await expect(page).toHaveURL(address);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect.poll(() => scrolled(page)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL('/heroes');
  await expect(last).toBeInViewport();
  expect(Math.abs((await scrolled(page)) - before)).toBeLessThanOrEqual(2);
});

test('keeps the table, the search and the sorting after a visit to many heroes', async ({ page }) => {
  await page.goto('/heroes');
  await page.getByRole('button', { name: 'Table' }).click();
  await page.getByRole('button', { name: 'Hero', exact: true }).click();
  await search(page).fill('vi');
  const names = ['Kelvin', 'Victor', 'Vindicta', 'Violet', 'Viscous'];
  await expect(rows(page).getByRole('link')).toHaveText(names);

  await rows(page).getByRole('link', { name: 'Vindicta' }).click();
  await expect(title(page, 'Vindicta')).toBeVisible();
  const heroesSeen = 5;
  for (let seen = 1; seen < heroesSeen; seen += 1) {
    const opponent = page.getByRole('region', { name: 'Matchups' }).getByRole('link');
    const address = await opponent.getAttribute('href');
    if (!address) throw new Error('The opponent has no address');
    await opponent.click();
    await expect(page).toHaveURL(address);
    await expect.poll(() => scrolled(page)).toBe(0);
  }
  for (let seen = 0; seen < heroesSeen; seen += 1) await page.goBack();

  await expect(page).toHaveURL(/\/heroes\?/);
  await expect(search(page)).toHaveValue('vi');
  await expect(rows(page).getByRole('link')).toHaveText(names);
  await page.reload();
  await expect(rows(page).getByRole('link')).toHaveText(names);
});

test('searches with the keyboard: Esc clears the search, Enter opens the only match', async ({ page }) => {
  await page.goto('/heroes');
  await search(page).fill('nobody');
  await expect(page.getByText('No hero with that name')).toBeVisible();
  await search(page).press('Escape');
  await expect(search(page)).toHaveValue('');
  await expect(page).toHaveURL('/heroes');

  await search(page).pressSequentially('lash');
  await search(page).press('Enter');
  await expect(page).toHaveURL('/heroes/lash');
  await expect(title(page, 'Lash')).toBeVisible();
});

test('a direct link opens the hero, and an unknown hero leads back to the list', async ({ page }) => {
  const known = await page.goto('/heroes/lady-geist');
  expect(known?.status()).toBe(200);
  await expect(title(page, 'Lady Geist')).toBeVisible();
  await expect(page).toHaveTitle(/Lady Geist/);

  const unknown = await page.goto('/heroes/nobody');
  expect(unknown?.status()).toBe(404);
  await expect(title(page, 'Hero not found')).toBeVisible();
  await page.getByRole('link', { name: 'See all heroes' }).click();
  await expect(page).toHaveURL('/heroes');
});

test('never scrolls sideways', async ({ page }) => {
  await page.goto('/heroes');
  expect(await extraWidth(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Table' }).click();
  await expect(page.getByRole('table')).toBeVisible();
  expect(await extraWidth(page)).toBeLessThanOrEqual(0);
  for (const slug of ['haze', 'the-doorman', 'deadman-danny']) {
    await page.goto(`/heroes/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await extraWidth(page)).toBeLessThanOrEqual(0);
  }
});

for (const { path, shown } of [
  { path: '/heroes?view=table', shown: 'table' },
  { path: '/heroes?find=haze', shown: 'one hero' },
]) {
  test(`${path} never shows the full tier list first`, async ({ page }) => {
    const heroes = page.getByRole('main').getByRole('link');
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/_next/static/**/*.js*', async (route) => {
      await released;
      await route.continue();
    });
    await page.goto(path, { waitUntil: 'commit' });
    await expect(page.getByRole('contentinfo')).toBeAttached();
    await expect(heroes).toHaveCount(0);
    release();
    if (shown === 'table') {
      await expect(rows(page).first()).toBeVisible();
      await expect(page.getByRole('main').getByRole('region')).toHaveCount(0);
    } else {
      await expect(heroes).toHaveText([/^Haze/]);
    }
  });
}

test('the plain page shows the tier list before any script has run', async ({ browser, page }) => {
  await page.goto('/heroes');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const early = await context.newPage();
  await early.goto(page.url());
  await expect(early.getByRole('main').getByRole('region', { name: 'S tier' }).getByRole('link').first()).toBeVisible();
  await context.close();
});

test('the table fits a screen of 320 pixels, whatever it is sorted by', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/heroes?view=table');
  for (const column of ['Hero', 'Tier', 'Wins', 'Picked']) {
    const header = page.getByRole('columnheader', { name: column });
    await header.getByRole('button').click();
    await expect(header).not.toHaveAttribute('aria-sort', 'none');
    const right = await page.getByRole('table').evaluate((table) => {
      const range = document.createRange();
      range.selectNodeContents(table);
      return Math.max(table.getBoundingClientRect().right, range.getBoundingClientRect().right);
    });
    expect(right, column).toBeLessThanOrEqual(320);
  }
});
