import { expect, test, type Page } from '@playwright/test';

const items = (page: Page) => page.getByRole('main').getByRole('listitem').getByRole('link');
const close = (page: Page) => page.getByRole('link', { name: 'Close details' });

test('Enter on an item leads into its panel, and Esc leads back to the item', async ({ page }) => {
  await page.goto('/items');
  const chosen = items(page).nth(2);
  await chosen.focus();
  await page.keyboard.press('Enter');
  await expect(close(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/items');
  await expect(chosen).toBeFocused();
});

for (const key of ['Tab', 'Shift+Tab']) {
  test(`${key} stays in the panel while it covers the page`, async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 1024, 'the panel stands next to the list on a computer');
    await page.goto('/items');
    const chosen = items(page).filter({ hasText: 'Rapid Rounds' });
    await chosen.click();
    await expect(close(page)).toBeFocused();
    const panel = page.getByRole('complementary');
    const stops = await panel.getByRole('link').count();
    expect(stops).toBeGreaterThan(1);
    for (let pressed = 1; pressed <= stops; pressed += 1) {
      await page.keyboard.press(key);
      await expect(panel.locator(':focus')).toHaveCount(1);
      if (pressed < stops) await expect(close(page)).not.toBeFocused();
    }
    await expect(close(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/items');
    await expect(chosen).toBeFocused();
  });
}

test('a mouse click on another item keeps the keyboard on the item that was clicked', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'the panel covers the list on a phone');
  await page.goto('/items');
  const second = items(page).nth(3);
  await items(page).nth(2).click();
  await expect(close(page)).toBeVisible();
  await second.click();
  await expect(second).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(close(page)).toBeHidden();
  await expect(second).toBeFocused();
});

for (const size of [{ width: 812, height: 375 }, { width: 768, height: 1024 }]) {
  test(`the search bar never covers the item that has the focus at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/items');
    await items(page).last().focus();
    for (let pressed = 0; pressed < 45; pressed += 1) {
      await page.keyboard.press('Shift+Tab');
      const covered = await page.evaluate(() => {
        const bar = document.querySelector('main [role=search]')?.getBoundingClientRect().bottom ?? 0;
        const focused = document.activeElement?.getBoundingClientRect().top ?? 0;
        return focused < bar;
      });
      expect(covered, `after ${pressed + 1} steps back`).toBe(false);
    }
  });
}
