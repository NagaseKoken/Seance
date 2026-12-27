'use client';

import Image, { type StaticImageData } from 'next/image';
import { useEffect, useRef } from 'react';

const DRIFT = { x: -24, y: -14 };

const SHADE = {
  even: 'bg-linear-to-b from-ink/85 via-ink/35 to-ink/90',
  bright: 'bg-[linear-gradient(to_bottom,rgb(10_13_20/0.8),rgb(10_13_20/0.12)_24%,rgb(10_13_20/0.34)_40%,rgb(10_13_20/0.9)_66%)]',
} as const;

export function Backdrop({
  image,
  shade,
  className,
}: {
  image: StaticImageData;
  shade: keyof typeof SHADE;
  className: string;
}) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const drift = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth - 0.5) * DRIFT.x;
      const y = (event.clientY / window.innerHeight - 0.5) * DRIFT.y;
      if (layer.current) layer.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    window.addEventListener('pointermove', drift, { passive: true });
    return () => window.removeEventListener('pointermove', drift);
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-x-0 top-0 -z-10 overflow-hidden mask-linear-180 mask-linear-from-45% mask-linear-to-100% ${className}`}
    >
      <div ref={layer} className="absolute -inset-3.5 transition-transform duration-500 ease-out">
        <Image src={image} alt="" fill preload sizes="100vw" className="scale-[1.04] animate-arrive object-cover object-[50%_35%]" />
      </div>
      <div className={`absolute inset-0 ${SHADE[shade]}`} />
    </div>
  );
}
