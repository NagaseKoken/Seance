'use client';

import { useEffect, useRef, type ReactNode } from 'react';

const DRIFT = { x: 14, y: 10 };

export function OpeningDrift({ children }: { children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const drift = (event: PointerEvent) => {
      if (!layer.current || still.matches || event.pointerType === 'touch') return;
      const x = (event.clientX / window.innerWidth - 0.5) * DRIFT.x;
      const y = (event.clientY / window.innerHeight - 0.5) * DRIFT.y;
      layer.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    window.addEventListener('pointermove', drift, { passive: true });
    return () => window.removeEventListener('pointermove', drift);
  }, []);

  return (
    <div ref={layer} className="absolute -inset-3.5 transition-transform duration-500 ease-out">
      {children}
    </div>
  );
}
