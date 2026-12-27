'use client';

import { Component, createRef, type ReactNode } from 'react';

const SLIDE = 'slide-to-new-place';
const NEAR_SCREEN = 200;
const TIMING = { id: SLIDE, duration: 620, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' } as const satisfies KeyframeAnimationOptions;

interface Place {
  left: number;
  top: number;
}

interface SlidingListProps {
  backToTopOn: unknown;
  className?: string;
  children: ReactNode;
}

export class SlidingList extends Component<SlidingListProps, object, ReadonlyMap<string, Place>> {
  private readonly list = createRef<HTMLDivElement>();

  private cells(): { key: string; element: HTMLElement }[] {
    const found = this.list.current?.querySelectorAll<HTMLElement>('[data-slide]') ?? [];
    return Array.from(found).flatMap((element) => {
      const key = element.dataset.slide;
      return key ? [{ key, element }] : [];
    });
  }

  override getSnapshotBeforeUpdate(): ReadonlyMap<string, Place> {
    const places = new Map<string, Place>();
    for (const { key, element } of this.cells()) {
      const { left, top, bottom } = element.getBoundingClientRect();
      if (bottom > -NEAR_SCREEN && top < window.innerHeight + NEAR_SCREEN) places.set(key, { left, top });
    }
    return places;
  }

  override componentDidUpdate(previous: SlidingListProps, _state: object, before: ReadonlyMap<string, Place>) {
    const list = this.list.current;
    if (!list) return;
    if (previous.backToTopOn !== this.props.backToTopOn && list.getBoundingClientRect().top < 0) {
      list.scrollIntoView({ block: 'start' });
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const moves = this.cells().flatMap(({ key, element }) => {
      const from = before.get(key);
      if (!from) return [];
      const running = element.getAnimations().filter((animation) => animation.id === SLIDE);
      return [{ element, from, running }];
    });
    for (const { running } of moves) running.forEach((animation) => animation.cancel());
    const measured = moves.map(({ element, from }) => ({ element, from, to: element.getBoundingClientRect() }));
    for (const { element, from, to } of measured) {
      const x = from.left - to.left;
      const y = from.top - to.top;
      if (Math.abs(x) + Math.abs(y) > 1) {
        element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], TIMING);
      }
    }
  }

  override render() {
    return (
      <div ref={this.list} className={this.props.className}>
        {this.props.children}
      </div>
    );
  }
}
