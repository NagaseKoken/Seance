import Image from 'next/image';

export function AbilityIcon({
  icon,
  isLit,
  sizes,
  className,
}: {
  icon: string;
  isLit: boolean;
  sizes: string;
  className: string;
}) {
  return (
    <span className={`@container block aspect-square overflow-hidden ${className}`}>
      <Image
        src={icon}
        alt=""
        width={137}
        height={137}
        sizes={sizes}
        loading="eager"
        className={`block size-full ${isLit ? '-translate-y-full drop-shadow-[0_100cqw_0_var(--color-amber)]' : ''}`}
      />
    </span>
  );
}
