import { expect, test } from 'vitest';
import { limitTo } from './limit';

test('runs every task, never more than the limit at once', async () => {
  const limited = limitTo(3);
  let running = 0;
  let most = 0;
  const results = await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      limited(async () => {
        running += 1;
        most = Math.max(most, running);
        await new Promise((resolve) => setTimeout(resolve, 2));
        running -= 1;
        return index;
      }),
    ),
  );
  expect(results).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(most).toBe(3);
});

test('a failed task makes room for the next one', async () => {
  const limited = limitTo(1);
  const failed = limited(() => Promise.reject(new Error('no answer')));
  const next = limited(() => Promise.resolve('done'));
  await expect(failed).rejects.toThrow('no answer');
  await expect(next).resolves.toBe('done');
});
