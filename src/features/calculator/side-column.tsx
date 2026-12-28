import type { Dispatch } from 'react';
import { countersOf, switchesOf } from '@/damage/engine';
import type { Loadout, SideStats, Step } from '@/damage/fight';
import type { HeroRules, Rules } from '@/damage/model';
import { AbilityUpgrades } from './ability-upgrades';
import { Counters } from './counters';
import type { Action, Shop, Side } from './fight-state';
import { ItemSlots, type OpenShop } from './item-slots';
import { whole } from './number-text';
import { SideStatList } from './side-stats';
import { Slider } from './slider';
import { SwitchLine } from './switch-line';

const TEXT = {
  me: { title: 'You', role: 'attacking', switches: 'What is active' },
  enemy: { title: 'Enemy', role: 'defending', switches: 'Their protection' },
} as const;

export function SideColumn({
  side,
  rules,
  hero,
  loadout,
  steps,
  stats,
  shop,
  onOpenShop,
  dispatch,
}: {
  side: Side;
  rules: Rules;
  hero: HeroRules;
  loadout: Loadout;
  steps: readonly Step[];
  stats: SideStats;
  shop: Shop | null;
  onOpenShop: OpenShop;
  dispatch: Dispatch<Action>;
}) {
  const { title, role, switches: switchesTitle } = TEXT[side];
  const switches = switchesOf({ rules, loadout, role, steps });
  const { level } = loadout;

  return (
    <section aria-label={`${title}: ${hero.name}`} className="min-w-0">
      <h2 className="text-[32px] leading-none font-bold">
        {title}: {hero.name}
      </h2>
      <p className="mt-3 flex items-baseline justify-between gap-3">
        <strong className="text-[24px] font-bold">Level {level}</strong>
        <span className="text-[19px] text-muted">{whole(rules.soulsForLevel[level - 1] ?? 0)} souls earned</span>
      </p>
      <Slider
        label={side === 'me' ? 'Your level' : 'Enemy level'}
        valueText={`Level ${level}`}
        value={level}
        max={rules.soulsForLevel.length}
        onChange={(chosen) => dispatch({ type: 'setLevel', side, level: chosen })}
      />
      <ItemSlots side={side} rules={rules} owned={loadout.items} shop={shop} onOpen={onOpenShop} />
      <AbilityUpgrades side={side} abilities={hero.abilities} upgrades={loadout.upgrades} dispatch={dispatch} />
      <Counters side={side} counters={countersOf({ rules, loadout, role })} dispatch={dispatch} />
      {switches.length > 0 && (
        <>
          <h3 className="mt-[26px] text-[24px] font-bold">{switchesTitle}</h3>
          <div className="mt-1">
            {switches.map(({ key, name, when, isOn }) => (
              <SwitchLine
                key={key}
                isOn={isOn}
                onFlip={() => dispatch({ type: 'setSwitch', side, key, isOn: !isOn })}
                className="-mx-2 min-h-[52px] w-[calc(100%+16px)] px-2 py-[5px]"
              >
                <span className="block leading-[1.05] font-semibold">{name}</span>{' '}
                <span className="mt-0.5 block text-[18px] leading-[1.05] text-muted">{when}</span>
              </SwitchLine>
            ))}
          </div>
        </>
      )}
      <SideStatList side={side} stats={stats} />
    </section>
  );
}
