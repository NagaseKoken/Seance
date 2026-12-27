import Link from 'next/link';
import { DetailPanel } from '@/components/detail-panel';

export default function ItemNotFound() {
  return (
    <DetailPanel label="Item not found" closeHref="/items">
      <div className="px-[26px] py-6">
        <h2 className="pr-12 text-[46px] leading-[0.94] font-bold tracking-[-0.015em]">Item not found</h2>
        <p className="mt-3 text-[26px] leading-[1.18]">There is no item at this address.</p>
        <Link
          href="/items"
          scroll={false}
          className="mt-6 inline-flex h-[52px] items-center rounded-sm bg-amber px-[22px] font-bold text-coal transition-colors hover:bg-amber-light"
        >
          Show all items
        </Link>
      </div>
    </DetailPanel>
  );
}
