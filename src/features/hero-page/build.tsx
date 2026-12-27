import type { Ability } from '@/abilities';
import type { HeroBuild } from '@/builds';
import type { Hero } from '@/catalog/schema';
import { formatNumber } from '@/components/format';
import { BuildAbilities } from './build-abilities';
import { BuildPhases } from './build-phases';

export function Build({
  hero,
  build,
  abilities,
  days,
}: {
  hero: Hero;
  build: HeroBuild;
  abilities: readonly Ability[];
  days: number;
}) {
  const isKnown = build.early.length + build.middle.length + build.late.length > 0;
  const maxOrder = build.upgradeOrder.flatMap((id) => abilities.find((ability) => ability.id === id) ?? []);

  return (
    <section
      id="build"
      aria-label="Build"
      className="scroll-mt-[58px] px-gutter py-[clamp(48px,6vw,84px)]"
    >
      <div className="mb-[clamp(30px,3.4vw,46px)] flex flex-wrap items-end justify-between gap-x-14 gap-y-9">
        <div>
          <h2 className="text-[clamp(50px,6vw,84px)] leading-[0.86] font-bold tracking-[-0.025em]">
            Build
          </h2>
          <p className="mt-4 text-pretty">
            {isKnown
              ? `What high-rank players buy, from ${formatNumber(build.games)} games in the last ${days} days.`
              : `Too few high-rank ${hero.name} games in the last ${days} days to show a build.`}
          </p>
        </div>
        {isKnown && maxOrder.length > 0 && <BuildAbilities maxOrder={maxOrder} />}
      </div>
      {isKnown && <BuildPhases build={build} />}
    </section>
  );
}
