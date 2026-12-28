import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { matchName } from '@/components/search-name';
import type { HeroRules } from '@/damage/model';
import { Portrait } from '@/features/heroes/portrait';

export function HeroPicker({
  opener,
  title,
  heroes,
  chosen,
  onChoose,
  onClose,
}: {
  opener: HTMLElement;
  title: string;
  heroes: readonly HeroRules[];
  chosen: string;
  onChoose: (hero: string) => void;
  onClose: () => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const isSearching = query.trim() !== '';
  const found = isSearching ? heroes.filter(({ name }) => matchName({ name, query }) !== null) : heroes;

  useEffect(() => {
    field.current?.focus();
    return () => opener.focus();
  }, [opener]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      onKeyDown={onKeyDown}
      className="absolute inset-x-0 top-0 z-20 min-h-full animate-unroll bg-ink px-gutter pt-[18px] pb-[34px] shadow-[0_40px_60px_rgb(5_7_12/0.8)]"
    >
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 className="text-[38px] leading-none font-bold">{title}</h2>
          <div className="flex flex-[0_1_440px] gap-3">
            <input
              ref={field}
              type="text"
              aria-label="Find a hero"
              placeholder="Find a hero"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !isSearching || !found[0]) return;
                event.preventDefault();
                onChoose(found[0].slug);
              }}
              className="h-12 min-w-0 flex-1 rounded-sm bg-[#1b1f28] px-4 placeholder:text-muted placeholder:opacity-100"
            />
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 rounded-sm bg-cream/14 px-[18px] font-semibold transition-colors duration-250 hover:bg-cream/24"
            >
              Close
            </button>
          </div>
        </div>
        <div
          role="group"
          aria-label={title}
          className="grid grid-cols-11 gap-2 max-[860px]:grid-cols-[repeat(auto-fill,minmax(58px,1fr))]"
        >
          {found.map((hero) => (
            <button
              key={hero.slug}
              type="button"
              aria-pressed={hero.slug === chosen}
              title={hero.name}
              onClick={() => onChoose(hero.slug)}
              className="min-w-0 self-start overflow-hidden rounded-sm bg-cream/10 transition-[transform,background-color] duration-400 ease-settle hover:-translate-y-1 hover:scale-106 hover:bg-cream/30 aria-pressed:bg-amber aria-pressed:text-coal"
            >
              <Portrait hero={hero} sizes="100px" eager className="block aspect-[280/380] w-full object-cover" />
              <span className="block px-1 pt-0.5 pb-[5px] text-[16px] leading-[1.1] font-semibold max-[860px]:px-0.5 max-[860px]:text-center max-[860px]:text-[15px]">{hero.name}</span>
            </button>
          ))}
        </div>
        <p role="status" className={found.length === 0 ? 'my-2.5' : 'sr-only'}>
          {found.length === 0 ? 'No hero has that name. Try fewer letters.' : isSearching && `${found.length} found`}
        </p>
      </div>
    </div>
  );
}
