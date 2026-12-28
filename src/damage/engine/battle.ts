import type { DamagePart, FightSetup } from '@/damage/fight';
import type { AbilityIndex, BoostTrigger, DamageType, Hit, HitTrigger, Reach, Rules } from '@/damage/model';
import { NO_NUMBERS, readAmount } from './amount';
import { belongsToHolder, numbersOf, type SideNumbers } from './numbers';
import { chosenHitState, sideOf, ULTIMATE, type HeldBoost, type OwnedSource, type Side } from './side';

export type FightEvent = Extract<BoostTrigger, 'bullet' | 'headshot' | 'melee' | 'spiritDamageDealt'>;

interface Progress {
  distance: number;
  chosenAbility: AbilityIndex;
  happened: Set<FightEvent>;
  cast: Set<AbilityIndex>;
}

export interface Proc {
  key: string;
  source: OwnedSource;
  hit: Hit;
}

export interface Tally {
  total: number;
  byType: Record<DamageType, number>;
  parts: DamagePart[];
}

export interface Battle extends Progress {
  readonly rules: Rules;
  readonly me: Side;
  readonly enemy: Side;
  readonly enemyAtRest: SideNumbers;
  readonly fullHealth: number;
  readonly fullShield: number;
  readonly procs: ReadonlyMap<HitTrigger, readonly Proc[]>;
  readonly procTimes: Map<string, number>;
  mine: SideNumbers;
  theirs: SideNumbers;
  health: number;
  shield: number;
  seconds: number;
  bullets: number;
  spiritDealt: number;
  hasUsedHeavyMelee: boolean;
  row: number;
  tally: Tally;
  kill: { row: number; seconds: number; bullets: number } | null;
}

const atStart = ({ chosenAbility = 0, distance = 0 }: Partial<Pick<Progress, 'chosenAbility' | 'distance'>> = {}): Progress => ({
  distance,
  chosenAbility,
  happened: new Set(),
  cast: new Set(),
});

export function isInReach(reach: Reach | undefined, distance: number): boolean {
  if (!reach) return true;
  const metres = readAmount(reach.metres, NO_NUMBERS);
  return reach.is === 'within' ? distance <= metres : distance > metres;
}

export const emptyTally = (): Tally => ({ total: 0, byType: { gun: 0, spirit: 0, melee: 0, pure: 0 }, parts: [] });

function isLive({ boost, ability, isTurnedOnByHand }: HeldBoost, { distance, happened, cast, chosenAbility }: Progress): boolean {
  if (!isInReach(boost.reach, distance)) return false;
  if (boost.trigger === 'always') return true;
  if (ability) return ability.isPassive || cast.has(ability.index) || isTurnedOnByHand;
  switch (boost.trigger) {
    case 'bullet':
    case 'headshot':
    case 'melee':
    case 'spiritDamageDealt':
      return happened.has(boost.trigger);
    case 'ultimate':
      return cast.has(ULTIMATE);
    case 'chosenAbility':
      return boost.scope !== 'everything' || cast.has(chosenAbility);
    case 'switch':
    case 'nextHeavyMelee':
    case 'closeRange':
    case 'farRange':
    case 'enemyAboveHalfHealth':
      return true;
  }
}

const activeBoosts = ({ role, boosts }: Side, progress: Progress): HeldBoost[] =>
  boosts.filter((held) => held.isOn && (role === 'defending' || isLive(held, progress)));

export const restingNumbers = (side: Side): SideNumbers =>
  numbersOf({ side, own: activeBoosts(side, atStart()).filter(belongsToHolder) });

export const permanentNumbers = (side: Side): SideNumbers =>
  numbersOf({ side, own: side.boosts.filter((held) => held.boost.trigger === 'always' && belongsToHolder(held)) });

const splitByHolder = (boosts: readonly HeldBoost[]) => ({
  kept: boosts.filter(belongsToHolder),
  sent: boosts.filter((held) => !belongsToHolder(held)),
});

function numbersNow({ me, enemy, enemyAtRest, progress }: { me: Side; enemy: Side; enemyAtRest: SideNumbers; progress: Progress }) {
  const { kept: mine, sent: sentByMe } = splitByHolder(activeBoosts(me, progress));
  const { kept: theirs, sent: sentByEnemy } = splitByHolder(activeBoosts(enemy, progress));
  const alone = numbersOf({ side: me, own: mine });
  const inContext = (boosts: readonly HeldBoost[], { context }: SideNumbers) => boosts.map((held) => ({ held, context }));
  return {
    mine: sentByEnemy.length > 0 ? numbersOf({ side: me, own: mine, fromEnemy: inContext(sentByEnemy, enemyAtRest) }) : alone,
    theirs: sentByMe.length > 0 ? numbersOf({ side: enemy, own: theirs, fromEnemy: inContext(sentByMe, alone) }) : enemyAtRest,
  };
}

export function startBattle({ rules, me, enemy, steps, distance }: FightSetup): Battle {
  const mySide = sideOf({ rules, loadout: me, role: 'attacking' });
  const enemySide = sideOf({ rules, loadout: enemy, role: 'defending' });
  const enemyAtRest = restingNumbers(enemySide);
  const firstDamaging = steps.find((step) => step.kind === 'ability' && mySide.hero.abilities[step.ability].hits.length > 0);
  const progress = atStart({ chosenAbility: firstDamaging?.kind === 'ability' ? firstDamaging.ability : 0, distance });
  const { mine, theirs } = numbersNow({ me: mySide, enemy: enemySide, enemyAtRest, progress });
  const procs = mySide.sources
    .filter(({ ability }) => ability === null)
    .flatMap((source) => source.rules.hits.map((hit): Proc => ({ key: `${source.key}:${hit.id}`, source, hit })));
  return {
    ...progress,
    rules,
    me: mySide,
    enemy: enemySide,
    enemyAtRest,
    fullHealth: theirs.health,
    fullShield: theirs.shield,
    procs: Map.groupBy(procs, ({ hit }) => hit.trigger),
    procTimes: new Map(),
    mine,
    theirs,
    health: theirs.health,
    shield: theirs.shield,
    seconds: 0,
    bullets: 0,
    spiritDealt: 0,
    hasUsedHeavyMelee: false,
    row: 0,
    tally: emptyTally(),
    kill: null,
  };
}

export function refresh(battle: Battle): void {
  const { mine, theirs } = numbersNow({ me: battle.me, enemy: battle.enemy, enemyAtRest: battle.enemyAtRest, progress: battle });
  battle.mine = mine;
  battle.theirs = theirs;
}

export function noteEvent(battle: Battle, event: FightEvent): void {
  if (battle.happened.has(event)) return;
  battle.happened.add(event);
  if (battle.me.boosts.some(({ boost }) => boost.trigger === event)) refresh(battle);
}

export const isHitOn = (battle: Battle, source: OwnedSource, hit: Hit): boolean =>
  chosenHitState(source, hit, battle.me.loadout) ??
  (hit.needsEnemyUnderHalfHealth ? battle.health <= battle.fullHealth / 2 : hit.isOnByDefault);
