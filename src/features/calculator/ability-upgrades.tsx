import type { Dispatch } from 'react';
import type { Upgrades } from '@/damage/fight';
import type { AbilityIndex, FourAbilities, Tier } from '@/damage/model';
import { AbilityIcon } from '@/features/hero-page/ability-icon';
import type { Action, Side } from './fight-state';

const ABILITIES = [0, 1, 2, 3] as const satisfies readonly AbilityIndex[];
const TIERS = [
  { tier: 1, place: 0 },
  { tier: 2, place: 1 },
  { tier: 3, place: 2 },
] as const satisfies readonly { tier: Tier; place: number }[];

export function AbilityUpgrades({
  side,
  abilities,
  upgrades,
  dispatch,
}: {
  side: Side;
  abilities: FourAbilities;
  upgrades: Upgrades;
  dispatch: Dispatch<Action>;
}) {
  return (
    <>
      <h3 className="mt-[26px] text-[24px] font-bold">Ability upgrades</h3>
      <div className="mt-1">
        {ABILITIES.map((index) => {
          const ability = abilities[index];
          return (
            <div key={ability.id} role="group" aria-label={ability.name} className="flex min-h-[50px] items-center gap-3">
              <AbilityIcon icon={ability.icon} isLit={false} sizes="48px" className="w-9 flex-none" />
              <span className="min-w-0 flex-1 leading-[1.05] font-semibold">{ability.name}</span>
              <span className="flex flex-none">
                {TIERS.map(({ tier, place }) => {
                  const label = `Upgrade ${tier}: ${ability.upgrades[place]}`;
                  return (
                    <button
                      key={tier}
                      type="button"
                      aria-label={label}
                      title={label}
                      aria-pressed={upgrades[index] >= tier}
                      onClick={() => dispatch({ type: 'pressUpgrade', side, ability: index, tier })}
                      className="group grid h-11 w-[34px] place-items-center"
                    >
                      <span className="block size-[15px] rotate-45 rounded-[2px] bg-cream/20 transition-[scale,background-color] duration-250 group-hover:scale-120 group-aria-pressed:bg-amber" />
                    </button>
                  );
                })}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
