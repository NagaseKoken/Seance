'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { Brand } from './brand';

export function HomeLink() {
  if (useSelectedLayoutSegment() === null) return null;
  return (
    <Link href="/" aria-label="Séance home" className="flex-none py-1.5">
      <Brand size="header" />
    </Link>
  );
}
