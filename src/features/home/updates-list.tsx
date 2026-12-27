import { Portrait } from '@/features/heroes/portrait';
import type { GameUpdate } from '@/updates';
import { describeUpdate } from '@/updates/select';
import { SectionHeading } from './section-heading';

const FACES = 4;

export function UpdatesList({ updates }: { updates: readonly GameUpdate[] }) {
  return (
    <section aria-label="What changed in the game" className="@container">
      <SectionHeading>What changed in the game</SectionHeading>
      <ul className="flex flex-col gap-1">
        {updates.map((update) => (
          <li key={update.id}>
            <a
              href={update.url}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-20 items-center justify-between gap-4 overflow-hidden rounded-sm bg-cream/5 px-[18px] transition-colors duration-250 hover:bg-cream/11"
            >
              <span className="py-2">
                <time dateTime={update.publishedAt} className="block text-[24px] leading-[1.1] font-bold">
                  {update.dateLabel}
                </time>
                <span className="block text-pretty text-muted">{describeUpdate(update)}</span>
                <span className="sr-only">(opens in a new tab)</span>
              </span>
              {update.heroes.length > 0 && (
                <span className="flex h-[74px] flex-none self-end overflow-hidden">
                  {update.heroes.slice(0, FACES).map((hero) => (
                    <Portrait
                      key={hero.slug}
                      hero={hero}
                      sizes="56px"
                      className="h-[76px] w-14 mask-x-from-82% mask-x-to-100% @max-lg:nth-[n+4]:hidden @max-md:nth-[n+3]:hidden"
                    />
                  ))}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
