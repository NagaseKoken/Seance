import { expect, test, type Page } from '@playwright/test';

const stage = (page: Page) => page.getByRole('region', { name: 'The fight' });
const attack = (page: Page) => page.getByRole('region', { name: 'Your attack' });
const steps = (page: Page) => attack(page).locator('button[aria-expanded]');
const mine = (page: Page) => page.getByRole('region', { name: /^You: / });
const picker = (page: Page) => page.getByRole('dialog');
const total = async (page: Page) => Number((await stage(page).getByRole('strong').first().innerText()).replaceAll(',', ''));
const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function chooseHero(page: Page, { button, name }: { button: RegExp; name: string }) {
  await stage(page).getByRole('button', { name: button }).click();
  await picker(page).getByRole('button', { name, exact: true }).click();
  await expect(picker(page)).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/calculator');
});

test('opens with a fight and its damage', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: 'Damage calculator' })).toBeVisible();
  expect(await total(page)).toBeGreaterThan(0);
  await expect(page.getByRole('region', { name: 'Every hero' }).getByRole('button', { name: /dies|is left with/ })).not.toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Calculator' })).toHaveAttribute('aria-current', 'page');
});

test('either hero can be changed, and the sides can be swapped', async ({ page }) => {
  await chooseHero(page, { button: /^Change your hero/, name: 'Haze' });
  await chooseHero(page, { button: /^Change the enemy/, name: 'Kelvin' });
  await expect(mine(page)).toHaveAccessibleName('You: Haze');
  await expect(stage(page).getByText('damage to Kelvin')).toBeVisible();
  expect(await total(page)).toBeGreaterThan(0);

  await stage(page).getByRole('button', { name: 'Swap sides' }).click();
  await expect(mine(page)).toHaveAccessibleName('You: Kelvin');
  await expect(stage(page).getByText('damage to Haze')).toBeVisible();
});

test('the hero picker works with the keyboard', async ({ page }) => {
  const change = stage(page).getByRole('button', { name: /^Change the enemy/ });
  await change.press('Enter');
  const field = picker(page).getByRole('textbox', { name: 'Find a hero' });
  await expect(field).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker(page)).toHaveCount(0);
  await expect(change).toBeFocused();

  await change.press('Enter');
  await field.fill('kelv');
  await field.press('Enter');
  await expect(picker(page)).toHaveCount(0);
  await expect(change).toHaveAccessibleName(/Kelvin/);
  await expect(change).toBeFocused();
});

test('adding and removing an item changes the damage', async ({ page }) => {
  const before = await total(page);
  await mine(page).getByRole('button', { name: 'Add an item' }).first().click();
  const shop = page.getByRole('region', { name: 'Items', exact: true });
  const good = shop.getByRole('button', { name: /changes damage by [1-9]/ }).first();
  const [name = ''] = (await good.getAttribute('aria-label'))?.split(',') ?? [];
  await good.click();
  await expect.poll(() => total(page)).toBeGreaterThan(before);

  await shop.getByRole('button', { name: 'Done' }).click();
  await expect(attack(page)).toBeVisible();
  const bought = mine(page).getByRole('button', { name: 'Add an item' });
  await expect(bought).toHaveCount(4);

  await mine(page).getByRole('button', { name: `${name}.` }).click();
  await shop.getByRole('button', { name: 'Remove' }).click();
  await expect.poll(() => total(page)).toBe(before);
});

test('Escape closes the shop and goes back to the slot', async ({ page }) => {
  const slot = mine(page).getByRole('button', { name: 'Add an item' }).first();
  await slot.press('Enter');
  await expect(page.getByRole('heading', { name: /^Items for/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(slot).toBeFocused();
});

test('hits can be added, moved and removed', async ({ page }) => {
  const count = await steps(page).count();
  const before = await total(page);
  await attack(page).getByRole('button', { name: 'Add Heavy melee' }).click();
  await expect(steps(page)).toHaveCount(count + 1);
  await expect(steps(page).last()).toContainText('Heavy melee');
  expect(await total(page)).toBeGreaterThan(before);

  await attack(page).getByRole('button', { name: 'Move Heavy melee earlier' }).press('Enter');
  await expect(steps(page).nth(count - 1)).toContainText('Heavy melee');
  await expect(attack(page).getByRole('button', { name: 'Move Heavy melee earlier' })).toBeFocused();

  await attack(page).getByRole('button', { name: 'Remove Heavy melee' }).click();
  await expect(steps(page)).toHaveCount(count);
  expect(await total(page)).toBe(before);
});

test('the arrow keys change the level', async ({ page }) => {
  const before = await total(page);
  const level = page.getByRole('slider', { name: 'Your level' });
  await level.focus();
  await page.keyboard.press('ArrowRight');
  await expect(mine(page).getByText('Level 21')).toBeVisible();
  await expect(level).toHaveAttribute('aria-valuetext', 'Level 21');
  expect(await total(page)).toBeGreaterThan(before);
});

test('a reload brings the same fight back', async ({ page }) => {
  await chooseHero(page, { button: /^Change your hero/, name: 'Haze' });
  await page.getByRole('slider', { name: 'Distance' }).press('Home');
  await attack(page).getByRole('button', { name: 'Add Light melee' }).click();
  await expect(page).toHaveURL(/me=haze.*m-light-1.*metres=1$/);
  const before = await total(page);
  const count = await steps(page).count();

  await page.reload();
  await expect(mine(page)).toHaveAccessibleName('You: Haze');
  expect(await total(page)).toBe(before);
  await expect(steps(page)).toHaveCount(count);
  await expect(page.getByRole('heading', { name: 'Distance: 1 metre' })).toBeVisible();
});

test('clicking Calculator again keeps the fight and its address', async ({ page }) => {
  await page.getByRole('slider', { name: 'Your level' }).press('End');
  await expect(page).toHaveURL(/me=vindicta\.36/);
  await page.getByRole('link', { name: 'Calculator' }).click();
  await page.getByRole('slider', { name: 'Distance' }).focus();
  await expect(page).toHaveURL(/me=vindicta\.36/);
  await expect(mine(page).getByText('Level 36')).toBeVisible();
});

test('a shared link never shows the first fight', async ({ page }) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/_next/static/**/*.js*', async (route) => {
    await released;
    await route.continue();
  });
  await page.goto('/calculator?me=haze.12.0000&enemy=kelvin.12.0000&steps=g-0-10-0&metres=10', { waitUntil: 'commit' });
  await expect(page.getByRole('contentinfo')).toBeAttached();
  await expect(stage(page)).toHaveCount(0);
  release();
  await expect(stage(page).getByText('damage to Kelvin')).toBeVisible();
});

test('an address that cannot be read still opens a fight', async ({ page }) => {
  await page.goto('/calculator?me=nobody.99&enemy=..&steps=zzz&metres=far');
  await expect(stage(page).getByRole('button', { name: /^Change/ })).toHaveCount(2);
  expect(await total(page)).toBeGreaterThan(0);
});

test('says what killed the enemy inside the screen', async ({ page }) => {
  await page.goto('/calculator?me=abrams.36.3333&enemy=haze.1.0000&steps=m-heavy-20&metres=5');
  const text = stage(page).getByText('Dead on Heavy melee');
  await expect(text).toBeVisible();
  const box = await text.boundingBox();
  expect((box?.x ?? Infinity) + (box?.width ?? 0)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});

test('nothing lies over the health bar on a small phone', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const swap = await stage(page).getByRole('button', { name: 'Swap sides' }).boundingBox();
    const bar = await stage(page).getByRole('img', { name: /damage against/ }).boundingBox();
    expect((swap?.y ?? Infinity) + (swap?.height ?? 0), `${width}`).toBeLessThan(bar?.y ?? 0);
  }
});

test('fits every width without sideways scroll', async ({ page }) => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await sidewaysScroll(page), `${width}`).toBe(0);
    const link = await page.getByRole('link', { name: 'Calculator' }).boundingBox();
    expect((link?.x ?? width) + (link?.width ?? width), `${width}`).toBeLessThanOrEqual(width);
  }
});
