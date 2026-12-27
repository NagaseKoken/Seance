'use client';

import { useEffect, useRef } from 'react';

interface Drop {
  x: number;
  y: number;
  depth: number;
}

const DROPS = 130;
const COLOR = '#cfe0ff';
const STRONGEST = 0.26;
const STREAK = { x: -3.4, y: 34 };
const SPEED = { x: -0.11, y: 1.5 };
const SPREAD = 1.2;
const TOP = -0.08;
const BOTTOM = 1.05;
const LONGEST_STEP_MS = 50;
const SHARPEST = 2;

const newDrop = (): Drop => ({ x: Math.random() * SPREAD, y: Math.random(), depth: 0.35 + Math.random() * 0.65 });

function fall(drop: Drop, seconds: number) {
  drop.x += seconds * SPEED.x * drop.depth;
  drop.y += seconds * SPEED.y * drop.depth;
  if (drop.y <= BOTTOM) return;
  drop.x = Math.random() * SPREAD;
  drop.y = TOP;
}

function startRain(canvas: HTMLCanvasElement, pen: CanvasRenderingContext2D) {
  const drops = Array.from({ length: DROPS }, newDrop);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const size = { width: 0, height: 0 };
  let onScreen = false;
  let frame = 0;
  let previous: number | null = null;

  const paint = (now: number) => {
    const seconds = Math.min(now - (previous ?? now), LONGEST_STEP_MS) / 1000;
    previous = now;
    pen.clearRect(0, 0, size.width, size.height);
    pen.strokeStyle = COLOR;
    for (const drop of drops) {
      fall(drop, seconds);
      const x = drop.x * size.width;
      const y = drop.y * size.height;
      pen.globalAlpha = STRONGEST * drop.depth;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + STREAK.x * drop.depth, y + STREAK.y * drop.depth);
      pen.stroke();
    }
    frame = requestAnimationFrame(paint);
  };

  const update = () => {
    cancelAnimationFrame(frame);
    previous = null;
    if (still.matches) pen.clearRect(0, 0, size.width, size.height);
    else if (onScreen && !document.hidden) frame = requestAnimationFrame(paint);
  };

  const resizing = new ResizeObserver(() => {
    const sharpness = Math.min(window.devicePixelRatio, SHARPEST);
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    canvas.width = Math.round(size.width * sharpness);
    canvas.height = Math.round(size.height * sharpness);
    pen.scale(sharpness, sharpness);
  });
  const watching = new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    update();
  });

  resizing.observe(canvas);
  watching.observe(canvas);
  still.addEventListener('change', update, { signal: listeners.signal });
  document.addEventListener('visibilitychange', update, { signal: listeners.signal });

  return () => {
    cancelAnimationFrame(frame);
    resizing.disconnect();
    watching.disconnect();
    listeners.abort();
  };
}

export function Rain() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const pen = canvas.current?.getContext('2d');
    return pen ? startRain(pen.canvas, pen) : undefined;
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
