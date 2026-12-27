import { expect, test } from '@playwright/test';

for (const [typed, real] of [
  ['/heroes/Lash', '/heroes/lash'],
  ['/items/Echo-Shard', '/items/echo-shard'],
] as const) {
  test(`${typed} leads to the real page and leaves it working`, async ({ request }) => {
    const redirected = await request.get(typed);
    expect(redirected.status()).toBe(200);
    expect(new URL(redirected.url()).pathname).toBe(real);
    expect((await request.get(real)).status()).toBe(200);
  });
}

for (const address of ['/heroes/nobody', '/items/nothing', '/heroes/%E0%A4%A']) {
  test(`${address} says that the page does not exist`, async ({ request }) => {
    expect((await request.get(address)).status()).toBe(404);
  });
}
