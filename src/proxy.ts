import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/infrastructure/auth/session';

const PUBLIC_PATHS = [
  '/login',
  '/robots.txt',
  '/sitemap.xml',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/health',
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

function buildCspHeader(nonce: string, isHttps: boolean, isDev: boolean): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self'",
    "worker-src 'self'",
    "child-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (isHttps) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

function applySecurityHeaders(
  response: NextResponse,
  csp: string,
  isHttps: boolean,
  isStaticAsset: boolean
) {
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  if (isHttps) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload'
    );
  }
  if (!isStaticAsset) {
    response.headers.set(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private'
    );
    response.headers.set('Pragma', 'no-cache');
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isDev = process.env.NODE_ENV === 'development';
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const isHttps =
    forwardedProto === 'https' || request.nextUrl.protocol === 'https:';

  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = Buffer.from(nonceBytes).toString('base64');
  const csp = buildCspHeader(nonce, isHttps, isDev);

  const isApi = pathname.startsWith('/api/');
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  // Redirección optimista en rutas de página protegidas (la autorización real siempre se valida en servidor/API)
  if (!isApi && !isPublicPath(pathname)) {
    const session = token ? await verifySessionToken(token) : null;
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      if (pathname !== '/') {
        loginUrl.searchParams.set('next', pathname);
      }
      const redirectRes = NextResponse.redirect(loginUrl);
      applySecurityHeaders(redirectRes, csp, isHttps, false);
      return redirectRes;
    }

    // Restricciones de navegación por rol
    if (
      (pathname.startsWith('/usuarios') || pathname.startsWith('/menu-admin')) &&
      session.role !== 'ADMIN'
    ) {
      const redirectRes = NextResponse.redirect(new URL('/', request.url));
      applySecurityHeaders(redirectRes, csp, isHttps, false);
      return redirectRes;
    }

    if (
      pathname.startsWith('/reportes') &&
      session.role !== 'ADMIN' &&
      session.role !== 'CASHIER'
    ) {
      const redirectRes = NextResponse.redirect(new URL('/', request.url));
      applySecurityHeaders(redirectRes, csp, isHttps, false);
      return redirectRes;
    }
  }

  // Si ya está autenticado y visita /login, redirigir al POS principal
  if (pathname === '/login' && token) {
    const session = await verifySessionToken(token);
    if (session) {
      const redirectRes = NextResponse.redirect(new URL('/', request.url));
      applySecurityHeaders(redirectRes, csp, isHttps, false);
      return redirectRes;
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  applySecurityHeaders(response, csp, isHttps, false);
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/static|_next/image|images/|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
