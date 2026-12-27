const SIZE = {
  header: { text: 'text-[44px] leading-[38px]', flame: 'top-[-0.23em]' },
  opening: { text: 'text-[clamp(98px,12vw,168px)] leading-none', flame: 'top-[-0.06em]' },
} as const;

export function Brand({ size }: { size: keyof typeof SIZE }) {
  const { text, flame } = SIZE[size];
  return (
    <span className={`block font-bold tracking-[-0.025em] whitespace-nowrap ${text}`}>
      S
      <span className="relative inline-block">
        e
        <svg
          viewBox="0 0 24 52"
          aria-hidden="true"
          className={`absolute left-[36%] h-[0.42em] origin-[45%_100%] animate-candle overflow-visible ${flame}`}
        >
          <path fill="#ffb84d" d="M19 0C19 13 24 20 24 34C24 45 19 52 11 52C4 52 0 46 0 37C0 23 14 17 19 0Z" />
          <path fill="#ffefd9" d="M14 26C14 33 18 36 18 42C18 47 15 50 11.5 50C7.5 50 5.5 47 5.5 43C5.5 36 12 34 14 26Z" />
        </svg>
      </span>
      ance
    </span>
  );
}
