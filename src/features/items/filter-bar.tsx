import { KINDS, type Price } from '@/catalog/schema';
import { formatNumber } from '@/components/format';
import { Segmented } from '@/components/segmented';
import type { Filters } from './filters';
import { KIND_COLOR, KIND_LABEL } from './kinds';

const KIND_SEGMENTS = [
  { value: null, label: 'All', className: 'min-w-11' },
  ...KINDS.map((kind) => ({ value: kind, label: KIND_LABEL[kind], className: KIND_COLOR[kind] })),
];

const segmentFor = (price: Price | null) => ({
  value: price,
  label: price === null ? 'Any price' : formatNumber(price),
  className: 'max-sm:px-1.5',
});

export function FilterBar({
  prices,
  filters,
  onChange,
}: {
  prices: readonly Price[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}) {
  return (
    <div
      role="search"
      className="relative z-20 mb-[26px] flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md bg-ink/93 p-1.5 shadow-[0_14px_34px_rgb(5_7_12/0.45)] sm:sticky sm:top-3"
    >
      <input
        type="search"
        aria-label="Search items by name or by what they do"
        placeholder="Search, e.g. heal"
        autoComplete="off"
        value={filters.query}
        onChange={(event) => onChange({ ...filters, query: event.target.value })}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || filters.query === '') return;
          event.preventDefault();
          onChange({ ...filters, query: '' });
        }}
        className="h-12 min-w-0 flex-[1_1_180px] rounded-sm bg-cream/9 px-3.5 placeholder:text-muted placeholder:opacity-100"
      />
      <Segmented
        label="Type"
        segments={KIND_SEGMENTS}
        value={filters.kind}
        onChange={(kind) => onChange({ ...filters, kind })}
        className="max-sm:w-full"
      />
      <Segmented
        label="Price in souls"
        segments={[null, ...prices].map(segmentFor)}
        value={filters.price}
        onChange={(price) => onChange({ ...filters, price })}
        className="max-sm:w-full"
      />
    </div>
  );
}
