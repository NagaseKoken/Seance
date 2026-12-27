import { expect, test, type Page } from '@playwright/test';

const scrolled = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const items = (page: Page) => page.getByRole('main').getByRole('listitem').getByRole('link');

const popularItems = (page: Page) => page.getByRole('region', { name: 'Items people buy most' });

const LINKS = [
  { target: 'all items', find: (page: Page) => popularItems(page).getByRole('link', { name: /^All \d+ items$/ }), address: /\/items$/ },
  { target: 'one item', find: (page: Page) => popularItems(page).getByRole('listitem').getByRole('link').first(), address: /\/items\/[a-z0-9-]+$/ },
];

for (const { target, find, address } of LINKS) {
  test(`the link on Home to ${target} opens at the top, and Back and Forward return to the same place`, async ({ page }) => {
    await page.goto('/');
    const link = find(page);
    await link.scrollIntoViewIfNeeded();
    const before = await scrolled(page);
    expect(before).toBeGreaterThan(0);

    await link.click();
    await expect(page).toHaveURL(address);
    await expect.poll(() => scrolled(page)).toBe(0);

    await page.evaluate(() => window.scrollTo(0, 500));
    await page.goBack();
    await expect.poll(() => scrolled(page)).toBe(before);
    await page.goForward();
    await expect.poll(() => scrolled(page)).toBe(500);
  });
}

test('choosing and closing an item does not send the list back to the top', async ({ page }) => {
  await page.goto('/items');
  const chosen = items(page).nth(40);
  await chosen.evaluate((link) => link.scrollIntoView({ block: 'center' }));
  const before = await scrolled(page);
  expect(before).toBeGreaterThan(0);
  await chosen.click();
  await expect(page.getByRole('link', { name: 'Close details' })).toBeVisible();
  const covered = (page.viewportSize()?.width ?? 0) < 1024;
  if (covered) expect(await scrolled(page)).toBe(before);
  else await expect(chosen).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/items');
  await expect(page.getByRole('link', { name: 'Close details' })).toBeHidden();
  if (covered) expect(await scrolled(page)).toBe(before);
  else await expect(chosen).toBeInViewport();
});

test('an item page keeps the list at its final width while the panel is still arriving', async ({ page, browser }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'the panel lies over the list on a phone');
  const listWidth = (on: Page) => on.getByRole('main').getByRole('search').evaluate((bar) => bar.clientWidth);
  await page.goto('/items/leech');
  const finalWidth = await listWidth(page);

  const context = await browser.newContext({ javaScriptEnabled: false, viewport: page.viewportSize() });
  const unfinished = await context.newPage();
  await unfinished.route('**/items/leech', async (route) => {
    const response = await route.fetch();
    const [arrived = ''] = (await response.text()).split('<aside');
    await route.fulfill({ response, body: arrived });
  });
  await unfinished.goto(new URL('/items/leech', page.url()).href);
  await expect(unfinished.getByRole('complementary')).toHaveCount(0);
  expect(await listWidth(unfinished)).toBe(finalWidth);
  await context.close();
});
