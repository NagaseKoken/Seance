import type { Metadata } from 'next';
import { Grenze } from 'next/font/google';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

const grenze = Grenze({
  variable: '--font-grenze',
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: { default: 'Séance', template: '%s | Séance' },
  description: 'Deadlock stats for every hero and item: win rates, matchups, tier list and shop.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${grenze.variable} overflow-x-clip`}>
      <body className="relative isolate min-h-screen overflow-x-clip">
        <SiteHeader />
        {children}
        <footer className="px-gutter pt-6 pb-10 text-[18px] text-muted">
          Heroes, items and stats come live from the community Deadlock API. Game updates come from Valve’s Steam posts. Séance is a fan site and is not made by Valve.
        </footer>
      </body>
    </html>
  );
}
