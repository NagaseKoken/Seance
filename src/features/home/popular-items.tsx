import Link from 'next/link';
import type { Item } from '@/catalog/schema';
import { formatPercent } from '@/components/format';
import { ItemIcon } from '@/features/items/item-icon';
import type { ItemRate } from '@/stats/summarize';
import { SectionHeading } from './section-heading';

const SHOWN = 6;

export function PopularItems({ items, rates }: { items: readonly Item[]; rates: Readonly<Record<string, ItemRate>> }) {
  const popular = items
    .flatMap((item) => {
      const rate = rates[item.slug];
      return rate ? [{ item, buyRate: rate.buyRate }] : [];
    })
    .toSorted((a, b) => b.buyRate - a.buyRate)
    .slice(0, SHOWN);

  return (
    <section aria-label="Items people buy most">
      <SectionHeading link={{ href: '/items', label: `All ${items.length} items` }}>Items people buy most</SectionHeading>
      <ul className="grid grid-cols-2 gap-x-[clamp(12px,1.8vw,28px)] gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
        {popular.map(({ item, buyRate }) => (
          <li key={item.slug}>
            <Link href={`/items/${item.slug}`} className="group block transition-colors hover:text-amber">
              <ItemIcon
                item={item}
                sizes="(min-width: 1024px) 15vw, (min-width: 640px) 30vw, 45vw"
                className="w-full shadow-[0_10px_24px_rgb(5_7_12/0.5)] transition-transform duration-500 ease-settle group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-active:scale-[0.98]"
              />
              <strong className="mt-3 block text-[23px] leading-[1.05]">{item.name}</strong>
              <span className="mt-1 block text-[18px] leading-[1.2] text-muted">{formatPercent(buyRate)} of players</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
