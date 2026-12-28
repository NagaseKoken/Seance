import type { Dispatch } from 'react';
import type { CounterControl } from '@/damage/fight';
import { counterText } from './counter-text';
import type { Action, Side } from './fight-state';
import { Icon } from './icons';

const LONGEST_COUNT = 4;

const readCount = (text: string) => Number(text.replace(/\D/g, '').slice(0, LONGEST_COUNT));

export function Counters({
  side,
  counters,
  dispatch,
}: {
  side: Side;
  counters: readonly CounterControl[];
  dispatch: Dispatch<Action>;
}) {
  if (counters.length === 0) return null;
  return (
    <>
      <h3 className="mt-[26px] text-[24px] font-bold">Stacks</h3>
      {counters.map((counter) => {
        const { key, label, count, max } = counter;
        const set = (chosen: number) => dispatch({ type: 'setCount', side, key, count: chosen, max });
        return (
          <div key={key} className="flex min-h-14 items-center gap-3 py-1.5">
            <span className="min-w-0 flex-1 leading-[1.05]">
              <span className="block font-semibold">{label}</span>
              <span className="mt-[3px] block text-[18px] text-muted">{counterText(counter)}</span>
            </span>
            <span className="flex flex-none items-center rounded-sm bg-cream/10">
              <button
                type="button"
                aria-label={`Fewer: ${label}`}
                onClick={() => set(count - 1)}
                className="grid h-11 w-[38px] place-items-center rounded-sm transition-colors duration-250 hover:bg-cream/24"
              >
                <Icon name="minus" size={18} stroke={2.6} />
              </button>
              <input
                type="text"
                inputMode="numeric"
                aria-label={label}
                value={count}
                onChange={(event) => set(readCount(event.target.value))}
                className="h-11 w-11 text-center text-[24px] font-bold"
              />
              <button
                type="button"
                aria-label={`More: ${label}`}
                onClick={() => set(count + 1)}
                className="grid h-11 w-[38px] place-items-center rounded-sm transition-colors duration-250 hover:bg-cream/24"
              >
                <Icon name="plus" size={18} stroke={2.6} />
              </button>
            </span>
          </div>
        );
      })}
    </>
  );
}
