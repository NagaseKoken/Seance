import broadway from '../../../public/art/broadway.webp';
import { getItems } from '@/catalog';
import { Backdrop } from '@/components/backdrop';
import { ItemBrowser } from '@/features/items/item-browser';
import { getItemRates } from '@/stats';
import { STATS_DAYS } from '@/stats/window';

export default async function ItemsLayout({ children }: LayoutProps<'/items'>) {
  const [items, rates] = await Promise.all([getItems(), getItemRates()]);
  return (
    <>
      <Backdrop image={broadway} shade="bright" className="h-[620px]" />
      <ItemBrowser items={items} rates={rates} days={STATS_DAYS}>
        {children}
      </ItemBrowser>
    </>
  );
}
