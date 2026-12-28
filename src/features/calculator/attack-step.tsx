import type { Dispatch } from 'react';
import { helpsLaterHits, hitSwitchesOf, secondsLimit } from '@/damage/engine';
import type { Fight, FightRow, FightSetup } from '@/damage/fight';
import type { HeroRules } from '@/damage/model';
import { DAMAGE_FILL, DAMAGE_TEXT, strongestType } from './damage-look';
import type { Action } from './fight-state';
import { Icon } from './icons';
import { oneDecimal, whole } from './number-text';
import { dialsFor, type Dial } from './step-dials';
import { StepIcon } from './step-icon';
import { SwitchLine } from './switch-line';
import { workingLines } from './working-text';

const SMALL_BUTTON =
  'grid h-11 w-[27px] place-items-center rounded-sm transition-colors duration-250 hover:not-aria-disabled:bg-cream/24 aria-disabled:cursor-default aria-disabled:opacity-35';

const HELPS = 'Helps the hits after it';

function resultOf({ setup, hero, enemy, fight, row, index }: {
  setup: FightSetup;
  hero: HeroRules;
  enemy: HeroRules;
  fight: Fight;
  row: FightRow;
  index: number;
}): string {
  const { step } = row;
  if (row.total > 0) return fight.kill?.row === index ? `Kills ${enemy.name}` : `Leaves ${whole(row.healthAfter)}`;
  if (step.kind === 'gun') return 'Out of range';
  if (step.kind !== 'ability') return 'No damage here';
  const tier = setup.me.upgrades[step.ability];
  return helpsLaterHits({ ability: hero.abilities[step.ability], level: tier }) ? HELPS : 'No damage here';
}

function StepDial({ dial, name, onChange }: { dial: Dial; name: string; onChange: (step: Dial['less']) => void }) {
  return (
    <span role="group" aria-label={`${name}, ${dial.label}`} className="flex flex-none items-center rounded-sm bg-cream/9 max-[700px]:order-3">
      <button type="button" aria-label={`Fewer ${dial.label} for ${name}`} onClick={() => onChange(dial.less)} className={SMALL_BUTTON}>
        <Icon name="minus" size={16} stroke={2.8} />
      </button>
      <span aria-live="polite" className="min-w-[42px] text-center leading-[0.95]">
        <strong className="block text-[22px] font-bold">{oneDecimal(dial.value)}</strong>{' '}
        <span className="text-[16px] text-muted">{dial.label}</span>
      </span>
      <button type="button" aria-label={`More ${dial.label} for ${name}`} onClick={() => onChange(dial.more)} className={SMALL_BUTTON}>
        <Icon name="plus" size={16} stroke={2.8} />
      </button>
    </span>
  );
}

function Working({ setup, hero, enemy, row, dispatch }: {
  setup: FightSetup;
  hero: HeroRules;
  enemy: HeroRules;
  row: FightRow;
  dispatch: Dispatch<Action>;
}) {
  const ability = row.step.kind === 'ability' ? hero.abilities[row.step.ability] : null;
  return (
    <div className="mt-2 mb-1.5 ml-[52px]">
      <ul>
        {row.parts.map(({ label, type, damage, count }) => (
          <li key={`${type} ${label}`} className="flex gap-3 py-[3px]">
            <span aria-hidden="true" className={`mt-2 size-3 flex-none rounded-[2px] ${DAMAGE_FILL[type]}`} />
            <span className="min-w-0 flex-1">
              {label}
              {count > 1 && ` x ${count}`}
            </span>
            <strong className="font-bold">{whole(damage)}</strong>
          </li>
        ))}
      </ul>
      {workingLines({ row, enemy: enemy.name, distance: setup.distance, ability }).map((line) => (
        <p key={line} className="mt-1.5 text-[19px] leading-[1.2] text-muted">
          {line}
        </p>
      ))}
      {ability &&
        hitSwitchesOf({ setup, row }).map(({ key, name, when, isOn }) => (
          <SwitchLine
            key={key}
            isOn={isOn}
            onFlip={() => dispatch({ type: 'setSwitch', side: 'me', key, isOn: !isOn })}
            className="mt-1 min-h-[46px] w-full leading-[1.1]"
          >
            <span className="font-semibold">{name}</span> <span className="text-[18px] text-muted">{when}</span>
          </SwitchLine>
        ))}
    </div>
  );
}

export function AttackStepLine({
  setup,
  hero,
  enemy,
  fight,
  row,
  index,
  stepKey,
  name,
  isOpen,
  onRemove,
  dispatch,
}: {
  setup: FightSetup;
  hero: HeroRules;
  enemy: HeroRules;
  fight: Fight;
  row: FightRow;
  index: number;
  stepKey: number;
  name: string;
  isOpen: boolean;
  onRemove: () => void;
  dispatch: Dispatch<Action>;
}) {
  const { step, total } = row;
  const { rules, me } = setup;
  const result = resultOf({ setup, hero, enemy, fight, row, index });
  const dials = dialsFor({
    step,
    hero,
    tier: step.kind === 'ability' ? me.upgrades[step.ability] : 0,
    longest: secondsLimit({ rules, loadout: me, step }),
  });

  return (
    <li className="border-t border-cream/13 py-[11px]">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="grid w-[38px] flex-none place-items-center">
          <StepIcon step={step} hero={hero} items={rules.items} size="large" />
        </span>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => dispatch({ type: 'toggleStep', key: stepKey })}
          className="min-h-11 min-w-0 flex-[1_1_108px] max-[700px]:basis-[130px] rounded-sm text-left leading-[1.05] transition-colors duration-250 hover:text-amber"
        >
          <span className="block text-[24px] font-bold max-[700px]:text-[21px]">{name}</span>{' '}
          <span className="mt-0.5 block text-[18px] text-muted">{result}</span>
        </button>
        {dials.map((dial) => (
          <StepDial
            key={dial.id}
            dial={dial}
            name={name}
            onChange={(changed) => dispatch({ type: 'changeStep', key: stepKey, step: changed })}
          />
        ))}
        <strong
          className={`min-w-16 flex-none text-right leading-none font-bold ${total > 0 ? `text-[32px] ${DAMAGE_TEXT[strongestType(row.byType)]}` : 'text-[22px] text-muted'}`}
        >
          {result === HELPS ? 'Boost' : whole(total)}
        </strong>
        <span className="flex flex-none max-[700px]:order-4 max-[700px]:ml-auto">
          <button
            type="button"
            aria-label={`Move ${name} earlier`}
            title="Move earlier"
            aria-disabled={index === 0}
            onClick={() => dispatch({ type: 'moveStepEarlier', key: stepKey })}
            className={SMALL_BUTTON}
          >
            <Icon name="up" size={18} stroke={2.6} />
          </button>
          <button type="button" data-remove aria-label={`Remove ${name}`} title="Remove" onClick={onRemove} className={SMALL_BUTTON}>
            <Icon name="cross" size={18} stroke={2.6} />
          </button>
        </span>
      </div>
      {isOpen && <Working setup={setup} hero={hero} enemy={enemy} row={row} dispatch={dispatch} />}
    </li>
  );
}
