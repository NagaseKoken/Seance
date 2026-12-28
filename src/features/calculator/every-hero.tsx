import { memo, useDeferredValue, useMemo, useState, type Dispatch } from 'react';
import { Segmented } from '@/components/segmented';
import { rankHeroes } from '@/damage/engine';
import type { FightSetup, HeroOutcome } from '@/damage/fight';
import { Portrait } from '@/features/heroes/portrait';
import type { Action } from './fight-state';
import { whole } from './number-text';

const BUTTON = 'min-h-[46px] bg-cream/10 px-[16px]';
const ENEMY_ITEMS = [
  { value: 'same', label: 'With the same items', className: BUTTON },
  { value: 'none', label: 'With no items', className: BUTTON },
] as const;

function summary({ outcomes, level }: { outcomes: readonly HeroOutcome[]; level: number }): string {
  const deaths = outcomes.filter(({ fight }) => fight.kill !== null).length;
  if (deaths === 0) return 'Nobody dies to it. Pick a hero to make them the enemy.';
  return `It kills ${deaths} of ${outcomes.length} heroes at level ${level}. Pick one to make them the enemy.`;
}

function Outcome({
  outcome: { hero, fight },
  isEnemy,
  onChoose,
}: {
  outcome: HeroOutcome;
  isEnemy: boolean;
  onChoose: () => void;
}) {
  const isDead = fight.kill !== null;
  const share = Math.min(1, fight.total / (fight.maxHealth + fight.shield));
  return (
    <button
      type="button"
      aria-label={`${hero.name} ${isDead ? 'dies' : `is left with ${whole(fight.healthLeft)} health`}`}
      aria-pressed={isEnemy}
      onClick={onChoose}
      className="flex min-h-[62px] min-w-0 items-center gap-3 rounded-sm px-2 py-[5px] text-left transition-colors duration-250 hover:bg-cream/10 aria-pressed:bg-cream/12"
    >
      <span className="h-[52px] w-12 flex-none overflow-hidden rounded-sm bg-cream/12">
        <Portrait hero={hero} sizes="64px" className="block h-auto w-full" />
      </span>
      <span className="min-w-0 flex-1 leading-[1.05]">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-semibold">{hero.name}</span>
          <span className={`flex-none text-[19px] font-semibold ${isDead ? 'text-amber' : 'text-vitality'}`}>
            {isDead ? 'Dies' : `${whole(fight.healthLeft)} left`}
          </span>
        </span>
        <span className="mt-[7px] block h-2 overflow-hidden rounded-[3px] bg-vitality">
          <span
            style={{ width: `${share * 100}%` }}
            className="block h-full bg-amber transition-[width] duration-500 ease-settle"
          />
        </span>
      </span>
    </button>
  );
}

export const EveryHero = memo(function EveryHero({
  setup,
  dispatch,
}: {
  setup: FightSetup;
  dispatch: Dispatch<Action>;
}) {
  const [enemyItems, setEnemyItems] = useState<'same' | 'none'>('same');
  const keepsItems = useDeferredValue(enemyItems) === 'same';
  const outcomes = useMemo(() => rankHeroes({ setup, keepsItems }), [setup, keepsItems]);

  return (
    <section aria-label="Every hero" className="px-gutter pt-[72px]">
      <div className="flex flex-wrap items-end justify-between gap-x-[30px] gap-y-3.5">
        <div>
          <h2 className="text-[clamp(38px,3.8vw,54px)] leading-none font-bold tracking-[-0.01em]">
            The same attack on every hero
          </h2>
          <p className="mt-2 text-[22px] text-muted">{summary({ outcomes, level: setup.enemy.level })}</p>
        </div>
        <Segmented
          label="Enemy items"
          segments={ENEMY_ITEMS}
          value={enemyItems}
          onChange={setEnemyItems}
          className="flex-wrap gap-2"
        />
      </div>
      <div className="mt-[22px] grid grid-cols-4 gap-x-[clamp(18px,2vw,32px)] gap-y-0.5 max-[1180px]:grid-cols-3 max-[860px]:grid-cols-1">
        {outcomes.map((outcome) => (
          <Outcome
            key={outcome.hero.slug}
            outcome={outcome}
            isEnemy={outcome.hero.slug === setup.enemy.hero}
            onChoose={() => dispatch({ type: 'chooseHero', side: 'enemy', hero: outcome.hero.slug })}
          />
        ))}
      </div>
    </section>
  );
});
