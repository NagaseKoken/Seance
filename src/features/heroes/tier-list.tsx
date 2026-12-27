import { columnsFor, type TierGroup } from './browse';
import { cssVariables, delayBy } from '@/components/css-variables';
import { HeroCard } from './hero-card';

const PHONE_COLUMNS = 4;

const LEAD = {
  tablet: { fewest: 5, most: 6 },
  laptop: { fewest: 5, most: 8 },
  desktop: { fewest: 5, most: 9 },
} as const;
const REST = {
  tablet: { fewest: 6, most: 8 },
  laptop: { fewest: 8, most: 12 },
  desktop: { fewest: 10, most: 15 },
} as const;

const LETTER = {
  lead: 'md:self-end md:pb-[0.045em] md:text-[clamp(150px,25.5vw,380px)]',
  row: 'md:self-start md:pt-[0.32em] md:text-[clamp(130px,17vw,250px)]',
} as const;
const ONE_ROW_LETTER = {
  laptop: 'min-[74rem]:self-end min-[74rem]:pt-0 min-[74rem]:pb-[0.045em]',
  desktop: 'min-[79rem]:self-end min-[79rem]:pt-0 min-[79rem]:pb-[0.045em]',
} as const;

const phoneLetterRows = (count: number) => (count > PHONE_COLUMNS - 1 && (count + 1) % PHONE_COLUMNS !== 0 ? 2 : 1);

function TierRow({ tier, standings, order }: TierGroup & { order: number }) {
  const look = tier === 'S' ? 'lead' : 'row';
  const columns = look === 'lead' ? LEAD : REST;
  const count = standings.length;
  return (
    <section
      aria-label={`${tier} tier`}
      className="grid grid-cols-4 gap-y-3.5 md:grid-cols-[clamp(84px,13.4vw,196px)_minmax(0,1fr)] md:items-end"
      style={cssVariables({
        '--letter-rows': phoneLetterRows(count),
        '--tablet': columnsFor({ count, ...columns.tablet }),
        '--laptop': columnsFor({ count, ...columns.laptop }),
        '--desktop': columnsFor({ count, ...columns.desktop }),
      })}
    >
      <h2
        style={delayBy(0.1 + order * 0.1)}
        className={`-ml-1 row-[span_var(--letter-rows)] animate-stamp self-center text-[clamp(120px,40vw,250px)] leading-[0.66] font-bold tracking-[-0.08em] md:row-auto md:ml-0 md:tracking-[-0.05em] ${LETTER[look]} ${count <= columns.laptop.most ? ONE_ROW_LETTER.laptop : ''} ${count <= columns.desktop.most ? ONE_ROW_LETTER.desktop : ''}`}
      >
        {tier}
      </h2>
      <div className="contents md:grid md:grid-cols-[repeat(var(--tablet),minmax(0,1fr))] md:gap-y-[18px] min-[74rem]:grid-cols-[repeat(var(--laptop),minmax(0,1fr))] min-[79rem]:grid-cols-[repeat(var(--desktop),minmax(0,1fr))]">
        {standings.map(({ hero, winRate }, index) => (
          <HeroCard
            key={hero.slug}
            hero={hero}
            winRate={winRate}
            look={look}
            delay={0.2 + order * 0.12 + index * 0.045}
            eager={order === 0}
          />
        ))}
      </div>
    </section>
  );
}

export function TierList({ groups }: { groups: readonly TierGroup[] }) {
  return (
    <div className="group/crowd mt-[clamp(30px,2.2vw,40px)] flex flex-col gap-[clamp(30px,3.4vw,50px)]">
      {groups.map((group, order) => (
        <TierRow key={group.tier} {...group} order={order} />
      ))}
    </div>
  );
}
