import type { Fight, FightRow, FightSetup, SideStats, Step } from '@/damage/fight';
import { multiplierOf } from './amount';
import { emptyTally, restingNumbers, startBattle, type Battle } from './battle';
import { readyGun } from './gun';
import type { SideNumbers } from './numbers';
import type { Side } from './side';
import { perform } from './steps';
import { averageBulletKept } from './strike';

const resistPercentOf = ({ kept }: SideNumbers): SideStats['resistPercent'] => ({
  bullet: 100 * (1 - kept.bullet),
  spirit: 100 * (1 - kept.spirit),
  melee: 100 * (1 - kept.melee),
});

function statsOf(side: Side, numbers: SideNumbers): SideStats {
  const { context, health, shield, fireRate } = numbers;
  const gun = readyGun({ side, numbers });
  return {
    health,
    shield,
    gunDamagePercent: context.gunDamage,
    spiritPower: context.spirit,
    fireRatePercent: fireRate,
    damagePerBullet: gun.damage * multiplierOf(context.gunDamage),
    pellets: gun.rules.pelletsOnOneTarget,
    magazine: gun.magazine,
    heavyMelee: context.heavyMelee,
    resistPercent: resistPercentOf(numbers),
  };
}

function runStep(battle: Battle, step: Step, row: number): FightRow {
  battle.row = row;
  battle.tally = emptyTally();
  const facts = perform(battle, step);
  return {
    step,
    ...battle.tally,
    ...facts,
    healthAfter: Math.max(0, battle.health),
    resistPercent: { ...resistPercentOf(battle.theirs), bullet: 100 * (1 - averageBulletKept(battle)) },
  };
}

export function simulate(setup: FightSetup): Fight {
  const battle = startBattle(setup);
  const { me, enemy, enemyAtRest, fullHealth, fullShield } = battle;
  const rows = setup.steps.map((step, row) => runStep(battle, step, row));
  return {
    rows,
    total: rows.reduce((total, row) => total + row.total, 0),
    maxHealth: fullHealth,
    shield: fullShield,
    healthLeft: Math.max(0, battle.health),
    shieldLeft: battle.shield,
    overkill: Math.max(0, -battle.health),
    kill: battle.kill,
    me: statsOf(me, restingNumbers(me)),
    enemy: statsOf(enemy, enemyAtRest),
  };
}
