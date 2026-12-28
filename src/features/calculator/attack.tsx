import { useRef, type Dispatch } from 'react';
import { flushSync } from 'react-dom';
import { stepName, stepOptions } from '@/damage/engine';
import type { Fight, FightSetup } from '@/damage/fight';
import type { HeroRules } from '@/damage/model';
import { AttackStepLine } from './attack-step';
import type { Action, AttackStep } from './fight-state';
import { StepIcon } from './step-icon';

export function Attack({
  setup,
  hero,
  enemy,
  fight,
  steps,
  openStep,
  dispatch,
}: {
  setup: FightSetup;
  hero: HeroRules;
  enemy: HeroRules;
  fight: Fight;
  steps: readonly AttackStep[];
  openStep: number | null;
  dispatch: Dispatch<Action>;
}) {
  const adders = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const { rules, me } = setup;

  const remove = ({ key, index }: { key: number; index: number }) => {
    flushSync(() => dispatch({ type: 'removeStep', key }));
    const removers = list.current?.querySelectorAll<HTMLElement>('[data-remove]');
    const next = removers?.[index] ?? removers?.[index - 1] ?? adders.current?.querySelector<HTMLElement>('button');
    next?.focus();
  };

  return (
    <>
      <h2 className="text-[32px] leading-none font-bold">Your attack</h2>
      <p className="mt-1.5 text-muted">Add hits in the order you land them. Earlier hits can make later ones stronger.</p>
      <div ref={adders} role="group" aria-label="Add to the attack" className="mt-4 flex flex-wrap gap-2">
        {stepOptions({ rules, loadout: me }).map(({ step, name }) => (
          <button
            key={name}
            type="button"
            aria-label={`Add ${name}`}
            onClick={() => dispatch({ type: 'addStep', step })}
            className="flex min-h-12 items-center gap-2 rounded-sm bg-cream/10 pr-3.5 pl-[9px] text-[19px] font-semibold transition-colors duration-250 hover:bg-cream/24"
          >
            <StepIcon step={step} hero={hero} items={rules.items} size="small" />
            {name}
          </button>
        ))}
      </div>
      {steps.length === 0 && <p className="my-7 text-[24px]">Nothing in the attack yet. Add the gun or an ability above.</p>}
      <ol ref={list} className="mt-[18px]">
        {fight.rows.map((row, index) => {
          const key = steps[index]?.key;
          if (key === undefined) return null;
          return (
            <AttackStepLine
              key={key}
              setup={setup}
              hero={hero}
              enemy={enemy}
              fight={fight}
              row={row}
              index={index}
              stepKey={key}
              name={stepName({ rules, hero: me.hero, step: row.step })}
              isOpen={openStep === key}
              onRemove={() => remove({ key, index })}
              dispatch={dispatch}
            />
          );
        })}
      </ol>
    </>
  );
}
