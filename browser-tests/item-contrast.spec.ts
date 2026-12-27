import { expect, test, type Page } from '@playwright/test';

const ENOUGH = 4.5;
const ON_BRIGHT_ART = [
  { slug: 'rusted-barrel', type: 'Spirit' },
  { slug: 'cursed-relic', type: 'Spirit' },
  { slug: 'unstoppable', type: 'Vitality' },
  { slug: 'healing-rite', type: 'Vitality' },
  { slug: 'split-shot', type: 'Weapon' },
];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function contrastOf({ page, slug, type }: { page: Page; slug: string; type: string }): Promise<number> {
  await page.goto(`/items/${slug}`);
  const word = page.getByRole('complementary').getByText(type, { exact: true });
  await expect(word).toBeVisible();
  await page.waitForFunction(() => Array.from(document.querySelectorAll('aside img')).every((image) => image instanceof HTMLImageElement && image.complete));
  const color = await word.evaluate((element) => getComputedStyle(element).color);
  await word.evaluate((element) => element.style.setProperty('color', 'transparent'));
  const picture = (await word.screenshot()).toString('base64');
  return page.evaluate(
    async ({ picture, color }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement('canvas').getContext('2d');
      if (!canvas) throw new Error('This browser cannot read pictures');
      const luminanceOf = ([red = 0, green = 0, blue = 0]: ArrayLike<number> & Iterable<number>) => {
        const [r = 0, g = 0, b = 0] = [red, green, blue]
          .map((value) => value / 255)
          .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      const text = luminanceOf(canvas.getImageData(0, 0, 1, 1).data);
      canvas.drawImage(image, 0, 0);
      const { data } = canvas.getImageData(0, 0, image.width, image.height);
      const behind = Array.from({ length: data.length / 4 }, (_, index) => luminanceOf(data.subarray(index * 4, index * 4 + 3)));
      return (text + 0.05) / (Math.max(...behind) + 0.05);
    },
    { picture, color },
  );
}

test('the type of an item is easy to read on bright art', async ({ page }) => {
  for (const { slug, type } of ON_BRIGHT_ART) {
    expect(await contrastOf({ page, slug, type }), slug).toBeGreaterThanOrEqual(ENOUGH);
  }
});
