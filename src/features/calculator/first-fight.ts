import type { Loadout, Step } from '@/damage/fight';
import type { Rules } from '@/damage/model';
import { countersOf, suggestAttack } from '@/damage/engine';
import type { SavedFight } from './fight-state';

interface Wish {
  hero: string;
  items: readonly string[];
  upgrades: Loadout['upgrades'];
  ultimateKills: number;
}

const LEVEL = 20;
const DISTANCE = 25;

const ME: Wish = {
  hero: 'vindicta',
  items: ['headhunter', 'hollow-point', 'mystic-shot', 'opening-rounds', 'spirit-shredder', 'extra-health', 'extra-spirit'],
  upgrades: [1, 2, 2, 3],
  ultimateKills: 4,
};

const ENEMY: Wish = {
  hero: 'abrams',
  items: ['battle-vest', 'fortitude', 'spirit-shielding', 'melee-charge', 'bullet-resilience', 'extra-health', 'extra-regen'],
  upgrades: [2, 1, 3, 1],
  ultimateKills: 0,
};

const ATTACK: readonly Step[] = [
  { kind: 'ability', ability: 2, times: 1, seconds: null },
  { kind: 'ability', ability: 1, times: 1, seconds: null },
  { kind: 'gun', gun: 0, bullets: 14, headshots: 5 },
  { kind: 'ability', ability: 0, times: 1, seconds: null },
  { kind: 'ability', ability: 3, times: 1, seconds: null },
];

function loadoutFrom({ rules, wish, isTaken }: { rules: Rules; wish: Wish; isTaken: (slug: string) => boolean }): Loadout {
  const hero =
    rules.heroes.find(({ slug }) => slug === wish.hero) ?? rules.heroes.find(({ slug }) => !isTaken(slug)) ?? rules.heroes[0];
  if (!hero) throw new Error('The game data has no heroes');
  const loadout: Loadout = {
    hero: hero.slug,
    level: Math.min(LEVEL, rules.soulsForLevel.length),
    items: wish.items.flatMap((slug) => rules.items.find((item) => item.slug === slug)?.id ?? []),
    upgrades: wish.upgrades,
    switches: {},
    counts: {},
  };
  if (hero.slug !== wish.hero || wish.ultimateKills === 0) return loadout;
  const [, , , ultimate] = hero.abilities;
  const kills = countersOf({ rules, loadout, role: 'attacking' }).filter(({ usedBy }) => usedBy === ultimate.name);
  return { ...loadout, counts: Object.fromEntries(kills.map(({ key }) => [key, wish.ultimateKills])) };
}

export function firstFight(rules: Rules): SavedFight {
  const me = loadoutFrom({ rules, wish: ME, isTaken: (slug) => slug === ENEMY.hero });
  const enemy = loadoutFrom({ rules, wish: ENEMY, isTaken: (slug) => slug === me.hero });
  const steps = me.hero === ME.hero ? ATTACK : suggestAttack({ rules, hero: me.hero, upgrades: me.upgrades });
  return { me, enemy, steps, distance: DISTANCE };
}
