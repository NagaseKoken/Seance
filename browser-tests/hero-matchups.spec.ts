import { expect, test, type Page } from '@playwright/test';

const matchups = (page: Page) => page.getByRole('region', { name: 'Matchups' });
const group = (page: Page, name: string) => matchups(page).getByRole('group', { name });
const opponents = (page: Page) => matchups(page).getByRole('button');
const bar = (page: Page) => page.getByRole('navigation', { name: 'On this page' });
const current = (page: Page) => bar(page).locator('[aria-current=true]');

async function readCard(page: Page, index: number) {
  const [name, winRate] = (await opponents(page).nth(index).innerText()).split('\n').map((line) => line.trim());
  if (!name || !winRate) throw new Error('The card has no name or win rate');
  return { name, winRate: winRate.replace(' wins', '') };
}

async function expectOpponent(page: Page, { name, winRate }: { name: string; winRate: string }) {
  await expect(matchups(page).getByText(winRate, { exact: true })).toBeVisible();
  await expect(matchups(page).getByText(`win rate against ${name}`, { exact: true })).toBeVisible();
  await expect(matchups(page).getByRole('button', { pressed: true })).toContainText(name);
  await expect(matchups(page).getByRole('button', { pressed: true })).toHaveCount(1);
}

test('starts with the best matchup and changes the opponent with a click', async ({ page }) => {
  await page.goto('/heroes/victor');
  await expectOpponent(page, await readCard(page, 0));

  const last = (await opponents(page).count()) - 1;
  const chosen = await readCard(page, last);
  await opponents(page).nth(last).click();
  await expectOpponent(page, chosen);
  await expect(matchups(page).getByText(/^(Wins|Loses) (more than )?half, .*than expected$/)).toBeVisible();
});

test('changes the opponent with the keyboard and opens their page', async ({ page }) => {
  await page.goto('/heroes/haze');
  await opponents(page).first().focus();
  await page.keyboard.press('Tab');
  await expect(opponents(page).nth(1)).toBeFocused();
  const chosen = await readCard(page, 1);
  await page.keyboard.press('Enter');
  await expectOpponent(page, chosen);

  await matchups(page).getByRole('link', { name: `Open ${chosen.name}’s page` }).press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: chosen.name })).toBeVisible();
  await page.goBack();
  await expectOpponent(page, chosen);
});

test('words the verdict by who wins more, whichever group the opponent is in', async ({ page }) => {
  await page.goto('/heroes/kelvin');
  for (const [name, direction] of [['Better against', 'better'], ['Worse against', 'worse']] as const) {
    for (const card of await group(page, name).getByRole('button').all()) {
      await card.click();
      const winRate = Number(/([\d.]+)%/.exec(await card.innerText())?.[1]);
      const outcome = winRate === 50 ? 'Wins half' : winRate > 50 ? 'Wins more than half' : 'Loses more than half';
      await expect(matchups(page).getByText(new RegExp(`^${outcome}, .*${direction} than expected$`))).toBeVisible();
    }
  }
});

test('the section bar jumps to each part, marks it and leaves its heading in view', async ({ page }) => {
  await page.goto('/heroes');
  await page.goto('/heroes/mo-and-krill');
  const links = bar(page).getByRole('link');
  await expect(current(page)).toHaveText('Abilities');
  for (const link of (await links.all()).slice(1)) {
    const label = await link.innerText();
    await link.click();
    await expect(current(page)).toHaveText(label);
    await expect(current(page)).toBeInViewport({ ratio: 1 });
    const heading = page.getByRole('region', { name: label, exact: true }).getByRole('heading').first();
    await expect
      .poll(async () => {
        const [barBox, headingBox] = await Promise.all([bar(page).boundingBox(), heading.boundingBox()]);
        return barBox !== null && headingBox !== null && barBox.y < 1 && headingBox.y >= barBox.y + barBox.height && headingBox.y < 400;
      })
      .toBe(true);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(current(page)).toHaveText('Beat Mo & Krill');
  await page.goBack();
  await expect(page).toHaveURL('/heroes');
});

test('the section bar works on a hero opened from another hero', async ({ page }) => {
  await page.goto('/heroes/victor');
  await matchups(page).getByRole('link').click();
  await expect(page).not.toHaveURL(/victor/);
  await expect(current(page)).toHaveText('Abilities');
  await bar(page).getByRole('link', { name: 'Matchups' }).click();
  await expect(current(page)).toHaveText('Matchups');
  await expect(matchups(page).getByRole('heading', { name: 'Matchups' })).toBeInViewport();
});

test('jumps at once for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/heroes/victor');
  const link = bar(page).getByRole('link', { name: 'Matchups' });
  const top = await link.evaluate((element) => {
    if (element instanceof HTMLElement) element.click();
    return document.querySelector('#matchups')?.getBoundingClientRect().top;
  });
  expect(top).toBeLessThan(100);
});
