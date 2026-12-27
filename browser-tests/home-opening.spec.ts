import { expect, test, type Page } from '@playwright/test';

const search = (page: Page) => page.getByRole('combobox', { name: 'Search a hero or item' });
const results = (page: Page) => page.getByRole('listbox', { name: 'Results' }).getByRole('option');
const bestHeroes = (page: Page) => page.getByRole('region', { name: 'Best heroes right now' });

test('shows the name of the site and the best heroes, each with a link to its page', async ({ page, viewport }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Séance' })).toBeVisible();

  const heroes = bestHeroes(page).getByRole('listitem').getByRole('link', { name: /\d+\.\d% wins$/ });
  const onPhone = viewport !== null && viewport.width < 860;
  await expect(heroes).toHaveCount(onPhone ? 4 : 8);

  const address = await heroes.first().getAttribute('href');
  if (!address) throw new Error('The best hero has no address');
  expect(address).toMatch(/^\/heroes\/[a-z0-9-]+$/);
  await heroes.first().click();
  await expect(page).toHaveURL(address);
});

test('leads to the list of all heroes', async ({ page }) => {
  await page.goto('/');
  await bestHeroes(page).getByRole('link', { name: /^All \d+ heroes$/ }).click();
  await expect(page).toHaveURL('/heroes');
});

test('finds heroes and items while typing, and opens the one that is clicked', async ({ page }) => {
  await page.goto('/');
  await search(page).fill('mo krill');
  await expect(results(page)).toHaveText([/^Mo & Krill\s*Hero/]);

  await search(page).fill('hunters aura');
  await expect(results(page)).toHaveText([/^Hunter's Aura\s*Item, 3,200 souls$/]);
  await results(page).first().click();
  await expect(page).toHaveURL('/items/hunters-aura');
});

test('opens the first result with Enter', async ({ page }) => {
  await page.goto('/');
  await search(page).fill('vindicta');
  await search(page).press('Enter');
  await expect(page).toHaveURL('/heroes/vindicta');
});

test('moves through the results with the arrows and opens the highlighted one', async ({ page }) => {
  await page.goto('/');
  await search(page).fill('vi');
  const highlighted = page.getByRole('option', { selected: true });
  await expect(highlighted).toHaveCount(0);

  await search(page).press('ArrowUp');
  await expect(results(page).last()).toHaveAttribute('aria-selected', 'true');
  await search(page).press('ArrowDown');
  await expect(results(page).first()).toHaveAttribute('aria-selected', 'true');
  await search(page).press('ArrowDown');
  await expect(highlighted).toHaveCount(1);
  await expect(results(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(search(page)).toBeFocused();

  const [id, address] = await Promise.all([highlighted.getAttribute('id'), highlighted.getAttribute('href')]);
  if (!id || !address) throw new Error('The highlighted result has no id or address');
  await expect(search(page)).toHaveAttribute('aria-activedescendant', id);
  await search(page).press('Enter');
  await expect(page).toHaveURL(address);
});

test('closes the results with Escape, with Tab and with a click outside', async ({ page }) => {
  await page.goto('/');
  await search(page).fill('vi');
  await expect(results(page).first()).toBeVisible();
  await search(page).press('Escape');
  await expect(results(page)).toHaveCount(0);
  await expect(search(page)).toHaveValue('vi');

  await search(page).press('ArrowDown');
  await expect(results(page).first()).toBeVisible();
  await search(page).press('Tab');
  await expect(results(page)).toHaveCount(0);

  await search(page).click();
  await expect(results(page).first()).toBeVisible();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(results(page)).toHaveCount(0);
});

test('says what to do when nothing is found', async ({ page }) => {
  await page.goto('/');
  await search(page).fill('gandalf');
  await expect(page.getByRole('status').filter({ hasText: 'Nothing found for “gandalf”' })).toContainText('Check the spelling');
  await expect(search(page)).toHaveAttribute('aria-expanded', 'false');
});

test('stands still for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(bestHeroes(page)).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('never scrolls sideways, also with the results open', async ({ page }) => {
  const extraWidth = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.goto('/');
  expect(await extraWidth()).toBeLessThanOrEqual(0);
  await search(page).fill('spirit');
  await expect(results(page).first()).toBeVisible();
  expect(await extraWidth()).toBeLessThanOrEqual(0);
});
