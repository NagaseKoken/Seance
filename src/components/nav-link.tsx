'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import type { ReactNode } from 'react';

export function NavLink({
  segment,
  staysWhenCurrent = false,
  children,
}: {
  segment: 'items' | 'heroes' | 'calculator';
  staysWhenCurrent?: boolean;
  children: ReactNode;
}) {
  const current = useSelectedLayoutSegment() === segment;
  return (
    <Link
      href={`/${segment}`}
      onNavigate={(event) => {
        if (current && staysWhenCurrent) event.preventDefault();
      }}
      aria-current={current ? 'page' : undefined}
      className="py-[9px] transition-colors hover:text-amber aria-[current=page]:text-amber"
    >
      {children}
    </Link>
  );
}
