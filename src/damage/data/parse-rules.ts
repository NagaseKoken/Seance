import { FEWEST_HEROES, FEWEST_ITEMS, requireAtLeast } from '@/catalog/parse';
import type { Rules } from '../model';
import { readHeroes, readProgress } from './read-heroes';
import { readItems } from './read-items';
import { checkedRulebook, type Rulebook } from './rulebook';
import { byClassName } from './source';

export interface Answers {
  heroes: unknown;
  upgrades: unknown;
  abilities: unknown;
  weapons: unknown;
}

export function parseRules({ heroes, upgrades, abilities, weapons }: Answers, rulebook: Rulebook = checkedRulebook): Rules {
  return {
    heroes: requireAtLeast({
      fewest: FEWEST_HEROES,
      found: readHeroes({ heroes, abilities: byClassName(abilities), weapons: byClassName(weapons), rulebook }),
      what: 'heroes with a gun and four abilities',
    }),
    items: requireAtLeast({
      fewest: FEWEST_ITEMS,
      found: readItems({ upgrades, rulebook: rulebook.items }),
      what: 'shop items with readable stats',
    }),
    ...readProgress({ heroes, startingSouls: rulebook.notInTheApi.startingSouls }),
  };
}
