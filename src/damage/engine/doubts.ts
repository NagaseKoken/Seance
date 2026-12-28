import type { Engine } from '@/damage/fight';
import type { Trust } from '@/damage/model';
import { mattersToTheFight } from './controls';
import { sideOf, type Side } from './side';

const itemsAndBoostsOf = (side: Side) =>
  side.sources.filter(
    ({ key, ability }) =>
      ability === null || side.boosts.some((held) => held.sourceKey === key && held.isOn && held.count > 0 && mattersToTheFight(held, side.role)),
  );

export const doubtsIn: Engine['doubtsIn'] = ({ rules, me, enemy, steps }) => {
  const mine = sideOf({ rules, loadout: me, role: 'attacking' });
  const used = new Set(steps.flatMap((step) => (step.kind === 'ability' ? [step.ability] : [])));
  const inUse = [
    ...mine.sources.filter(({ ability }) => ability !== null && used.has(ability.index)),
    ...itemsAndBoostsOf(mine).filter(({ ability }) => ability === null || ability.isPassive),
    ...itemsAndBoostsOf(sideOf({ rules, loadout: enemy, role: 'defending' })),
  ];
  const namesWith = (...trusts: readonly Trust[]) => [
    ...new Set(inUse.filter(({ rules: { trust } }) => trusts.includes(trust)).map(({ rules: { name } }) => name)),
  ];
  return { unsure: namesWith('unsure'), automatic: namesWith('automatic', 'changed') };
};
