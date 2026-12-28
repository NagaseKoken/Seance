import { memo, useMemo, type Dispatch } from 'react';
import { gunAlone } from '@/damage/engine';
import type { FightSetup } from '@/damage/fight';
import { FARTHEST_METRES, type Action } from './fight-state';
import { oneDecimal, percent, whole } from './number-text';
import { Slider } from './slider';

function distanceText(share: number): string {
  if (share >= 1) return 'Bullets keep all their damage';
  return share <= 0 ? 'Out of range for this gun' : `Bullets keep ${percent(share * 100)} of their damage`;
}

export const RangeAndGun = memo(function RangeAndGun({
  setup,
  distance,
  enemyName,
  dispatch,
}: {
  setup: FightSetup;
  distance: number;
  enemyName: string;
  dispatch: Dispatch<Action>;
}) {
  const { bodyDamage, headDamage, shotsPerSecond, distanceShare, headshotShare, kill } = useMemo(() => gunAlone(setup), [setup]);
  return (
    <>
      <div className="mt-2 border-t border-cream/13 pt-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[24px] font-bold">
            Distance: {distance} {distance === 1 ? 'metre' : 'metres'}
          </h3>
          <span className="text-[19px] text-muted">{distanceText(distanceShare)}</span>
        </div>
        <Slider
          label="Distance"
          valueText={`${distance} ${distance === 1 ? 'metre' : 'metres'}`}
          value={distance}
          max={FARTHEST_METRES}
          onChange={(metres) => dispatch({ type: 'setDistance', metres })}
        />
      </div>
      <h3 className="mt-6 text-[24px] font-bold">With the gun alone</h3>
      <p className="mt-1 text-[22px] leading-[1.35]">
        One bullet does {whole(bodyDamage)}
        {headDamage !== null && `, or ${whole(headDamage)} to the head`}. You fire {oneDecimal(shotsPerSecond)} a second.
      </p>
      <p className="mt-0.5 text-[22px] leading-[1.35]">
        {kill
          ? `It takes ${kill.bullets} bullets and ${oneDecimal(kill.seconds)} seconds to kill ${enemyName}${headshotShare > 0 ? `, with ${percent(headshotShare * 100)} headshots` : ''}.`
          : `It cannot kill ${enemyName} from here.`}
      </p>
    </>
  );
});
