'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';

const READING_LINE = 0.4;

const scrollBehavior = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
const findSection = (bar: HTMLElement | null, id: string) =>
  bar?.parentElement?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
const isAtPageEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;

export function SectionNav({ sections }: { sections: readonly { id: string; label: string }[] }) {
  const bar = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(sections[0]?.id);
  const [hidden, setHidden] = useState({ left: false, right: false });

  const measureHidden = () => {
    if (!list.current) return;
    const { scrollLeft, clientWidth, scrollWidth } = list.current;
    setHidden({ left: scrollLeft > 2, right: scrollLeft + clientWidth < scrollWidth - 2 });
  };

  useEffect(() => {
    const track = () => {
      const line = window.innerHeight * READING_LINE;
      const reached = sections.filter(({ id }) => {
        const top = findSection(bar.current, id)?.getBoundingClientRect().top;
        return top !== undefined && top < line;
      });
      setCurrent((isAtPageEnd() ? sections.at(-1) : (reached.at(-1) ?? sections[0]))?.id);
    };
    track();
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', track);
    return () => {
      window.removeEventListener('scroll', track);
      window.removeEventListener('resize', track);
    };
  }, [sections]);

  useEffect(() => {
    measureHidden();
    window.addEventListener('resize', measureHidden);
    return () => window.removeEventListener('resize', measureHidden);
  }, []);

  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>('[aria-current]');
    if (!list.current || !link) return;
    list.current.scrollTo({
      left: link.offsetLeft - (list.current.clientWidth - link.offsetWidth) / 2,
      behavior: scrollBehavior(),
    });
  }, [current]);

  const goTo = (event: MouseEvent, id: string) => {
    const section = findSection(bar.current, id);
    if (!section || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    window.history.replaceState(null, '', `#${id}`);
    section.scrollIntoView({ behavior: scrollBehavior() });
    section.tabIndex = -1;
    section.classList.add('outline-none');
    section.focus({ preventScroll: true });
  };

  return (
    <nav ref={bar} aria-label="On this page" className="sticky top-0 z-25 bg-plate px-gutter">
      <ul
        ref={list}
        onScroll={measureHidden}
        className={`relative -mx-2.5 flex justify-between overflow-x-auto [scrollbar-width:none] sm:-mx-3 sm:justify-start sm:gap-[clamp(0px,1vw,14px)] ${hidden.left ? 'mask-l-from-82%' : ''} ${hidden.right ? 'mask-r-from-82%' : ''}`}
      >
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === current ? 'true' : undefined}
              onClick={(event) => goTo(event, id)}
              className="flex h-[58px] items-center px-2.5 text-[19px] font-semibold whitespace-nowrap transition-colors duration-300 hover:text-amber focus-visible:-outline-offset-3 aria-[current=true]:text-amber sm:px-3 sm:text-[21px]"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
