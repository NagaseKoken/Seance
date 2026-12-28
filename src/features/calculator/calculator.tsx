'use client';

import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { InlineScript } from '@/components/inline-script';
import { simulate, stepName } from '@/damage/engine';
import type { Rules } from '@/damage/model';
import { Attack } from './attack';
import { EveryHero } from './every-hero';
import { FightBackdrop } from './fight-backdrop';
import { HIDE_FIGHT_UNTIL_ADDRESS_IS_READ } from './fight-address';
import { findHeroRules } from './fight-state';
import { HowSure } from './how-sure';
import type { OpenShop } from './item-slots';
import { ItemShop } from './item-shop';
import { RangeAndGun } from './range-and-gun';
import { SideColumn } from './side-column';
import { Stage } from './stage';
import { useFight } from './use-fight';

const LOOK = [
  { name: '--my-look-x', axis: 'x', pixels: -26 },
  { name: '--enemy-look-x', axis: 'x', pixels: 26 },
  { name: '--look-y', axis: 'y', pixels: -12 },
  { name: '--scene-x', axis: 'x', pixels: 12 },
  { name: '--scene-y', axis: 'y', pixels: 8 },
] as const;

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useLook() {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const look = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || prefersStillness()) return;
      const from = { x: event.clientX / window.innerWidth - 0.5, y: event.clientY / window.innerHeight - 0.5 };
      for (const { name, axis, pixels } of LOOK) scene.current?.style.setProperty(name, `${from[axis] * pixels}px`);
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => window.removeEventListener('pointermove', look);
  }, []);
  return scene;
}

function heroOf(rules: Rules, slug: string) {
  const hero = findHeroRules(rules, slug);
  if (!hero) throw new Error(`The game data has no hero called ${slug}`);
  return hero;
}

export function Calculator({ rules }: { rules: Rules }) {
  const { state, setup, dispatch, addressRead } = useFight(rules);
  const { me, enemy, shop } = state;
  const fight = useMemo(() => simulate(setup), [setup]);
  const lateSetup = useDeferredValue(setup);
  const scene = useLook();
  const shopHeading = useRef<HTMLHeadingElement>(null);
  const shopOpener = useRef<HTMLElement>(null);
  const hero = heroOf(rules, me.hero);
  const enemyHero = heroOf(rules, enemy.hero);

  const openShop: OpenShop = ({ side, slot, opener }) => {
    shopOpener.current = opener;
    flushSync(() => dispatch({ type: 'openShop', side, slot }));
    const heading = shopHeading.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const { top } = heading.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight / 2) {
      heading.scrollIntoView({ block: 'start', behavior: prefersStillness() ? 'auto' : 'smooth' });
    }
  };

  const closeShop = () => {
    flushSync(() => dispatch({ type: 'closeShop' }));
    shopOpener.current?.focus();
  };

  const column = { rules, steps: setup.steps, shop, onOpenShop: openShop, dispatch };

  return (
    <main suppressHydrationWarning className="tabular-nums lining-nums">
      <InlineScript html={HIDE_FIGHT_UNTIL_ADDRESS_IS_READ} />
      <div ref={scene} className={addressRead ? undefined : 'in-data-waiting:min-h-dvh in-data-waiting:*:hidden'}>
        <FightBackdrop />
        <Stage
          heroes={rules.heroes}
          me={{ hero, level: me.level }}
          enemy={{ hero: enemyHero, level: enemy.level }}
          fight={fight}
          names={setup.steps.map((step) => stepName({ rules, hero: me.hero, step }))}
          dispatch={dispatch}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.72fr)_minmax(0,1fr)] items-start gap-[clamp(24px,2.6vw,40px)] px-gutter pt-11 max-[1180px]:grid-cols-2 max-[860px]:grid-cols-1">
          <SideColumn {...column} side="me" hero={hero} loadout={me} stats={fight.me} />
          <section
            aria-label={shop ? 'Items' : 'Your attack'}
            className="min-w-0 rounded-md bg-panel px-[clamp(16px,2vw,28px)] pt-[26px] pb-7 max-[1180px]:-order-1 max-[1180px]:col-span-full max-[860px]:order-none"
          >
            {shop ? (
              <ItemShop
                setup={setup}
                shop={shop}
                shelf={state.shelf}
                heroName={shop.side === 'me' ? hero.name : enemyHero.name}
                heading={shopHeading}
                onClose={closeShop}
                dispatch={dispatch}
              />
            ) : (
              <>
                <Attack
                  setup={setup}
                  hero={hero}
                  enemy={enemyHero}
                  fight={fight}
                  steps={state.steps}
                  openStep={state.openStep}
                  dispatch={dispatch}
                />
                <RangeAndGun setup={lateSetup} distance={state.distance} enemyName={enemyHero.name} dispatch={dispatch} />
              </>
            )}
          </section>
          <SideColumn {...column} side="enemy" hero={enemyHero} loadout={enemy} stats={fight.enemy} />
        </div>
        <EveryHero setup={lateSetup} dispatch={dispatch} />
        <HowSure setup={setup} />
      </div>
    </main>
  );
}
