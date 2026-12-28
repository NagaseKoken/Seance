import { useState, type Dispatch } from 'react';
import type { Fight } from '@/damage/fight';
import type { HeroRules } from '@/damage/model';
import type { Action, Side } from './fight-state';
import { FighterArt, FighterName } from './fighter';
import { HealthBar } from './health-bar';
import { HeroPicker } from './hero-picker';
import { Icon } from './icons';
import { whole } from './number-text';

const FITS_A_PHONE = 6;

function HealthLeft({ fight: { healthLeft, maxHealth, shieldLeft } }: { fight: Fight }) {
  return (
    <>
      Leaves {whole(healthLeft)} of {whole(maxHealth)} health
      {shieldLeft > 0 && <span className="max-[700px]:hidden"> and {whole(shieldLeft)} shield</span>}
    </>
  );
}

function Score({ fight, enemyName, onSwap }: { fight: Fight; enemyName: string; onSwap: () => void }) {
  const total = whole(fight.total);
  return (
    <div className="absolute top-[18px] left-1/2 z-2 w-[520px] max-w-full -translate-x-1/2 text-center text-shadow-[0_2px_18px_rgb(5_7_12/0.95)] max-[700px]:top-[314px] max-[700px]:px-gutter">
      <h1 className="text-[38px] leading-none font-bold tracking-[-0.01em] max-[700px]:text-[30px]">Damage calculator</h1>
      <p aria-live="polite" aria-atomic="true">
        <strong
          className={`mt-[26px] block text-[176px] leading-[0.8] font-bold tracking-[-0.03em] text-amber max-[1180px]:text-[130px] max-[700px]:mt-4 ${total.length > FITS_A_PHONE ? 'max-[700px]:text-[68px]' : 'max-[700px]:text-[112px]'}`}
        >
          {total}
        </strong>{' '}
        <span className="mt-5 block text-[26px] font-semibold">damage to {enemyName}</span>{' '}
        <span
          className={`mt-0.5 block text-[30px] leading-[1.1] font-bold text-balance max-[374px]:text-[24px] ${fight.kill ? 'text-amber' : 'text-vitality'}`}
        >
          {fight.kill ? `Kills with ${whole(fight.overkill)} to spare` : <HealthLeft fight={fight} />}
        </span>
      </p>
      <button
        type="button"
        onClick={onSwap}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-sm bg-cream/14 px-[18px] font-semibold transition-colors duration-250 hover:bg-cream/24"
      >
        <Icon name="swap" size={22} />
        Swap sides
      </button>
    </div>
  );
}

export function Stage({
  heroes,
  me,
  enemy,
  fight,
  names,
  dispatch,
}: {
  heroes: readonly HeroRules[];
  me: { hero: HeroRules; level: number };
  enemy: { hero: HeroRules; level: number };
  fight: Fight;
  names: readonly string[];
  dispatch: Dispatch<Action>;
}) {
  const [picking, setPicking] = useState<{ side: Side; opener: HTMLElement } | null>(null);
  const isEnemyDead = fight.kill !== null;

  return (
    <section aria-label="The fight" className="relative z-5">
      <div inert={picking !== null}>
        <div className="relative h-[556px] overflow-x-clip max-[700px]:h-[628px]">
          <FighterArt key={`me ${me.hero.slug}`} side="me" hero={me.hero} isDead={false} />
          <FighterArt key={`enemy ${enemy.hero.slug}`} side="enemy" hero={enemy.hero} isDead={isEnemyDead} />
          <div
            aria-hidden="true"
            className="absolute inset-0 -top-[84px] mask-t-from-75% mask-t-to-100% mask-b-from-66% mask-b-to-100% bg-[linear-gradient(to_right,transparent_27%,rgb(10_13_20/0.82)_40%,rgb(10_13_20/0.82)_60%,transparent_73%)] max-[700px]:hidden"
          />
          <Score fight={fight} enemyName={enemy.hero.name} onSwap={() => dispatch({ type: 'swapSides' })} />
          <FighterName side="me" {...me} onChange={(opener) => setPicking({ side: 'me', opener })} />
          <FighterName side="enemy" {...enemy} onChange={(opener) => setPicking({ side: 'enemy', opener })} />
        </div>
        <HealthBar fight={fight} names={names} />
      </div>
      {picking && (
        <HeroPicker
          opener={picking.opener}
          title={picking.side === 'me' ? 'Choose your hero' : 'Choose the enemy'}
          heroes={heroes}
          chosen={(picking.side === 'me' ? me : enemy).hero.slug}
          onChoose={(hero) => {
            dispatch({ type: 'chooseHero', side: picking.side, hero });
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </section>
  );
}
