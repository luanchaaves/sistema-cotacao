import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'roboled-partner-secret-super-secure-key-2026-quote-system'
);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') || '';

  // 1. Opcional: Restringir /admin ao domínio autorizado se ADMIN_HOST estiver configurado
  const allowedAdminHost = process.env.ADMIN_HOST; // ex: "gestao.roboledpartner.com.br"
  if (
    allowedAdminHost &&
    pathname.startsWith('/admin') &&
    !host.includes(allowedAdminHost) &&
    !host.includes('localhost') &&
    !host.includes('127.0.0.1')
  ) {
    return new NextResponse('Not Found', { status: 404 });
  }

  // 2. Proteção de rotas administrativas no Edge Middleware
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const sessionToken = request.cookies.get('admin_session_token')?.value;

    if (!sessionToken) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/admin/login';
      return NextResponse.redirect(loginUrl);
    }

    try {
      await jwtVerify(sessionToken, JWT_SECRET);
    } catch {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/admin/login';
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete('admin_session_token');
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
