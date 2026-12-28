import { doubtsIn } from '@/damage/engine';
import type { FightSetup } from '@/damage/fight';

export function HowSure({ setup }: { setup: FightSetup }) {
  const { unsure, automatic } = doubtsIn(setup);
  return (
    <section aria-label="About these numbers" className="px-gutter pt-16 pb-10">
      <h2 className="text-[32px] font-bold">How sure are these numbers?</h2>
      <p className="mt-2 max-w-[68ch]">
        Hero, item and level numbers are read from the live game data about every hour. The way they combine comes from the
        Deadlock wiki and player tests. Nothing here has been checked in a real match yet, so a few unusual abilities may be
        off.
      </p>
      {unsure.length > 0 && (
        <p className="mt-3 max-w-[68ch] text-muted">
          In this fight, these are our best reading and not certain: {unsure.join(', ')}.
        </p>
      )}
      {automatic.length > 0 && (
        <p className="mt-3 max-w-[68ch] text-muted">
          These are new or have changed in the game, and we have not checked them yet: {automatic.join(', ')}.
        </p>
      )}
    </section>
  );
}
