import type { Item } from '@/catalog/schema';
import { partsOf, upgradesOf } from '@/catalog';
import { formatNumber, formatPercent } from '@/components/format';
import type { ItemRate } from '@/stats/summarize';
import { ItemIcon } from './item-icon';
import { ItemLink } from './item-link';
import { KIND_COLOR, KIND_LABEL } from './kinds';

function RelatedItems({ title, items, wide }: { title: string; items: readonly Item[]; wide: boolean }) {
  return (
    <section>
      <h3 className="mb-1.5 text-[19px] leading-[1.1] text-muted">{title}</h3>
      <ul className={`grid gap-x-[18px] gap-y-0.5 ${wide ? 'grid-cols-2' : ''}`}>
        {items.map((item) => (
          <li key={item.slug}>
            <ItemLink
              slug={item.slug}
              className="group flex items-center gap-2.5 py-1 text-[19px] leading-[1.05] font-semibold transition-colors hover:text-amber"
            >
              <ItemIcon
                item={item}
                sizes="48px"
                className="w-12 flex-none transition-transform duration-[350ms] ease-settle group-hover:scale-110 group-hover:-rotate-3"
              />
              {item.name}
            </ItemLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-[19px] leading-[1.1] text-muted">{label}</dt>
      <dd className="text-[28px] leading-[1.05] font-bold">{value}</dd>
    </div>
  );
}

export async function ItemDetails({ item, rate, days }: { item: Item; rate: ItemRate | undefined; days: number }) {
  const [parts, upgrades] = await Promise.all([partsOf(item), upgradesOf(item)]);
  const related = [
    { title: 'Built from', items: parts },
    { title: 'Builds into', items: upgrades },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="relative px-[26px] py-6">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[330px] overflow-hidden mask-linear-180 mask-linear-from-30% mask-linear-to-100%">
        <ItemIcon
          item={item}
          sizes="64px"
          loading="eager"
          className="absolute -top-[34%] -left-[20%] w-[140%] max-w-none animate-dim blur-[30px] brightness-50 saturate-125"
        />
      </div>
      <div className="relative flex items-end gap-5">
        <ItemIcon
          item={item}
          sizes="176px"
          alt={item.name}
          loading="eager"
          className="w-[140px] flex-none animate-flip shadow-[0_20px_44px_rgb(5_7_12/0.6)] sm:w-44"
        />
        <div className="min-w-0 animate-fall leading-[1.15] [--delay:0.08s]">
          <p className="text-[38px] leading-none font-bold">
            {formatNumber(item.price)} <span className="text-[22px] font-semibold">souls</span>
          </p>
          <p
            className={`relative isolate mt-[7px] w-fit text-[23px] font-semibold before:absolute before:-inset-x-2 before:-inset-y-1 before:-z-1 before:rounded-sm before:bg-ink/70 ${KIND_COLOR[item.kind]}`}
          >
            {KIND_LABEL[item.kind]}
          </p>
          {item.pressToUse && <p className="mt-[7px] font-semibold">Press to use</p>}
          {item.cooldownSeconds !== null && <p>{item.cooldownSeconds} second cooldown</p>}
        </div>
      </div>
      <div className="relative animate-fall [--delay:0.14s]">
        <h2 className="mt-5 text-[46px] leading-[0.94] font-bold tracking-[-0.015em] text-balance">{item.name}</h2>
        <p className="mt-3 text-[26px] leading-[1.18] text-pretty">{item.description}</p>
      </div>
      <div className="relative animate-fall [--delay:0.2s]">
        {item.stats.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-x-[18px] gap-y-3">
            {item.stats.map((stat) => (
              <Figure key={`${stat.label} ${stat.value}`} value={stat.value} label={stat.label} />
            ))}
          </dl>
        )}
        {related.length > 0 && (
          <div className={`mt-5 grid gap-x-[18px] gap-y-4 ${related.length > 1 ? 'grid-cols-2' : ''}`}>
            {related.map((group) => (
              <RelatedItems key={group.title} {...group} wide={related.length === 1} />
            ))}
          </div>
        )}
        <div className="mt-[18px] rounded-[5px] bg-cream/6 px-3.5 py-3">
          {rate ? (
            <>
              <dl className="grid grid-cols-2 gap-x-3.5">
                <Figure value={formatPercent(rate.winRate)} label="Win rate" />
                <Figure value={formatPercent(rate.buyRate)} label="How often bought" />
              </dl>
              <p className="mt-2 text-[17px] leading-[1.2] text-pretty text-muted">
                Last {days} days. Win rate is for players who bought it.
              </p>
            </>
          ) : (
            <p className="text-muted">No matches with this item in the last {days} days.</p>
          )}
        </div>
      </div>
    </div>
  );
}
