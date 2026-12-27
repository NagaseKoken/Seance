import type { Route } from 'next';
import Link from 'next/link';

export function SectionHeading({ children, link }: { children: string; link?: { href: Route; label: string } }) {
  return (
    <div className="mb-3.5 flex items-baseline justify-between gap-[18px]">
      <h2 className="text-[clamp(29px,3vw,42px)] leading-[1.1] font-bold">{children}</h2>
      {link && (
        <Link
          href={link.href}
          className="flex-none py-[9px] font-semibold underline underline-offset-[5px] transition-colors hover:text-amber"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}
