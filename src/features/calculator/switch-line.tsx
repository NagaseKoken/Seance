import type { ReactNode } from 'react';

export function SwitchLine({
  isOn,
  onFlip,
  className,
  children,
}: {
  isOn: boolean;
  onFlip: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={onFlip}
      className={`flex items-center gap-3 rounded-sm text-left transition-colors duration-250 hover:bg-cream/10 ${className}`}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-[42px] flex-none rounded-xl transition-colors duration-250 ${isOn ? 'bg-amber' : 'bg-cream/20'}`}
      >
        <span
          className={`absolute top-[3px] left-[3px] size-[18px] rounded-full transition-transform duration-250 ease-settle ${isOn ? 'translate-x-[18px] bg-coal' : 'bg-cream'}`}
        />
      </span>
    </button>
  );
}
