import { expect, test, type Page } from '@playwright/test';

const updates = (page: Page) => page.getByRole('region', { name: 'What changed in the game' });
const players = (page: Page) => page.getByRole('region', { name: 'Top players' });

test('shows four updates that open the official post in a new tab', async ({ page }) => {
  await page.goto('/');
  const links = updates(page).getByRole('link');
  await expect(links).toHaveCount(4);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/(steamstore-a\.akamaihd\.net|steamcommunity\.com|store\.steampowered\.com)\//);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveText(/^\d{1,2} [A-Z][a-z]+( \d{4})?\S/);
  }
});

test('switches the top players between regions with the keyboard', async ({ page }) => {
  await page.goto('/');
  const rows = players(page).getByRole('listitem');
  const europe = players(page).getByRole('button', { name: 'Europe' });
  const asia = players(page).getByRole('button', { name: 'Asia' });
  await expect(rows).toHaveCount(5);
  await expect(europe).toHaveAttribute('aria-pressed', 'true');
  const before = await rows.allTextContents();

  await expect(async () => {
    await asia.press('Enter');
    await expect(asia).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
  }).toPass();
  await expect(rows).toHaveCount(5);
  expect(await rows.allTextContents()).not.toEqual(before);

  await europe.press('Enter');
  await expect(rows).toHaveText(before);
});

test('both lists start and end at the same height side by side', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const left = await updates(page).getByRole('list').boundingBox();
  const right = await players(page).getByRole('list').boundingBox();
  if (!left || !right) throw new Error('A list is not visible');
  expect(Math.abs(left.y - right.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(left.y + left.height - right.y - right.height)).toBeLessThanOrEqual(2);
});

test('stacks on a phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const left = await updates(page).boundingBox();
  const right = await players(page).boundingBox();
  if (!left || !right) throw new Error('A list is not visible');
  expect(right.y).toBeGreaterThan(left.y + left.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
