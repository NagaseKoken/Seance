'use client';

import type { ReactNode } from 'react';

export interface Segment<T> {
  value: T;
  label: ReactNode;
  className?: string;
}

export function Segmented<T extends string | number | null>({
  label,
  segments,
  value,
  onChange,
  className = '',
}: {
  label: string;
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`flex ${className}`}>
      {segments.map((segment) => (
        <button
          key={String(segment.value)}
          type="button"
          aria-pressed={segment.value === value}
          onClick={() => onChange(segment.value)}
          className={`h-11 flex-auto rounded-sm px-2.5 font-semibold whitespace-nowrap transition-colors hover:bg-cream/10 aria-pressed:bg-amber aria-pressed:text-coal ${segment.className ?? ''}`}
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}
