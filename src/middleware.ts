import { NextRequest, NextResponse } from 'next/server';

/**
 * RoboLed Shield - Edge Security Middleware
 *
 * All administrative management is centralized in 'sistema-contrato' (gestao.roboledpartner.com.br).
 * Any legacy admin endpoints or paths (/admin/*, /api/admin/*) are permanently decommissioned
 * and blocked with HTTP 404 (Not Found) at the edge.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Intercept all legacy admin paths and return HTTP 404
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain',
        'X-RoboLed-Shield': 'v2.1.1-shield-legacy-admin-decommissioned',
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
