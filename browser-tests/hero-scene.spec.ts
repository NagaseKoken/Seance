import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [375, 768, 1440, 1920];

const scene = (page: Page) => page.getByRole('region', { name: 'Abilities', exact: true });
const abilities = (page: Page) =>
  scene(page).getByRole('group', { name: 'Choose an ability' }).getByRole('button');
const details = (page: Page) => scene(page).locator('[aria-live="polite"]');
const numbers = (page: Page) => details(page).getByRole('definition').allInnerTexts();
const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('shows the hero with a tier, a win rate and four abilities', async ({ page }) => {
  await page.goto('/heroes/victor');
  await expect(scene(page).getByRole('heading', { level: 1, name: 'Victor' })).toBeVisible();
  await expect(scene(page)).toContainText(/Win rate/);
  await expect(scene(page)).toContainText(/\d+\.\d%/);
  await expect(abilities(page)).toHaveCount(4);
  await expect(abilities(page).first()).toHaveAttribute('aria-pressed', 'true');
});

test('choosing an ability with the mouse changes the text and the numbers', async ({ page }) => {
  await page.goto('/heroes/vindicta');
  const texts = new Set([await details(page).getByRole('paragraph').innerText()]);
  const figures = new Set([(await numbers(page)).join()]);
  for (const index of [1, 2, 3]) {
    const ability = abilities(page).nth(index);
    await ability.click();
    await expect(ability).toHaveAttribute('aria-pressed', 'true');
    await expect(scene(page).getByRole('button', { pressed: true })).toHaveCount(1);
    await expect(details(page).getByRole('heading')).toHaveText((await ability.innerText()).trim());
    await expect(details(page).getByRole('definition').first()).toHaveText(/\d/);
    texts.add(await details(page).getByRole('paragraph').innerText());
    figures.add((await numbers(page)).join());
  }
  expect(texts.size).toBe(4);
  expect(figures.size).toBe(4);
});

test('the abilities and their upgrades work with the keyboard', async ({ page }) => {
  await page.goto('/heroes/vindicta');
  const before = await numbers(page);
  const name = await abilities(page).nth(1).innerText();
  await abilities(page).first().focus();
  await page.keyboard.press('Tab');
  await expect(abilities(page).nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(abilities(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(details(page).getByRole('heading')).toHaveText(name.trim());
  expect(await numbers(page)).not.toEqual(before);

  await scene(page).getByRole('button', { name: 'See upgrades' }).focus();
  await page.keyboard.press('Space');
  await expect(details(page).getByRole('listitem')).toHaveCount(3);
  await scene(page).getByRole('button', { name: 'See numbers' }).press('Enter');
  await expect(details(page).getByRole('definition').first()).toBeVisible();
});

test('the text of a newly chosen ability does not wait', async ({ page }) => {
  await page.goto('/heroes/victor');
  await expect(abilities(page)).toHaveCount(4);
  await abilities(page).nth(2).click();
  const delays = await details(page).evaluate((element) =>
    element.getAnimations({ subtree: true }).map((animation) => animation.effect?.getTiming().delay),
  );
  expect(delays.length).toBeGreaterThan(0);
  expect(delays.every((delay) => delay === 0)).toBe(true);
});

for (const slug of ['the-doorman', 'deadman-danny']) {
  test(`${slug} fits every width without sideways scroll`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/heroes/${slug}`);
      await abilities(page).nth(3).click();
      expect(await sidewaysScroll(page)).toBe(0);
      const name = await scene(page).getByRole('heading', { level: 1 }).boundingBox();
      expect(name?.x).toBeGreaterThanOrEqual(0);
      expect((name?.x ?? 0) + (name?.width ?? width)).toBeLessThanOrEqual(width);
    }
  });
}

test('on a phone the abilities are easy to touch', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/heroes/victor');
  for (const ability of await abilities(page).all()) {
    const box = await ability.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  const name = await abilities(page).nth(1).innerText();
  await abilities(page).nth(1).click();
  await expect(details(page).getByRole('heading', { name: name.trim() })).toBeVisible();
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('a choice shows at once and the hero does not follow the pointer', async ({ page }) => {
    await page.goto('/heroes/victor');
    const section = scene(page);
    await abilities(page).nth(3).click();
    await expect(abilities(page).nth(3)).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(200, 300);
    await page.mouse.move(900, 500);
    expect(await section.evaluate((element) => element.style.getPropertyValue('--look-x'))).toBe('');
    await expect
      .poll(
        () =>
          section.evaluate(
            (element) =>
              element.getAnimations({ subtree: true }).filter((animation) => animation.playState === 'running').length,
          ),
        { timeout: 300 },
      )
      .toBe(0);
    await expect(details(page).getByRole('definition').first()).toBeVisible();
  });
});
