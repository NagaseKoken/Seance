import { useDeferredValue, useMemo, useRef, type Dispatch, type KeyboardEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { KINDS, type Kind } from '@/catalog/schema';
import { matchName } from '@/components/search-name';
import { Segmented } from '@/components/segmented';
import { rankItems } from '@/damage/engine';
import type { FightSetup, ItemGain } from '@/damage/fight';
import type { ItemRules } from '@/damage/model';
import { ItemIcon } from '@/features/items/item-icon';
import { KIND_LABEL } from '@/features/items/kinds';
import type { Action, Shop } from './fight-state';
import { signed, whole } from './number-text';

const SHELVES = KINDS.map((kind) => ({
  value: kind,
  label: KIND_LABEL[kind],
  className: 'min-h-[46px] bg-cream/10 px-[16px] max-[360px]:px-[10px]',
}));

const SIDE_TEXT = {
  me: { help: 'The number is how much damage it adds to this attack.', change: 'changes damage by' },
  enemy: { help: 'The number is how much more health it leaves them with.', change: 'changes health left by' },
} as const;

function gainColor(gain: number): string {
  const shown = Math.round(gain);
  if (shown === 0) return 'text-muted';
  return shown > 0 ? 'text-amber' : 'text-melee';
}

function Good({ ranked: { item, gain }, change, onBuy }: { ranked: ItemGain; change: string; onBuy: () => void }) {
  return (
    <button
      type="button"
      title={item.description}
      aria-label={`${item.name}, ${whole(item.price)} souls, ${change} ${whole(gain)}`}
      onClick={onBuy}
      className="min-w-0 rounded-[5px] pb-1.5 text-left leading-[1.05] transition-[transform,background-color] duration-350 ease-settle hover:-translate-y-[3px] hover:bg-cream/20"
    >
      <ItemIcon item={item} sizes="110px" className="w-full" />
      <strong className={`mt-1.5 block text-[22px] font-bold ${gainColor(gain)}`}>{signed(gain)}</strong>
      <span className="block text-[18px] font-semibold">{item.name}</span>
      <span className="mt-0.5 block text-[16px] text-muted">{whole(item.price)} souls</span>
    </button>
  );
}

function HeldItem({ item, onRemove }: { item: ItemRules; onRemove: () => void }) {
  return (
    <div className="mt-4 flex items-center gap-3.5">
      <ItemIcon item={item} sizes="64px" className="w-16 flex-none" />
      <div className="min-w-0 flex-1 leading-[1.15]">
        <strong className="text-[24px] font-bold max-[360px]:text-[20px]">{item.name}</strong>
        <span className="block text-[19px] text-muted">{item.description}</span>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="min-h-11 flex-none rounded-sm bg-cream/10 px-3.5 font-semibold transition-colors duration-250 hover:bg-cream/24"
      >
        Remove
      </button>
    </div>
  );
}

export function ItemShop({
  setup,
  shop,
  shelf,
  heroName,
  heading,
  onClose,
  dispatch,
}: {
  setup: FightSetup;
  shop: Shop;
  shelf: Kind;
  heroName: string;
  heading: RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
  dispatch: Dispatch<Action>;
}) {
  const goods = useRef<HTMLDivElement>(null);
  const { side, slot, query } = shop;
  const isSearching = query.trim() !== '';
  const place = useDeferredValue(useMemo(() => ({ setup, side, slot }), [setup, side, slot]));
  const ranked = useMemo(() => rankItems(place), [place]);
  const shown = ranked.filter(({ item }) =>
    isSearching ? matchName({ name: item.name, query }) !== null : item.kind === shelf,
  );
  const held = setup.rules.items.find(({ id }) => id === setup[side].items[slot]);

  const buy = (item: number) => {
    flushSync(() => dispatch({ type: 'buyItem', item }));
    goods.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    onClose();
  };

  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 ref={heading} tabIndex={-1} className="scroll-mt-6 text-[32px] leading-none font-bold">
            Items for {heroName}
          </h2>
          <p className="mt-1.5 text-muted">{SIDE_TEXT[side].help}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 flex-none rounded-sm bg-cream/14 px-4 font-semibold transition-colors duration-250 hover:bg-cream/24"
        >
          Done
        </button>
      </div>
      {held && (
        <HeldItem
          item={held}
          onRemove={() => {
            dispatch({ type: 'removeItem' });
            heading.current?.focus({ preventScroll: true });
          }}
        />
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Segmented
          label="Type"
          segments={SHELVES}
          value={isSearching ? null : shelf}
          onChange={(kind) => kind && dispatch({ type: 'showShelf', kind })}
          className="gap-2"
        />
        <input
          type="text"
          aria-label="Find an item"
          placeholder="Find an item"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => dispatch({ type: 'searchShop', query: event.target.value })}
          className="h-[46px] min-w-0 flex-[1_1_150px] rounded-sm bg-ink px-3.5 placeholder:text-muted placeholder:opacity-100"
        />
      </div>
      <div
        ref={goods}
        tabIndex={0}
        role="group"
        aria-label="Items"
        className="mt-4 max-h-[860px] overflow-y-auto pt-1 pr-2 pb-2 [scrollbar-color:var(--color-muted)_transparent] [scrollbar-width:thin]"
      >
        <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] items-start gap-x-2.5 gap-y-3.5">
          {shown.map((good) => (
            <Good key={good.item.id} ranked={good} change={SIDE_TEXT[side].change} onBuy={() => buy(good.item.id)} />
          ))}
        </div>
        {shown.length === 0 && <p className="my-2.5">No item has that name here. Try another group.</p>}
      </div>
    </div>
  );
}
