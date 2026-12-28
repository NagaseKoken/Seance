import { hitsAt } from '@/damage/engine';
import type { Step } from '@/damage/fight';
import type { HeroRules, Tier } from '@/damage/model';
import { MOST } from './fight-state';

export interface Dial {
  id: 'bullets' | 'headshots' | 'times' | 'seconds';
  label: string;
  value: number;
  less: Step;
  more: Step;
}

const toTenth = (value: number) => Math.round(value * 10) / 10;

const atLeastOne = (value: number) => Math.max(1, value);

const hitsHeads = (hero: HeroRules, gun: number) => hero.guns[gun]?.headshotMultiplier != null;

export function dialsFor({
  step,
  hero,
  tier,
  longest,
}: {
  step: Step;
  hero: HeroRules;
  tier: 0 | Tier;
  longest: number | null;
}): Dial[] {
  if (step.kind === 'gun') {
    const { bullets, headshots } = step;
    const fewer = atLeastOne(bullets - 1);
    const dials: Dial[] = [
      {
        id: 'bullets',
        label: bullets === 1 ? 'bullet' : 'bullets',
        value: bullets,
        less: { ...step, bullets: fewer, headshots: Math.min(headshots, fewer) },
        more: { ...step, bullets: Math.min(MOST.bullets, bullets + 1) },
      },
    ];
    if (hitsHeads(hero, step.gun)) {
      dials.push({
        id: 'headshots',
        label: 'to head',
        value: headshots,
        less: { ...step, headshots: Math.max(0, headshots - 1) },
        more: { ...step, headshots: Math.min(bullets, headshots + 1) },
      });
    }
    return dials;
  }
  if (step.kind === 'ability' && hitsAt(hero.abilities[step.ability], tier).length === 0) return [];
  const dials: Dial[] = [
    {
      id: 'times',
      label: step.times === 1 ? 'time' : 'times',
      value: step.times,
      less: { ...step, times: atLeastOne(step.times - 1) },
      more: { ...step, times: Math.min(MOST.times, step.times + 1) },
    },
  ];
  if (step.kind === 'ability' && longest !== null) {
    const seconds = Math.min(step.seconds ?? longest, longest);
    const longer = toTenth(seconds + 1);
    dials.unshift({
      id: 'seconds',
      label: 'sec',
      value: seconds,
      less: { ...step, seconds: atLeastOne(toTenth(seconds - 1)) },
      more: { ...step, seconds: longer >= longest ? null : longer },
    });
  }
  return dials;
}
