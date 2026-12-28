import type { Engine, Fight, FightSetup, HeroOutcome, ItemGain, Loadout, Step } from '@/damage/fight';
import { hasCastHits } from './attack';
import { startBattle } from './battle';
import { readyGun } from './gun';
import { findHero } from './side';
import { simulate } from './simulate';
import { BODY_SHOTS, HEADSHOTS } from './steps';

const MANY_BULLETS = 250;

const healthBalance = ({ healthLeft, overkill }: Fight): number => healthLeft - overkill;
const wholeNumber = (value: number): number => Math.round(value) || 0;

const withItem = (loadout: Loadout, slot: number, item: number): Loadout => ({
  ...loadout,
  items: slot < loadout.items.length ? loadout.items.with(slot, item) : [...loadout.items, item],
});

const casts = (step: Step, item: number | undefined): boolean => step.kind === 'item' && step.item === item;

export const rankItems: Engine['rankItems'] = ({ setup, side, slot }) => {
  const now = simulate(setup);
  const isMine = side === 'me';
  const { items } = setup[side];
  const replaced = isMine ? items[slot] : undefined;
  const kept = setup.steps.filter((step) => !casts(step, replaced));
  return setup.rules.items
    .filter(({ id }) => !items.includes(id))
    .map((item): ItemGain => {
      const cast: Step[] = isMine && hasCastHits(item) ? [{ kind: 'item', item: item.id, times: 1 }] : [];
      const next = simulate({ ...setup, [side]: withItem(setup[side], slot, item.id), steps: [...kept, ...cast] });
      return { item, gain: wholeNumber(isMine ? next.total - now.total : healthBalance(next) - healthBalance(now)) };
    })
    .toSorted((a, b) => b.gain - a.gain || a.item.name.localeCompare(b.item.name));
};

const shareTaken = ({ fight }: HeroOutcome): number => fight.total / (fight.maxHealth + fight.shield);

export const rankHeroes: Engine['rankHeroes'] = ({ setup, keepsItems }) => {
  const { rules, enemy } = setup;
  const current = findHero(rules, enemy.hero);
  return rules.heroes
    .map((hero): HeroOutcome => {
      const own = hero === current ? {} : { switches: {}, counts: {} };
      const items = keepsItems ? enemy.items : [];
      return { hero, fight: simulate({ ...setup, enemy: { ...enemy, ...own, hero: hero.slug, items } }) };
    })
    .toSorted((a, b) => shareTaken(b) - shareTaken(a));
};

const shotsFired = (setup: FightSetup, bullets: number, headshots: number): Fight =>
  simulate({ ...setup, steps: [{ kind: 'gun', gun: 0, bullets, headshots }] });

const bulletDamageIn = ({ rows }: Fight): number =>
  rows
    .flatMap(({ parts }) => parts)
    .filter(({ type, label }) => type === 'gun' && (label === BODY_SHOTS || label === HEADSHOTS))
    .reduce((total, { damage }) => total + damage, 0);

export const gunAlone: Engine['gunAlone'] = (setup) => {
  const planned = setup.steps.find((step) => step.kind === 'gun' && step.gun === 0);
  const headshotShare = planned?.kind === 'gun' && planned.bullets > 0 ? planned.headshots / planned.bullets : 0;
  const body = shotsFired(setup, 1, 0);
  const shot = body.rows[0]?.shot;
  const { me, mine } = startBattle({ ...setup, steps: [] });
  const { kill } = shotsFired(setup, MANY_BULLETS, Math.round(MANY_BULLETS * headshotShare));
  return {
    bodyDamage: bulletDamageIn(body),
    headDamage: shot?.headshotMultiplier == null ? null : bulletDamageIn(shotsFired(setup, 1, 1)),
    shotsPerSecond: 1 / readyGun({ side: me, numbers: mine }).secondsPerShot,
    distanceShare: shot?.distanceShare ?? 1,
    headshotShare,
    kill: kill && { bullets: kill.bullets, seconds: kill.seconds },
  };
};
