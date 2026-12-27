import type { Metadata } from 'next';
import { PageTop } from '@/components/page-top';

export const metadata: Metadata = {
  title: 'Items',
  description: 'Every Deadlock item: what it does, what it costs, how often players buy it and how often they win.',
};

export default function ItemsPage() {
  return <PageTop />;
}
