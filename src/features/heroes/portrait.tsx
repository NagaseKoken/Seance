import Image from 'next/image';
import type { Hero } from '@/catalog/schema';

export function Portrait({
  hero,
  sizes,
  eager = false,
  className,
}: {
  hero: Hero;
  sizes: string;
  eager?: boolean;
  className: string;
}) {
  return (
    <Image
      src={hero.portrait}
      alt=""
      width={280}
      height={380}
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      className={className}
    />
  );
}
