import Link from 'next/link';
import type { BuildItem } from '@/builds/summarize';
import { formatNumber } from '@/components/format';
import { ItemIcon } from '@/features/items/item-icon';
import { KIND_COLOR, KIND_LABEL } from '@/features/items/kinds';

const MAIN_STATS = 6;

const whenBought = (minute: number) =>
  minute < 1 ? 'Usually bought in the first minute.' : `Usually bought around minute ${Math.round(minute)}.`;

export function BuildDetails({
  bought: { item, boughtAtMinute },
  onClose,
}: {
  bought: BuildItem;
  onClose: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-md bg-plate p-[clamp(20px,2.4vw,34px)] pb-[clamp(14px,1.6vw,22px)]">
      <div
        key={`${item.slug} art`}
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-full animate-dim overflow-hidden mask-l-from-10% mask-l-to-100% md:w-3/5"
      >
        <ItemIcon
          item={item}
          sizes="64px"
          loading="eager"
          className="absolute top-1/2 w-full max-w-none -translate-y-1/2 blur-[34px] brightness-[0.28] saturate-125"
        />
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close details"
        className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-sm transition-colors hover:text-amber"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
          <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2.6" fill="none" />
        </svg>
      </button>
      <div
        key={item.slug}
        className="relative grid animate-unfold gap-x-[clamp(28px,5vw,80px)] gap-y-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:pr-11"
      >
        <div>
          <h4 className="pr-11 text-[clamp(34px,3.4vw,50px)] leading-[0.95] font-bold tracking-[-0.02em] text-balance md:pr-0">
            {item.name}
          </h4>
          <p className="mt-3.5 max-w-[24em] text-[clamp(23px,1.9vw,27px)] leading-[1.2] text-pretty">{item.description}</p>
          <p className="mt-3.5">
            <strong>{formatNumber(item.price)} souls</strong>{' '}
            <span className={`ml-2 font-semibold ${KIND_COLOR[item.kind]}`}>{KIND_LABEL[item.kind]}</span>
          </p>
          <p className="text-muted">{whenBought(boughtAtMinute)}</p>
          <Link
            href={`/items/${item.slug}`}
            className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-[5px] transition-colors hover:text-amber"
          >
            More about {item.name}
          </Link>
        </div>
        {item.stats.length > 0 && (
          <dl className="grid grid-cols-2 content-start gap-x-[18px] gap-y-4">
            {item.stats.slice(0, MAIN_STATS).map(({ label, value }) => (
              <div key={`${label} ${value}`} className="flex flex-col-reverse justify-end">
                <dt className="text-[19px] leading-[1.1] text-muted">{label}</dt>
                <dd className="text-[clamp(28px,2.5vw,36px)] leading-[1.05] font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
