import Image from 'next/image';
import type { Item } from '@/catalog/schema';

const SOURCE_SIZE = 200;

export function ItemIcon({
  item,
  sizes,
  alt = '',
  loading = 'lazy',
  className = '',
}: {
  item: Pick<Item, 'icon'>;
  sizes: string;
  alt?: string;
  loading?: 'lazy' | 'eager';
  className?: string;
}) {
  return (
    <Image
      src={item.icon}
      alt={alt}
      width={SOURCE_SIZE}
      height={SOURCE_SIZE}
      sizes={sizes}
      loading={loading}
      className={`aspect-square rounded-[5px] ${className}`}
    />
  );
}
