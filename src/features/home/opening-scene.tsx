import Image from 'next/image';
import skyline from '../../../public/art/skyline.webp';
import { OpeningDrift } from './opening-drift';
import { Rain } from './rain';

export function OpeningScene() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 -top-px bottom-0 overflow-hidden">
      <OpeningDrift>
        <Image
          src={skyline}
          alt=""
          fill
          preload
          sizes="max(100vw, 1500px)"
          className="scale-[1.04] animate-approach object-cover object-[50%_40%]"
        />
        <div className="absolute inset-[0_45%_20%_0] animate-lamp bg-[radial-gradient(closest-side_at_38%_52%,var(--color-amber),transparent)] opacity-40 mix-blend-overlay" />
        <div className="absolute inset-[0_0_20%_45%] animate-lightning bg-[radial-gradient(closest-side_at_62%_55%,var(--color-ice),transparent)] opacity-0 mix-blend-screen" />
      </OpeningDrift>
      <div className="absolute inset-x-0 top-0 h-[130px] bg-linear-to-b from-ink/75 to-transparent" />
      <Rain />
    </div>
  );
}
