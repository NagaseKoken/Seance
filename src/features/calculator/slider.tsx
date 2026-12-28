import { cssVariables } from '@/components/css-variables';

const TRACK =
  '[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-[3px] [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--color-amber)_var(--filled),rgb(255_239_217/0.2)_var(--filled))] [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-[3px] [&::-moz-range-track]:bg-cream/20 [&::-moz-range-progress]:h-1.5 [&::-moz-range-progress]:rounded-[3px] [&::-moz-range-progress]:bg-amber';
const THUMB =
  '[&::-webkit-slider-thumb]:-mt-2 [&::-webkit-slider-thumb]:size-[22px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cream [&::-moz-range-thumb]:size-[22px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-cream';

export function Slider({
  label,
  valueText,
  value,
  max,
  onChange,
}: {
  label: string;
  valueText: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="range"
      min={1}
      max={max}
      step={1}
      value={value}
      aria-label={label}
      aria-valuetext={valueText}
      onChange={(event) => onChange(event.target.valueAsNumber)}
      style={cssVariables({ '--filled': `${((value - 1) / (max - 1)) * 100}%` })}
      className={`block h-8 w-full cursor-pointer appearance-none bg-transparent ${TRACK} ${THUMB}`}
    />
  );
}
