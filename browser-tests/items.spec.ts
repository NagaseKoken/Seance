import { expect, test, type Page } from '@playwright/test';

const panel = (page: Page, name: string) => page.getByRole('complementary', { name });
const search = (page: Page) => page.getByRole('searchbox', { name: /search items/i });
const item = (page: Page, name: string) => page.getByRole('main').getByRole('listitem').getByRole('link', { name, exact: true });

test('a player opens an item, reads it and closes it with Esc', async ({ page }) => {
  await page.goto('/items');
  await item(page, 'Healing Rite').click();
  await expect(page).toHaveURL('/items/healing-rite');
  const details = panel(page, 'Healing Rite');
  await expect(details.getByRole('heading', { name: 'Healing Rite' })).toBeVisible();
  await expect(details).toContainText('Slowly heals you or a teammate');
  await expect(details).toContainText('Press to use');
  await expect(details).toContainText('Win rate');

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/items');
  await expect(details).toBeHidden();
  await expect(item(page, 'Healing Rite')).toBeFocused();
});

test('search and filters stay when an item opens and closes', async ({ page }) => {
  await page.goto('/items');
  await search(page).fill('heal');
  await page.getByRole('button', { name: 'Vitality' }).click();
  await page.getByRole('button', { name: '6,400' }).click();
  await expect(item(page, 'Grit')).toBeHidden();
  const count = await page.getByRole('main').getByRole('status').innerText();

  await item(page, 'Leech').click();
  await expect(panel(page, 'Leech')).toBeVisible();
  await page.getByRole('link', { name: 'Close details' }).click();
  await expect(panel(page, 'Leech')).toBeHidden();

  await expect(search(page)).toHaveValue('heal');
  await expect(page.getByRole('button', { name: 'Vitality' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '6,400' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(count);
});

test('a direct link opens the item, and its parts lead to other items', async ({ page }) => {
  const response = await page.goto('/items/leech');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Leech | Séance');
  await panel(page, 'Leech').getByRole('link', { name: 'Spirit Lifesteal' }).click();
  await expect(page).toHaveURL('/items/spirit-lifesteal');
  await expect(panel(page, 'Spirit Lifesteal').getByRole('link', { name: 'Leech' })).toBeVisible();
});

test('an unknown item gives 404 and a way back', async ({ page }) => {
  const response = await page.goto('/items/no-such-item');
  expect(response?.status()).toBe(404);
  await panel(page, 'Item not found').getByRole('link', { name: 'Show all items' }).click();
  await expect(page).toHaveURL('/items');
  await expect(panel(page, 'Item not found')).toBeHidden();
});

test('a search with no result can be undone', async ({ page }) => {
  await page.goto('/items');
  await search(page).fill('zzzz');
  await expect(page.getByText('No items found')).toBeVisible();
  await page.getByRole('button', { name: 'Show all items' }).click();
  await expect(search(page)).toHaveValue('');
  await expect(item(page, 'Close Quarters')).toBeVisible();
});

test('Esc in the search clears it before it closes the item', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'the open item covers the search on a phone');
  await page.goto('/items/grit');
  await search(page).fill('shield');
  await search(page).press('Escape');
  await expect(search(page)).toHaveValue('');
  await expect(panel(page, 'Grit')).toBeVisible();
  await search(page).press('Escape');
  await expect(panel(page, 'Grit')).toBeHidden();
});

test('win rates sort by the column a player picks', async ({ page }) => {
  await page.goto('/items');
  await page.getByRole('button', { name: 'Win rates' }).click();
  await expect(page.getByText('Last 14 days')).toBeVisible();
  const rows = page.getByRole('main').getByRole('listitem').getByRole('link');
  const winRates = async () =>
    (await rows.evaluateAll((links) => links.map((link) => link.getAttribute('aria-label') ?? ''))).map((label) =>
      Number(/win rate ([\d.]+)%/.exec(label)?.[1]),
    );
  const highestFirst = await winRates();
  expect(highestFirst.length).toBeGreaterThan(100);
  expect(highestFirst).toEqual(highestFirst.toSorted((a, b) => b - a));
  await page.getByRole('button', { name: /^Win rate,/ }).click();
  const lowestFirst = await winRates();
  expect(lowestFirst).toEqual(lowestFirst.toSorted((a, b) => a - b));
  await page.getByRole('button', { name: 'Name' }).click();
  await expect(rows.first()).toHaveAccessibleName(/^Active Reload/);
});

for (const path of ['/items', '/items/sharpshooter']) {
  test(`no sideways scroll on ${path}`, async ({ page }) => {
    await page.goto(path);
    const extra = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await extra()).toBeLessThanOrEqual(0);
    if (path === '/items') {
      await page.getByRole('button', { name: 'Win rates' }).click();
      await expect(page.getByText('Last 14 days')).toBeVisible();
      expect(await extra()).toBeLessThanOrEqual(0);
    }
  });
}
