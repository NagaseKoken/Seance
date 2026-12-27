import Link from 'next/link';

export default function HeroNotFound() {
  return (
    <main className="min-h-[70vh] px-gutter pt-[12vh]">
      <h1 className="text-[clamp(56px,6vw,84px)] leading-[0.92] font-bold tracking-[-0.02em]">Hero not found</h1>
      <p className="mt-4 text-[26px]">There is no hero at this address.</p>
      <Link
        href="/heroes"
        className="mt-7 inline-flex h-[52px] items-center rounded-sm bg-amber px-[22px] font-bold text-coal transition-colors hover:bg-amber-light"
      >
        See all heroes
      </Link>
    </main>
  );
}
