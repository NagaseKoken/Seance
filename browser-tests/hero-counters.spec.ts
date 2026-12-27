import { expect, test, type Locator, type Page } from '@playwright/test';

const section = (page: Page) => page.getByRole('region', { name: 'Beat Haze' });
const choices = (page: Page) => section(page).getByRole('group', { name: 'Items that win more often against Haze' }).getByRole('button');

async function read(choice: Locator) {
  const name = await choice.getByRole('strong').textContent();
  const wins = /\+\d+\.\d/.exec((await choice.textContent()) ?? '')?.[0];
  if (!name || !wins) throw new Error('An item is missing its name or its number');
  return { name, wins };
}

async function expectChosen(page: Page, choice: Locator) {
  const { name, wins } = await read(choice);
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await expect(section(page).getByRole('button', { pressed: true })).toHaveCount(1);
  await expect(section(page).getByText(wins, { exact: true })).toBeVisible();
  await expect(section(page).getByText(`more wins in every 100 games with ${name}`)).toBeVisible();
  await expect(section(page).getByRole('link', { name: `More about ${name}` })).toBeVisible();
}

test('starts with the strongest item, and a click chooses another', async ({ page }) => {
  await page.goto('/heroes/haze');
  await expectChosen(page, choices(page).first());
  await choices(page).last().click();
  await expectChosen(page, choices(page).last());
});

test('chooses an item with the keyboard', async ({ page }) => {
  await page.goto('/heroes/haze');
  await choices(page).first().focus();
  await page.keyboard.press('Tab');
  await expect(choices(page).nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expectChosen(page, choices(page).nth(1));
});

test('the link opens the chosen item', async ({ page }) => {
  await page.goto('/heroes/haze');
  await choices(page).nth(1).click();
  const { name } = await read(choices(page).nth(1));
  await section(page).getByRole('link', { name: `More about ${name}` }).click();
  await expect(page).toHaveURL(/\/items\/[a-z0-9-]+$/);
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
});

test('ends with a way to all heroes', async ({ page }) => {
  await page.goto('/heroes/haze');
  await section(page).getByRole('link', { name: 'All heroes' }).click();
  await expect(page).toHaveURL('/heroes');
});

test('shows a heading and a way on for every kind of hero', async ({ page }) => {
  for (const { slug, name } of [
    { slug: 'kelvin', name: 'Kelvin' },
    { slug: 'grey-talon', name: 'Grey Talon' },
    { slug: 'the-doorman', name: 'The Doorman' },
  ]) {
    await page.goto(`/heroes/${slug}`);
    const beat = page.getByRole('region', { name: `Beat ${name}` });
    await expect(beat.getByRole('heading', { name: `Beat ${name}` })).toBeVisible();
    await expect(beat.getByRole('link', { name: 'All heroes' })).toBeVisible();
  }
});

test('never scrolls sideways', async ({ page }) => {
  for (const width of [375, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/heroes/deadman-danny');
    await page.locator('#beat').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});
