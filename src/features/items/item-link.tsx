'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

type ItemLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'scroll' | 'prefetch'> & { slug: string };

export function ItemLink({ slug, ...props }: ItemLinkProps) {
  const [likely, setLikely] = useState(false);
  return (
    <Link
      {...props}
      href={`/items/${slug}`}
      scroll={false}
      prefetch={likely ? true : 'auto'}
      onPointerEnter={() => setLikely(true)}
      onFocus={() => setLikely(true)}
    />
  );
}
