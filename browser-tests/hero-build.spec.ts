import { expect, test, type Page } from '@playwright/test';

const section = (page: Page) => page.getByRole('region', { name: 'Build', exact: true });
const phase = (page: Page, name: RegExp) => section(page).getByRole('region', { name });
const items = (page: Page, name: RegExp) => phase(page, name).getByRole('button', { name: /buy it/ });
const moreAbout = (page: Page) => section(page).getByRole('link', { name: /^More about/ });
const opened = (page: Page) => section(page).getByRole('button', { expanded: true });

const nameOf = async (page: Page, name: RegExp, index: number) =>
  ((await items(page, name).nth(index).textContent()) ?? '').replace(/^\d+% buy it/, '').trim();

test.beforeEach(async ({ page }) => {
  await page.goto('/heroes/victor');
});

test('shows three phases with the most bought items first, and which abilities to max', async ({ page }) => {
  await expect(section(page)).toContainText(/What high-rank players buy, from [\d,]+ games in the last 14 days/);
  for (const name of [/^Early/, /^Middle/, /^Late/]) {
    await expect(items(page, name)).toHaveCount(6);
    await expect(phase(page, name)).toContainText(/[\d,]+ souls for all 6/);
    const shares = (await items(page, name).allTextContents()).map((text) => Number(/^(\d+)%/.exec(text)?.[1]));
    expect(shares).toEqual(shares.toSorted((a, b) => b - a));
  }
  const order = section(page).getByRole('list').filter({ hasText: 'First' }).getByRole('listitem');
  await expect(order).toHaveText([/^First./, /^Second./, /^Third./]);
});

test('an item unfolds with its details and links to its page', async ({ page }) => {
  const name = await nameOf(page, /^Middle/, 1);
  await items(page, /^Middle/).nth(1).click();
  await expect(section(page).getByRole('heading', { name, exact: true })).toBeInViewport();
  await expect(section(page).getByText(/^Usually bought/)).toBeVisible();
  await expect(section(page).getByText(/^[\d,]+ souls$/)).toBeVisible();
  await expect(moreAbout(page)).toBeInViewport();
  await moreAbout(page).click();
  await expect(page).toHaveURL(/\/items\/[a-z0-9-]+$/);
  await expect(page.getByRole('complementary', { name, exact: true })).toBeVisible();
});

test('choosing another item swaps the details and keeps that item in view', async ({ page }) => {
  await items(page, /^Early/).nth(0).click();
  await expect(moreAbout(page)).toHaveAccessibleName(`More about ${await nameOf(page, /^Early/, 0)}`);
  for (const [name, index] of [[/^Early/, 1], [/^Middle/, 4], [/^Late/, 5]] as const) {
    const item = items(page, name).nth(index);
    await item.click();
    await expect(opened(page)).toHaveCount(1);
    await expect(moreAbout(page)).toHaveAccessibleName(`More about ${await nameOf(page, name, index)}`);
    await expect(item).toHaveAttribute('aria-expanded', 'true');
    await expect(item).toBeInViewport();
  }
  await opened(page).click();
  await expect(opened(page)).toHaveCount(0);
  await expect(moreAbout(page)).toHaveCount(0);
});

test('the keyboard opens an item, reaches its link, and Esc gives focus back', async ({ page }) => {
  const item = items(page, /^Late/).nth(2);
  await item.focus();
  await page.keyboard.press('Enter');
  await expect(moreAbout(page)).toBeVisible();
  await expect(item).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(section(page).getByRole('button', { name: 'Close details' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(moreAbout(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(moreAbout(page)).toHaveCount(0);
  await expect(item).toBeFocused();
});

test('the close button closes the details and gives focus back', async ({ page }) => {
  const item = items(page, /^Early/).nth(4);
  await item.click();
  await section(page).getByRole('button', { name: 'Close details' }).click();
  await expect(moreAbout(page)).toHaveCount(0);
  await expect(item).toBeFocused();
});

for (const slug of ['victor', 'the-doorman', 'nurse-harrow']) {
  test(`no sideways scroll on ${slug}, closed or open`, async ({ page }) => {
    await page.goto(`/heroes/${slug}`);
    const extra = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await extra()).toBeLessThanOrEqual(0);
    await items(page, /^Middle/).nth(2).click();
    await expect(moreAbout(page)).toBeVisible();
    expect(await extra()).toBeLessThanOrEqual(0);
  });
}
