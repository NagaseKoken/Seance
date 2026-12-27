'use client';

import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { formatNumber, formatPercent } from '@/components/format';
import { ItemIcon } from '@/features/items/item-icon';
import { findByName, type HeroEntry, type ItemEntry } from './search';

const PICTURE_SIZE = '50px';
const PANEL =
  'absolute inset-x-0 top-19 animate-unfold overflow-hidden rounded-md bg-panel shadow-[0_24px_60px_rgb(5_7_12/0.75)]';

interface Result {
  href: Route;
  name: string;
  detail: string;
  picture: ReactNode;
}

const heroResult = ({ slug, name, portrait, winRate }: HeroEntry): Result => ({
  href: `/heroes/${slug}`,
  name,
  detail: winRate === null ? 'Hero' : `Hero, ${formatPercent(winRate)} wins`,
  picture: (
    <span className="h-14 w-[50px] flex-none self-end overflow-hidden">
      <Image
        src={portrait}
        alt=""
        width={280}
        height={380}
        sizes={PICTURE_SIZE}
        loading="eager"
        className="w-full mask-x-from-82% mask-x-to-100%"
      />
    </span>
  ),
});

const itemResult = ({ slug, name, icon, price }: ItemEntry): Result => ({
  href: `/items/${slug}`,
  name,
  detail: `Item, ${formatNumber(price)} souls`,
  picture: <ItemIcon item={{ icon }} sizes={PICTURE_SIZE} loading="eager" className="my-1.5 w-[50px] flex-none" />,
});

export function SearchBox({ heroes, items }: { heroes: readonly HeroEntry[]; items: readonly ItemEntry[] }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<number | null>(null);

  const text = query.trim();
  const results = [...findByName(heroes, text).map(heroResult), ...findByName(items, text).map(itemResult)];
  const showing = open && text !== '';
  const listed = showing && results.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  const show = () => {
    setOpen(true);
    setHighlighted(null);
  };

  const highlight = (index: number) => {
    setHighlighted(index);
    document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' });
  };

  const handleKey = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (text === '' || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!showing) {
      show();
      return;
    }
    if (results.length === 0) return;
    if (event.key === 'ArrowDown') highlight(((highlighted ?? -1) + 1) % results.length);
    if (event.key === 'ArrowUp') highlight(((highlighted ?? 0) - 1 + results.length) % results.length);
    if (event.key === 'Enter') {
      const chosen = results[highlighted ?? 0];
      if (!chosen) return;
      setOpen(false);
      router.push(chosen.href);
    }
  };

  return (
    <div role="search" className="relative w-full max-w-[680px]" onBlur={() => setOpen(false)}>
      <input
        type="text"
        role="combobox"
        aria-label="Search a hero or item"
        aria-autocomplete="list"
        aria-expanded={listed}
        aria-controls={listed ? listId : undefined}
        aria-activedescendant={listed && highlighted !== null ? optionId(highlighted) : undefined}
        placeholder="Search a hero or item"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          show();
        }}
        onFocus={show}
        onKeyDown={handleKey}
        className="h-[68px] w-full rounded-md bg-ink/90 px-6 text-[25px] shadow-[0_16px_40px_rgb(5_7_12/0.45)] placeholder:text-muted placeholder:opacity-100"
      />
      <div role="status">
        {showing && !listed && (
          <p onMouseDown={(event) => event.preventDefault()} className={`${PANEL} px-6 py-5 wrap-anywhere`}>
            Nothing found for “{text}”. Check the spelling, or type only the first few letters.
          </p>
        )}
      </div>
      {listed && (
        <div
          id={listId}
          role="listbox"
          aria-label="Results"
          onMouseDown={(event) => event.preventDefault()}
          className={PANEL}
        >
          {results.map(({ href, name, detail, picture }, index) => (
            <Link
              key={href}
              id={optionId(index)}
              href={href}
              role="option"
              aria-selected={index === highlighted}
              tabIndex={-1}
              onPointerMove={() => setHighlighted(index)}
              onClick={() => setOpen(false)}
              className="flex min-h-[62px] items-center gap-4 px-[18px] aria-selected:bg-amber/18"
            >
              {picture}
              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                <strong className="block text-[23px] leading-[1.05]">{name}</strong>
                <span className="block flex-none text-[18px] leading-[1.2] text-muted sm:text-[21px]">{detail}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
