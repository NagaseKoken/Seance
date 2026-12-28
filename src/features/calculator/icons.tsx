const ICONS = {
  gun: { box: 32, paths: ['M3 9h22l1-2h2v7H16l-1.5 4H11l-2 8H4l2.5-11H3zM14 14l-1 3'] },
  fist: {
    box: 32,
    paths: [
      'M7 13V9.5a2.5 2.5 0 0 1 5 0V7.5a2.5 2.5 0 0 1 5 0v1a2.5 2.5 0 0 1 5 0v2a2.5 2.5 0 0 1 4 2V18c0 5-3.5 8-9 8s-10-3-10-8v-2.5C7 13 9 12.5 10 13.5l3 3',
    ],
  },
  plus: { box: 24, paths: ['M12 5v14M5 12h14'] },
  minus: { box: 24, paths: ['M5 12h14'] },
  up: { box: 24, paths: ['m6 14 6-6 6 6'] },
  cross: { box: 24, paths: ['m6 6 12 12M18 6 6 18'] },
  swap: { box: 24, paths: ['M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7'] },
} as const;

export function Icon({
  name,
  size,
  stroke = 2.2,
  className = '',
}: {
  name: keyof typeof ICONS;
  size: number;
  stroke?: number;
  className?: string;
}) {
  const { box, paths } = ICONS[name];
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`0 0 ${box} ${box}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block flex-none ${className}`}
    >
      {paths.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
