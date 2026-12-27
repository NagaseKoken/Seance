'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { soulsFor, type BuildItem, type HeroBuild } from '@/builds/summarize';
import { cssVariables } from '@/components/css-variables';
import { formatNumber } from '@/components/format';
import { ItemIcon } from '@/features/items/item-icon';
import { BuildDetails } from './build-details';

const PHASES = [
  { key: 'early', title: 'Early, 0 to 10 min' },
  { key: 'middle', title: 'Middle, 10 to 20 min' },
  { key: 'late', title: 'Late, 20 min and on' },
] as const;

const PER_ROW = 3;
const COLUMNS_PER_PHASE = PER_ROW + 1;
const STICKY_NAV = 70;
const BREATHING_ROOM = 24;
const UNFOLD = { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' } as const satisfies KeyframeAnimationOptions;

interface Before {
  buttonTop: number;
  panelHeight: number;
}

function placeOf({ phase, index }: { phase: number; index: number }) {
  const row = 2 + 2 * Math.floor(index / PER_ROW);
  return cssVariables({
    '--column': phase * COLUMNS_PER_PHASE + (index % PER_ROW) + 1,
    '--row': row,
    '--row-below': row + 1,
    '--delay': `${(phase * 0.09 + index * 0.06).toFixed(2)}s`,
  });
}

function useArrival() {
  const ref = useRef<HTMLDivElement>(null);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const watching = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setArrived(true);
      watching.disconnect();
    });
    watching.observe(ref.current);
    return () => watching.disconnect();
  }, []);
  return { ref, arrived };
}

function useUnfolding() {
  const [opened, setOpened] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const before = useRef<Before>(null);

  const close = useCallback(() => {
    if (panel.current?.contains(document.activeElement)) button.current?.focus();
    setOpened(null);
  }, []);

  const choose = (slug: string, chosen: HTMLButtonElement) => {
    if (slug === opened) return close();
    const buttonTop = chosen.getBoundingClientRect().top;
    const isSameRow = button.current?.getBoundingClientRect().top === buttonTop;
    before.current = { buttonTop, panelHeight: isSameRow ? (panel.current?.offsetHeight ?? 0) : 0 };
    setOpened(slug);
  };

  useLayoutEffect(() => {
    if (!button.current || !panel.current || !before.current) return;
    const { buttonTop, panelHeight } = before.current;
    window.scrollBy({ top: button.current.getBoundingClientRect().top - buttonTop, behavior: 'instant' });

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hidden = panel.current.getBoundingClientRect().bottom + BREATHING_ROOM - window.innerHeight;
    const room = button.current.getBoundingClientRect().top - STICKY_NAV;
    const by = Math.min(hidden, room);
    if (!still) panel.current.animate([{ height: `${panelHeight}px` }, { height: `${panel.current.offsetHeight}px` }], UNFOLD);
    if (by > 0) window.scrollBy({ top: by, behavior: still ? 'instant' : 'smooth' });
  }, [opened]);

  useEffect(() => {
    if (opened === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [opened, close]);

  return { opened, button, panel, choose, close };
}

type Unfolding = ReturnType<typeof useUnfolding>;

function Phase({
  title,
  phase,
  bought,
  unfolding: { opened, button, panel, choose, close },
}: {
  title: string;
  phase: number;
  bought: readonly BuildItem[];
  unfolding: Unfolding;
}) {
  const { ref, arrived } = useArrival();
  const souls = soulsFor(bought.map(({ item }) => item));

  return (
    <section aria-label={title} className="xl:contents">
      <div
        ref={ref}
        style={placeOf({ phase, index: 0 })}
        className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3.5 xl:col-span-3 xl:col-start-(--column) xl:row-start-1"
      >
        <h3 className="text-[27px] leading-[1.15] font-bold">{title}</h3>
        {bought.length > 0 && (
          <p className="text-[19px] text-muted">
            {formatNumber(souls)} souls{bought.length > 1 && ` for all ${bought.length}`}
          </p>
        )}
      </div>
      {bought.length === 0 ? (
        <p className="text-muted xl:col-span-3 xl:col-start-(--column)" style={placeOf({ phase, index: 0 })}>
          No item is bought often enough here.
        </p>
      ) : (
        <ol className="grid grid-flow-dense grid-cols-3 gap-x-3.5 md:grid-cols-6 xl:contents">
          {bought.map((entry, index) => {
            const { item, buyRate } = entry;
            const isOpen = item.slug === opened;
            const isAside = opened !== null && !isOpen;
            return (
              <li key={item.slug} style={placeOf({ phase, index })} className="contents">
                <button
                  ref={isOpen ? button : undefined}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={(event) => choose(item.slug, event.currentTarget)}
                  className={`group mb-6 min-w-0 self-start rounded-[5px] text-left transition-colors hover:text-amber aria-expanded:text-amber xl:col-start-(--column) xl:row-start-(--row) ${arrived ? 'animate-wave' : ''}`}
                >
                  <ItemIcon
                    item={item}
                    sizes="(min-width: 1280px) 11vw, (min-width: 768px) 15vw, 30vw"
                    className={`w-full shadow-[0_14px_28px_rgb(5_7_12/0.6)] transition duration-500 ease-settle group-hover:-translate-y-1.5 group-hover:scale-[1.04] group-active:scale-[0.97] group-aria-expanded:shadow-[0_0_0_3px_var(--color-ink),0_0_0_6px_var(--color-amber)] ${isAside ? 'brightness-50 group-hover:brightness-100' : ''}`}
                  />
                  <span className="mt-2.5 block text-[18px] leading-[1.2] text-muted">
                    <strong className="text-[25px] text-cream">{Math.round(buyRate)}%</strong> buy it
                  </span>
                  <span className="block text-[19px] leading-[1.05] font-semibold wrap-break-word">{item.name}</span>
                </button>
                {isOpen && (
                  <div ref={panel} className="col-span-full mb-7 overflow-hidden xl:row-start-(--row-below)">
                    <BuildDetails bought={entry} onClose={close} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function BuildPhases({ build }: { build: HeroBuild }) {
  const unfolding = useUnfolding();
  return (
    <div className="flex flex-col gap-y-5 [--apart:clamp(0px,1.4vw,24px)] xl:grid xl:grid-cols-[repeat(3,minmax(0,1fr))_var(--apart)_repeat(3,minmax(0,1fr))_var(--apart)_repeat(3,minmax(0,1fr))] xl:gap-x-3.5 xl:gap-y-0">
      {PHASES.map(({ key, title }, phase) => (
        <Phase key={key} title={title} phase={phase} bought={build[key]} unfolding={unfolding} />
      ))}
    </div>
  );
}
