import { useSyncExternalStore } from 'react';
import { readSettings, writeSettings, type ListSettings } from './list-settings';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useListSettings() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => null,
  );
  const settings = readSettings(search ?? '');
  const change = (changes: Partial<ListSettings>) => {
    window.history.replaceState(null, '', `${window.location.pathname}${writeSettings({ ...settings, ...changes })}`);
    listeners.forEach((notify) => notify());
  };
  return { settings, addressRead: search !== null, change };
}
