import Image from 'next/image';
import uptownArt from '../../../public/art/uptown.webp';

export function FightBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[800px] overflow-hidden">
      <div className="absolute -inset-3.5 translate-x-(--scene-x,0px) translate-y-(--scene-y,0px) transition-transform duration-500 ease-out">
        <Image
          src={uptownArt}
          alt=""
          fill
          preload
          sizes="100vw"
          className="animate-drift object-cover object-[50%_60%] brightness-50 saturate-80"
        />
      </div>
      <div className="absolute inset-x-0 top-0 h-[150px] bg-linear-to-b from-ink/88 to-transparent" />
      <div className="absolute inset-x-0 top-[42%] bottom-0 bg-linear-to-t from-ink from-16% via-ink/66 via-56% to-transparent" />
    </div>
  );
}
