import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findItem, getItems } from '@/catalog';
import { DetailPanel } from '@/components/detail-panel';
import { ItemDetails } from '@/features/items/item-details';
import { getItemRates } from '@/stats';
import { STATS_DAYS } from '@/stats/window';

export const instant = false;
export const ensureStatic = 'navigation';

export const generateStaticParams = async () => (await getItems()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<'/items/[slug]'>): Promise<Metadata> {
  const item = await findItem((await params).slug);
  return item ? { title: item.name, description: item.description } : { title: 'Item not found' };
}

export default async function ItemPage({ params }: PageProps<'/items/[slug]'>) {
  const item = await findItem((await params).slug);
  if (!item) notFound();
  const rates = await getItemRates();
  return (
    <DetailPanel label={item.name} closeHref="/items">
      <ItemDetails item={item} rate={rates[item.slug]} days={STATS_DAYS} />
    </DetailPanel>
  );
}
