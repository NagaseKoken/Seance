import type { Ability } from '@/abilities';
import { delayBy } from '@/components/css-variables';
import { AbilityIcon } from './ability-icon';

export function AbilityPicker({
  abilities,
  chosen,
  hasChosen,
  onChoose,
}: {
  abilities: readonly Ability[];
  chosen: number;
  hasChosen: boolean;
  onChoose: (index: number) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Choose an ability"
      className="mt-[clamp(20px,3.6svh,38px)] grid max-w-[640px] grid-cols-4 items-start gap-x-3 md:w-[52vw] md:gap-x-[clamp(10px,1.8vw,26px)]"
    >
      {abilities.map(({ id, name, icon }, index) => {
        const isChosen = index === chosen;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChoose(index)}
            style={delayBy(0.3 + index * 0.07)}
            className="group/ability animate-fall justify-self-start text-left transition-colors duration-300 hover:text-amber aria-pressed:text-amber"
          >
            <span className="block transition-transform duration-500 ease-settle group-hover/ability:-translate-y-1 group-active/ability:scale-95">
              <AbilityIcon
                icon={icon}
                isLit={isChosen}
                sizes="86px"
                className={`w-[clamp(60px,5.9vw,86px)] ${isChosen && hasChosen ? 'animate-flip' : ''}`}
              />
            </span>
            <span className="mt-2 block leading-[1.05] font-semibold text-balance max-md:sr-only">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
