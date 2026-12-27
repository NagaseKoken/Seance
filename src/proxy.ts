import { NextResponse, type NextRequest } from 'next/server';

function isReadable(pathname: string): boolean {
  try {
    decodeURIComponent(pathname);
    return true;
  } catch {
    return false;
  }
}

export function proxy({ nextUrl }: NextRequest) {
  const address = nextUrl.clone();
  if (!isReadable(nextUrl.pathname)) {
    address.pathname = '/unreadable-address';
    return NextResponse.rewrite(address);
  }
  address.pathname = nextUrl.pathname.toLowerCase();
  return address.pathname === nextUrl.pathname ? NextResponse.next() : NextResponse.redirect(address, 308);
}

export const config = { matcher: ['/heroes/:slug', '/items/:slug'] };
