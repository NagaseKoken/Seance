import { HomeLink } from './home-link';
import { NavLink } from './nav-link';

export function SiteHeader() {
  return (
    <header className="relative z-30 flex items-center justify-between gap-3 px-gutter py-[22px]">
      <HomeLink />
      <nav aria-label="Main" className="flex only:mx-auto gap-[clamp(10px,3.4vw,14px)] text-[clamp(15px,4.8vw,21px)] font-semibold sm:gap-[clamp(14px,2.1vw,32px)] text-shadow-[0_1px_8px_rgb(5_7_12/0.7)]">
        <NavLink segment="items">Items</NavLink>
        <NavLink segment="heroes">Heroes</NavLink>
        <NavLink segment="calculator" staysWhenCurrent>
          Calculator
        </NavLink>
      </nav>
    </header>
  );
}
