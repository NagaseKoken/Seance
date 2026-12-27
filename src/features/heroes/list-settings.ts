import { SORT_COLUMNS, type Sort } from './browse';

export type View = 'tiers' | 'table';

export interface ListSettings {
  query: string;
  view: View;
  sort: Sort;
}

const FIRST_SORT: Sort = { column: 'winRate', direction: 'descending' };

export const HIDE_LIST_UNTIL_ADDRESS_IS_READ =
  "if(/[?&](find|view)=/.test(location.search))document.currentScript.parentElement.dataset.waiting=''";

export function readSettings(search: string): ListSettings {
  const params = new URLSearchParams(search);
  const column = SORT_COLUMNS.find((candidate) => candidate === params.get('sort'));
  return {
    query: params.get('find') ?? '',
    view: params.get('view') === 'table' ? 'table' : 'tiers',
    sort: column ? { column, direction: params.get('order') === 'ascending' ? 'ascending' : 'descending' } : FIRST_SORT,
  };
}

export function writeSettings({ query, view, sort }: ListSettings): string {
  const params = new URLSearchParams();
  if (query !== '') params.set('find', query);
  if (view === 'table') params.set('view', view);
  if (sort.column !== FIRST_SORT.column || sort.direction !== FIRST_SORT.direction) {
    params.set('sort', sort.column);
    params.set('order', sort.direction);
  }
  return params.size > 0 ? `?${params}` : '';
}
