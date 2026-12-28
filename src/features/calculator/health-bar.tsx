import type { Fight } from '@/damage/fight';
import { DAMAGE_FILL, DAMAGE_TEXT, DAMAGE_TYPES, strongestType } from './damage-look';
import { whole } from './number-text';

const SHOW_NUMBER_FROM = 3;
const SHOW_NAME_FROM = 6.5;

interface Cut {
  name: string;
  total: number;
  width: number;
  type: keyof typeof DAMAGE_TEXT;
  pieces: { type: keyof typeof DAMAGE_FILL; damage: number; width: number }[];
}

function cutsOf({ rows, maxHealth, shield }: Fight, names: readonly string[]): Cut[] {
  const pool = maxHealth + shield;
  let taken = 0;
  return rows.flatMap((row, index) => {
    const fits = row.total > 0 ? Math.min(1, Math.max(0, pool - taken) / row.total) : 0;
    taken += row.total * fits;
    if (fits === 0) return [];
    const share = (damage: number) => ((damage * fits) / pool) * 100;
    return {
      name: names[index] ?? '',
      total: row.total,
      width: share(row.total),
      type: strongestType(row.byType),
      pieces: DAMAGE_TYPES.flatMap((type) =>
        row.byType[type] > 0 ? { type, damage: row.byType[type], width: share(row.byType[type]) } : [],
      ),
    };
  });
}

export function HealthBar({ fight, names }: { fight: Fight; names: readonly string[] }) {
  const cuts = cutsOf(fight, names);
  const filled = Math.min(100, cuts.reduce((sum, { width }) => sum + width, 0));
  const killer = fight.kill && names[fight.kill.row];
  return (
    <div className="px-gutter">
      <div
        role="img"
        aria-label={`${whole(fight.total)} damage against ${whole(fight.maxHealth + fight.shield)} health`}
        className="flex h-[52px] overflow-hidden rounded-[5px] bg-vitality shadow-[0_18px_40px_rgb(5_7_12/0.6)]"
      >
        {cuts.flatMap((cut, index) =>
          cut.pieces.map(({ type, damage, width }, place) => (
            <div
              key={`${index} ${type}`}
              title={`${cut.name}: ${whole(damage)}`}
              style={{ width: `${width}%` }}
              className={`flex-none border-ink transition-[width] duration-500 ease-settle ${DAMAGE_FILL[type]} ${place === cut.pieces.length - 1 ? 'border-r-3' : ''}`}
            />
          )),
        )}
      </div>
      <div className="mt-2 flex min-h-[54px] flex-wrap">
        <div style={{ width: `${filled}%` }} className="flex flex-none transition-[width] duration-500 ease-settle">
          {cuts.map(({ name, total, width, type }, index) => (
            <div
              key={index}
              style={{ width: `${(width / filled) * 100}%` }}
              className="@container min-w-0 flex-none overflow-hidden pr-1.5 transition-[width] duration-500 ease-settle"
            >
              {width > SHOW_NUMBER_FROM && (
                <>
                  <span className={`block text-[23px] leading-[1.1] font-bold max-[860px]:text-[16px] @max-[34px]:invisible ${DAMAGE_TEXT[type]}`}>
                    {whole(total)}
                  </span>
                  <span
                    className={`block truncate text-[18px] leading-[1.1] text-muted max-[860px]:text-[16px] ${width > SHOW_NAME_FROM ? '' : 'invisible'}`}
                  >
                    {name}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
        <p className="min-w-max flex-1 pl-3.5 text-right">
          <strong className={`block text-[23px] leading-[1.1] max-[860px]:text-[16px] ${fight.kill ? 'text-amber' : 'text-vitality'}`}>
            {fight.kill ? `Dead on ${killer ?? ''}` : `${whole(fight.healthLeft)} left`}
          </strong>
          <span className="text-[18px] text-muted max-[860px]:text-[16px]">
            of {whole(fight.maxHealth)} health{fight.shield > 0 && `, ${whole(fight.shieldLeft)} of ${whole(fight.shield)} shield`}
          </span>
        </p>
      </div>
    </div>
  );
}
