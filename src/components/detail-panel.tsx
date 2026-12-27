'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { PageTop } from './page-top';

const coversPage = (panel: HTMLElement) => getComputedStyle(panel).position === 'fixed';

function keepFocusInside(panel: HTMLElement, event: KeyboardEvent) {
  const stops = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button'));
  const [from, to] = event.shiftKey ? [stops.at(0), stops.at(-1)] : [stops.at(-1), stops.at(0)];
  const active = document.activeElement;
  if (active !== from && panel.contains(active)) return;
  event.preventDefault();
  to?.focus();
}

export function DetailPanel({
  label,
  closeHref,
  children,
}: {
  label: string;
  closeHref: Route;
  children: ReactNode;
}) {
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const closeLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const opener = document.activeElement;
    if (coversPage(element) || opener?.matches(':focus-visible')) closeLink.current?.focus({ preventScroll: true });
    return () => {
      const active = document.activeElement;
      const isElsewhere = active !== null && active !== document.body && !element.contains(active) && active.checkVisibility();
      if (!isElsewhere && opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) router.push(closeHref, { scroll: false });
      if (event.key === 'Tab' && panel.current && coversPage(panel.current)) keepFocusInside(panel.current, event);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeHref, router]);

  return (
    <>
      <PageTop />
      <Link
        href={closeHref}
        scroll={false}
        tabIndex={-1}
        aria-hidden="true"
        className="fixed inset-0 z-50 animate-dim bg-ink/70 lg:hidden"
      />
      <aside
        ref={panel}
        aria-label={label}
        className="fixed inset-x-0 bottom-0 z-[60] mx-auto max-h-[86dvh] max-w-[620px] animate-sheet overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-md bg-panel shadow-[0_-20px_60px_rgb(5_7_12/0.8)] [scrollbar-width:thin] lg:mx-0 lg:sticky lg:top-3 lg:z-auto lg:max-h-[calc(100dvh-24px)] lg:w-[440px] lg:flex-none lg:animate-aside lg:rounded-md lg:shadow-none"
      >
        <Link
          ref={closeLink}
          href={closeHref}
          scroll={false}
          aria-label="Close details"
          className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-sm bg-ink/60 transition-colors hover:bg-ink"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2.6" fill="none" />
          </svg>
        </Link>
        {children}
      </aside>
    </>
  );
}
