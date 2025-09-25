import { NextRequest, NextResponse } from 'next/server';
import { setSecurityHeaders, rateLimit, rateLimitConfigs, detectSuspiciousActivity, suspiciousActivityConfigs, logSecurityEvent, getClientIP } from '@/lib/security';

// Configuración de CSP más estricta para producción
export function getProductionCSP(): string {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    // CSP más permisiva para desarrollo
    return "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;";
  }

  // CSP estricta para producción
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://accounts.google.com https://apis.google.com https://www.google.com https://ssl.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://lh3.googleusercontent.com https://classroom.google.com https://ssl.gstatic.com https://*.googleapis.com",
    "connect-src 'self' https://api.classroom.google.com https://oauth2.googleapis.com https://www.googleapis.com https://accounts.google.com https://*.upstash.io wss://*.upstash.io",
    "frame-src https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests"
  ];

  return cspDirectives.join('; ');
}

// Headers de seguridad mejorados para producción
export function setProductionSecurityHeaders(response: NextResponse): NextResponse {
  const isProduction = process.env.NODE_ENV === 'production';

  // Headers básicos de seguridad
  setSecurityHeaders(response);

  // CSP mejorada
  response.headers.set('Content-Security-Policy', getProductionCSP());

  // HSTS más estricto en producción
  if (isProduction) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload'
    );
  }

  // Permissions Policy más restrictiva
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), vr=(), accelerometer=(), gyroscope=(), magnetometer=(), clipboard-read=(), clipboard-write=(), web-share=()'
  );

  // Cross-Origin headers para mayor seguridad
  response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'cross-origin');

  // Cache control seguro para APIs
  if (response.url?.includes('/api/')) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    response.headers.set('Surrogate-Control', 'no-store');
  }

  // Remove información sensible del server
  response.headers.delete('x-powered-by');
  response.headers.delete('server');

  return response;
}

// Validación de dominio para prevenir ataques de redirection
export function validateRedirectUrl(url: string, allowedDomains: string[]): boolean {
  try {
    const parsedUrl = new URL(url);

    // Solo permitir HTTPS en producción
    if (process.env.NODE_ENV === 'production' && parsedUrl.protocol !== 'https:') {
      return false;
    }

    // Verificar dominio permitido
    return allowedDomains.some(domain => {
      if (domain.startsWith('.')) {
        // Wildcard subdomain
        return parsedUrl.hostname.endsWith(domain);
      }
      return parsedUrl.hostname === domain || parsedUrl.hostname.endsWith('.' + domain);
    });
  } catch {
    return false;
  }
}

// Configuración de rate limiting específica para producción
export const productionRateLimits = {
  // API general más restrictiva
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutos
    maxRequests: 60, // Reducido de 100
    keyGenerator: (req: NextRequest) => getClientIP(req),
  },

  // Autenticación muy restrictiva
  auth: {
    windowMs: 15 * 60 * 1000,
    maxRequests: 3, // Muy restrictivo
    keyGenerator: (req: NextRequest) => `auth:${getClientIP(req)}`,
  },

  // Health checks (más permisivo)
  health: {
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 20,
    keyGenerator: (req: NextRequest) => `health:${getClientIP(req)}`,
  },

  // Cron jobs (solo desde Vercel)
  cron: {
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 2,
    keyGenerator: (req: NextRequest) => `cron:${getClientIP(req)}`,
  },

  // Google Classroom API
  classroom: {
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 30,
    keyGenerator: (req: NextRequest) => `classroom:${getClientIP(req)}`,
  }
};

// Middleware de validación de Vercel Cron
export function validateVercelCron(request: NextRequest): boolean {
  const cronSecret = request.headers.get('authorization');
  const userAgent = request.headers.get('user-agent');
  const vercelCronHeader = request.headers.get('x-vercel-cron');

  // Verificar que viene de Vercel Cron
  const isFromVercel = vercelCronHeader === '1' ||
                      (userAgent?.includes('vercel') ?? false) ||
                      cronSecret === `Bearer ${process.env.CRON_SECRET}`;

  if (!isFromVercel && process.env.NODE_ENV === 'production') {
    logSecurityEvent('UNAUTHORIZED_ACCESS', {
      endpoint: request.url,
      userAgent,
      ip: getClientIP(request),
      reason: 'Invalid cron request'
    });
    return false;
  }

  return true;
}

// Middleware de protección contra bots maliciosos
export function detectMaliciousBot(request: NextRequest): boolean {
  const userAgent = request.headers.get('user-agent') || '';
  const ip = getClientIP(request);

  // Lista de user agents sospechosos
  const suspiciousAgents = [
    'bot', 'crawler', 'spider', 'scraper', 'scanner',
    'hack', 'exploit', 'nikto', 'sqlmap', 'nmap'
  ];

  const isSuspicious = suspiciousAgents.some(agent =>
    userAgent.toLowerCase().includes(agent.toLowerCase())
  );

  // Permitir bots legítimos conocidos
  const allowedBots = [
    'googlebot', 'bingbot', 'slurp', 'duckduckbot',
    'baiduspider', 'yandexbot', 'facebookexternalhit',
    'twitterbot', 'linkedinbot', 'uptimerobot'
  ];

  const isAllowedBot = allowedBots.some(bot =>
    userAgent.toLowerCase().includes(bot.toLowerCase())
  );

  if (isSuspicious && !isAllowedBot) {
    logSecurityEvent('SUSPICIOUS_ACTIVITY', {
      type: 'malicious_bot',
      userAgent,
      ip,
      url: request.url
    });
    return true;
  }

  return false;
}

// Validación de tamaño de payload
export function validatePayloadSize(request: NextRequest, maxSize: number = 1024 * 1024): boolean {
  const contentLength = request.headers.get('content-length');

  if (contentLength && parseInt(contentLength) > maxSize) {
    logSecurityEvent('SUSPICIOUS_ACTIVITY', {
      type: 'large_payload',
      size: contentLength,
      maxSize,
      ip: getClientIP(request)
    });
    return false;
  }

  return true;
}

// Middleware principal de seguridad para producción
export async function productionSecurityMiddleware(request: NextRequest): Promise<NextResponse | null> {
  const ip = getClientIP(request);
  const url = new URL(request.url);

  // 1. Detectar bots maliciosos
  if (detectMaliciousBot(request)) {
    return NextResponse.json(
      { error: 'Access denied' },
      { status: 403 }
    );
  }

  // 2. Validar tamaño de payload
  if (!validatePayloadSize(request)) {
    return NextResponse.json(
      { error: 'Payload too large' },
      { status: 413 }
    );
  }

  // 3. Validar cron jobs
  if (url.pathname.startsWith('/api/cron/')) {
    if (!validateVercelCron(request)) {
      return NextResponse.json(
        { error: 'Unauthorized cron access' },
        { status: 401 }
      );
    }

    // Rate limit para cron jobs
    const rateLimitResult = await rateLimit(request, productionRateLimits.cron);
    if (!rateLimitResult.success) {
      logSecurityEvent('RATE_LIMIT_EXCEEDED', {
        endpoint: url.pathname,
        ip,
        type: 'cron'
      });
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      );
    }
  }

  // 4. Rate limiting por tipo de endpoint
  let rateLimitConfig = productionRateLimits.api; // default

  if (url.pathname.startsWith('/api/auth/')) {
    rateLimitConfig = productionRateLimits.auth;
  } else if (url.pathname === '/api/health') {
    rateLimitConfig = productionRateLimits.health;
  } else if (url.pathname.startsWith('/api/google-classroom/')) {
    rateLimitConfig = productionRateLimits.classroom;
  }

  // Solo aplicar rate limiting si no es un cron job
  if (!url.pathname.startsWith('/api/cron/')) {
    const rateLimitResult = await rateLimit(request, rateLimitConfig);
    if (!rateLimitResult.success) {
      logSecurityEvent('RATE_LIMIT_EXCEEDED', {
        endpoint: url.pathname,
        ip
      });

      const response = NextResponse.json(
        {
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000),
        },
        { status: 429 }
      );

      response.headers.set('X-RateLimit-Limit', rateLimitResult.limit.toString());
      response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
      response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString());
      response.headers.set('Retry-After', Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString());

      return setProductionSecurityHeaders(response);
    }
  }

  // 5. Detectar actividad sospechosa para endpoints sensibles
  if (url.pathname.startsWith('/api/auth/') || url.pathname.includes('admin')) {
    const suspiciousCheck = await detectSuspiciousActivity(ip, suspiciousActivityConfigs.login);
    if (suspiciousCheck.isBlocked) {
      return NextResponse.json(
        {
          error: 'Access temporarily blocked',
          message: 'Too many failed attempts. Please try again later.',
          retryAfter: Math.ceil((suspiciousCheck.remainingTime || 0) / 1000)
        },
        { status: 429 }
      );
    }
  }

  // Si llegamos aquí, la request es válida
  return null; // Continuar con el procesamiento normal
}

// Función helper para aplicar todas las configuraciones de seguridad
export function applyProductionSecurity(response: NextResponse): NextResponse {
  return setProductionSecurityHeaders(response);
}

// Configuración de dominios permitidos para redirects
export const allowedRedirectDomains = [
  'localhost',
  '127.0.0.1',
  '.vercel.app',
  '.nerdearla.com', // ajustar según tu dominio
  'accounts.google.com',
  'classroom.google.com'
];

// Función para validar orígenes permitidos
export function validateOrigin(origin: string | null): boolean {
  if (!origin) return true; // Same-origin requests

  const allowedOrigins = [
    process.env.NEXTAUTH_URL,
    process.env.ALLOWED_ORIGIN,
    'https://accounts.google.com',
    'https://classroom.google.com',
  ].filter(Boolean) as string[];

  // En desarrollo, permitir localhost
  if (process.env.NODE_ENV === 'development') {
    allowedOrigins.push('http://localhost:3000', 'http://127.0.0.1:3000');
  }

  return allowedOrigins.some(allowed => origin === allowed);
}