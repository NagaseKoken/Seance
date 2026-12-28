import type { z } from 'zod';
import type { AbilityRules } from '../model';
import type { RulebookEntry } from './rulebook';
import { numbersOf } from './amounts';
import { fingerprintOf } from './fingerprint';
import { fillIn, writtenRules } from './rules-schema';
import type { Source } from './source';

type LiveRules = Pick<AbilityRules, 'hits' | 'boosts' | 'counters' | 'trust' | 'note'>;

const isEmpty = ({ hits, boosts, counters }: Pick<LiveRules, 'hits' | 'boosts' | 'counters'>): boolean =>
  hits.length + boosts.length + counters.length === 0;

const isWrittenFor = ({ from, entry: { writtenFor } }: { from: Source; entry: RulebookEntry }): boolean =>
  Object.entries(writtenFor).every(([name, numbers]) => numbersOf({ from, name }).join() === numbers.join());

export function readSourceRules({ from, entry, sharedNames, readAutomatically }: {
  from: Source;
  entry: RulebookEntry | undefined;
  sharedNames: ReadonlySet<string>;
  readAutomatically: (from: Source) => z.input<typeof writtenRules>;
}): LiveRules {
  const automatic = () => {
    const { hits, boosts, counters } = fillIn({ rules: writtenRules.parse(readAutomatically(from)), from });
    return { hits, boosts, counters };
  };
  if (!entry) return { ...automatic(), trust: 'automatic', note: null };

  const { dropped, ...known } = fillIn({ rules: entry, from });
  const isChanged =
    dropped > 0 || entry.fingerprint !== fingerprintOf({ from, sharedNames }) || !isWrittenFor({ from, entry });
  if (!isChanged) return { ...known, trust: entry.isUnsure ? 'unsure' : 'checked', note: entry.note };
  return { ...(dropped > 0 && isEmpty(known) ? automatic() : known), trust: 'changed', note: null };
}
