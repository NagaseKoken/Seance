import type { SideStats } from '@/damage/fight';
import type { Side } from './fight-state';
import { oneDecimal, percent, signedPercent, whole } from './number-text';

type Line = readonly [label: string, value: string];

const attackLines = (stats: SideStats): readonly Line[] => [
  ['Health', whole(stats.health)],
  ['Gun damage', signedPercent(stats.gunDamagePercent)],
  ['Spirit power', whole(stats.spiritPower)],
  ['Fire rate', signedPercent(stats.fireRatePercent)],
  ['Damage per bullet', `${oneDecimal(stats.damagePerBullet)}${stats.pellets > 1 ? ` x ${stats.pellets}` : ''}`],
  ['Bullets in the magazine', whole(stats.magazine)],
  ['Heavy melee', whole(stats.heavyMelee)],
];

const defenceLines = (stats: SideStats): readonly Line[] => [
  ['Health', whole(stats.health)],
  ['Shield', whole(stats.shield)],
  ['Bullet resist', percent(stats.resistPercent.bullet)],
  ['Spirit resist', percent(stats.resistPercent.spirit)],
  ['Melee resist', percent(stats.resistPercent.melee)],
];

export function SideStatList({ side, stats }: { side: Side; stats: SideStats }) {
  const lines = side === 'me' ? attackLines(stats) : defenceLines(stats);
  return (
    <>
      <h3 className="mt-[26px] text-[24px] font-bold">Stats before the fight</h3>
      <dl className="mt-1.5">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 py-[5px]">
            <dt className="text-muted">{label}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
