import { useEffect, useLayoutEffect, useMemo, useReducer, useSyncExternalStore } from 'react';
import type { FightSetup } from '@/damage/fight';
import type { Rules } from '@/damage/model';
import { firstFight } from './first-fight';
import { holdsFight, readFight, writeFight } from './fight-address';
import { reduce, startFrom, type Action, type Calculator } from './fight-state';

const SAVE_AFTER_MS = 250;
const neverChanges = () => () => {};

export function useFight(rules: Rules) {
  const [state, dispatch] = useReducer(
    (current: Calculator, action: Action) => reduce({ rules, state: current, action }),
    rules,
    (given) => startFrom(firstFight(given)),
  );
  const { me, enemy, steps, distance } = state;
  const setup = useMemo<FightSetup>(
    () => ({ rules, me, enemy, steps: steps.map(({ step }) => step), distance }),
    [rules, me, enemy, steps, distance],
  );
  const addressRead = useSyncExternalStore(neverChanges, () => true, () => false);

  useLayoutEffect(() => {
    const { search } = window.location;
    if (holdsFight(search)) dispatch({ type: 'restore', fight: readFight({ rules, search }) });
  }, [rules]);

  useEffect(() => {
    const save = () => {
      const address = writeFight({ rules, fight: setup });
      if (address !== window.location.search) window.history.replaceState(null, '', `${window.location.pathname}${address}`);
    };
    const timer = window.setTimeout(save, SAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [rules, setup]);

  return { state, setup, dispatch, addressRead };
}
