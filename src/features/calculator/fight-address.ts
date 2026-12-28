import { firstFight } from './first-fight';
import { FARTHEST_METRES, ITEM_SLOTS, MOST, type SavedFight, type Side } from './fight-state';
import type { Loadout, Step, Upgrades } from '@/damage/fight';
import type { AbilityIndex, Rules, Tier } from '@/damage/model';

const ID_BASE = 36;

const readNumber = (text: string | undefined): number | null =>
  text !== undefined && /^\d{1,5}$/.test(text) ? Number(text) : null;

const inRange = (value: number | null, { min, max }: { min: number; max: number }): number | null =>
  value !== null && value >= min && value <= max ? value : null;

const TIERS = [0, 1, 2, 3] as const satisfies readonly (0 | Tier)[];
const ABILITIES = [0, 1, 2, 3] as const satisfies readonly AbilityIndex[];

export const HIDE_FIGHT_UNTIL_ADDRESS_IS_READ =
  "if(/[?&]me=/.test(location.search))document.currentScript.parentElement.dataset.waiting=''";

export const holdsFight = (search: string) => new URLSearchParams(search).has('me');

function readUpgrades(text: string | undefined): Upgrades | null {
  const [first, second, third, fourth] = Array.from(text ?? '', (digit) => TIERS.find((tier) => String(tier) === digit));
  if (first === undefined || second === undefined || third === undefined || fourth === undefined) return null;
  return [first, second, third, fourth];
}

const readItem = ({ rules, text }: { rules: Rules; text: string | undefined }): number | null =>
  rules.items.find(({ id }) => id.toString(ID_BASE) === text)?.id ?? null;

const LOADOUT_KEYS = {
  me: { fight: 'me', on: 'on', off: 'off', counts: 'n' },
  enemy: { fight: 'enemy', on: 'enemy-on', off: 'enemy-off', counts: 'enemy-n' },
} as const satisfies Record<Side, Record<string, string>>;

function readCount(text: string): [string, number][] {
  const cut = text.lastIndexOf('.');
  const count = readNumber(text.slice(cut + 1));
  return cut > 0 && count !== null ? [[text.slice(0, cut), count]] : [];
}

function readLoadout({ rules, params, side, usual }: {
  rules: Rules;
  params: URLSearchParams;
  side: Side;
  usual: Loadout;
}): Loadout {
  const keys = LOADOUT_KEYS[side];
  const [slug, levelText, upgradesText, ...itemTexts] = params.get(keys.fight)?.split('.') ?? [];
  const hero = rules.heroes.find((candidate) => candidate.slug === slug);
  if (!hero) return usual;
  const items = new Set(itemTexts.flatMap((text) => readItem({ rules, text }) ?? []));
  return {
    hero: hero.slug,
    level: inRange(readNumber(levelText), { min: 1, max: rules.soulsForLevel.length }) ?? usual.level,
    items: Array.from(items).slice(0, ITEM_SLOTS),
    upgrades: readUpgrades(upgradesText) ?? usual.upgrades,
    switches: Object.fromEntries([
      ...params.getAll(keys.on).map((key) => [key, true] as const),
      ...params.getAll(keys.off).map((key) => [key, false] as const),
    ]),
    counts: Object.fromEntries(params.getAll(keys.counts).flatMap(readCount)),
  };
}

const writeLoadout = ({ hero, level, items, upgrades }: Loadout) =>
  [hero, level, upgrades.join(''), ...items.map((id) => id.toString(ID_BASE))].join('.');

function writeStep(step: Step): string {
  switch (step.kind) {
    case 'gun':
      return ['g', step.gun, step.bullets, step.headshots].join('-');
    case 'ability':
      return ['a', step.ability, step.times, ...(step.seconds === null ? [] : [step.seconds])].join('-');
    case 'melee':
      return ['m', step.swing, step.times].join('-');
    case 'item':
      return ['i', step.item.toString(ID_BASE), step.times].join('-');
  }
}

function readStep({ rules, me, text }: { rules: Rules; me: Loadout; text: string }): Step[] {
  const [kind, which, first, second] = text.split('-');
  const times = inRange(readNumber(first), { min: 1, max: MOST.times });
  if (kind === 'g') {
    const gun = readNumber(which);
    const bullets = inRange(readNumber(first), { min: 1, max: MOST.bullets });
    const headshots = readNumber(second) ?? 0;
    const isKnown = gun !== null && rules.heroes.some(({ slug, guns }) => slug === me.hero && guns[gun]);
    return isKnown && bullets !== null ? [{ kind: 'gun', gun, bullets, headshots: Math.min(headshots, bullets) }] : [];
  }
  if (times === null) return [];
  if (kind === 'a') {
    const ability = ABILITIES.find((index) => String(index) === which);
    const seconds = second !== undefined && /^\d{1,3}(\.\d)?$/.test(second) ? Math.max(1, Number(second)) : null;
    return ability === undefined ? [] : [{ kind: 'ability', ability, times, seconds }];
  }
  if (kind === 'm') return which === 'light' || which === 'heavy' ? [{ kind: 'melee', swing: which, times }] : [];
  const item = kind === 'i' ? readItem({ rules, text: which }) : null;
  return item !== null && me.items.includes(item) ? [{ kind: 'item', item, times }] : [];
}

export function readFight({ rules, search }: { rules: Rules; search: string }): SavedFight {
  const usual = firstFight(rules);
  const params = new URLSearchParams(search);
  if (!holdsFight(search)) return usual;
  const me = readLoadout({ rules, params, side: 'me', usual: usual.me });
  const texts = params.get('steps')?.split('_').slice(0, MOST.steps) ?? [];
  return {
    me,
    enemy: readLoadout({ rules, params, side: 'enemy', usual: usual.enemy }),
    steps: me === usual.me ? usual.steps : texts.flatMap((text) => readStep({ rules, me, text })),
    distance: inRange(readNumber(params.get('metres') ?? undefined), { min: 1, max: FARTHEST_METRES }) ?? usual.distance,
  };
}

function fightParams({ me, enemy, steps, distance }: SavedFight): URLSearchParams {
  const params = new URLSearchParams();
  for (const [side, loadout] of [['me', me], ['enemy', enemy]] as const) {
    const keys = LOADOUT_KEYS[side];
    params.set(keys.fight, writeLoadout(loadout));
    for (const [key, isOn] of Object.entries(loadout.switches)) params.append(isOn ? keys.on : keys.off, key);
    for (const [key, count] of Object.entries(loadout.counts)) params.append(keys.counts, `${key}.${count}`);
  }
  params.set('steps', steps.map(writeStep).join('_'));
  params.set('metres', String(distance));
  return params;
}

export function writeFight({ rules, fight }: { rules: Rules; fight: SavedFight }): string {
  const text = fightParams(fight).toString();
  return text === fightParams(firstFight(rules)).toString() ? '' : `?${text}`;
}
