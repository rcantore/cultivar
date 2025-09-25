import { NextRequest, NextResponse } from 'next/server';
import { getCache, setCache } from '@/lib/redis-config';

// Configuración de rate limiting
interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyGenerator: (request: NextRequest) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

// Configuraciones predefinidas
export const rateLimitConfigs = {
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutos
    maxRequests: parseInt(process.env.RATE_LIMIT_RPM || '100'),
    keyGenerator: (req: NextRequest) => getClientIP(req),
  },
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutos
    maxRequests: 5, // Más restrictivo para auth
    keyGenerator: (req: NextRequest) => `auth:${getClientIP(req)}`,
  },
  sensitive: {
    windowMs: 60 * 60 * 1000, // 1 hora
    maxRequests: 10, // Muy restrictivo
    keyGenerator: (req: NextRequest) => `sensitive:${getClientIP(req)}`,
  },
};

// Extraer IP del cliente
export function getClientIP(request: NextRequest): string {
  // Vercel headers
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const vercelForwardedFor = request.headers.get('x-vercel-forwarded-for');

  if (vercelForwardedFor) {
    return vercelForwardedFor.split(',')[0].trim();
  }

  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  if (realIP) {
    return realIP.trim();
  }

  // Fallback
  return request.ip || 'unknown';
}

// Implementación de rate limiting
export async function rateLimit(
  request: NextRequest,
  config: RateLimitConfig
): Promise<{ success: boolean; limit: number; remaining: number; resetTime: number }> {
  const key = `rate_limit:${config.keyGenerator(request)}`;
  const now = Date.now();
  const windowStart = now - config.windowMs;

  try {
    // Intentar usar Redis primero
    const cachedData = await getCache<{
      requests: number[];
      resetTime: number;
    }>(key);

    let requests: number[] = [];
    let resetTime = now + config.windowMs;

    if (cachedData) {
      // Filtrar requests dentro de la ventana actual
      requests = cachedData.requests.filter(time => time > windowStart);
      resetTime = cachedData.resetTime;

      // Si la ventana ha expirado, reset
      if (now >= resetTime) {
        requests = [];
        resetTime = now + config.windowMs;
      }
    }

    // Añadir la request actual
    requests.push(now);

    const remaining = Math.max(0, config.maxRequests - requests.length);
    const success = requests.length <= config.maxRequests;

    // Guardar en cache
    await setCache(key, { requests, resetTime }, Math.ceil(config.windowMs / 1000));

    return {
      success,
      limit: config.maxRequests,
      remaining,
      resetTime,
    };

  } catch (error) {
    console.warn('Rate limit check failed, allowing request:', error);
    // En caso de error, permitir la request (fail open)
    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - 1,
      resetTime: now + config.windowMs,
    };
  }
}

// Middleware de rate limiting
export function createRateLimitMiddleware(config: RateLimitConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    const result = await rateLimit(request, config);

    if (!result.success) {
      console.warn(`Rate limit exceeded for ${config.keyGenerator(request)}`);

      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
        },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': result.limit.toString(),
            'X-RateLimit-Remaining': result.remaining.toString(),
            'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
            'Retry-After': Math.ceil((result.resetTime - Date.now()) / 1000).toString(),
          },
        }
      );
    }

    // Agregar headers informativos
    return NextResponse.next({
      headers: {
        'X-RateLimit-Limit': result.limit.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
      },
    });
  };
}

// Configuración CORS
export function setupCORS(request: NextRequest, response: NextResponse) {
  const allowedOrigins = [
    process.env.NEXTAUTH_URL,
    process.env.ALLOWED_ORIGIN,
    'https://accounts.google.com',
    'https://classroom.google.com',
  ].filter(Boolean) as string[];

  const origin = request.headers.get('origin');
  const isAllowedOrigin = !origin || allowedOrigins.some(allowed =>
    origin === allowed || (allowed.includes('localhost') && origin.includes('localhost'))
  );

  if (isAllowedOrigin) {
    response.headers.set('Access-Control-Allow-Origin', origin || '*');
  }

  response.headers.set('Access-Control-Allow-Credentials', 'true');
  response.headers.set(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, DELETE, OPTIONS'
  );
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept, Origin'
  );
  response.headers.set('Access-Control-Max-Age', '86400'); // 24 horas

  return response;
}

// Validación de input para prevenir inyecciones
export function sanitizeInput(input: any): any {
  if (typeof input === 'string') {
    // Remover caracteres peligrosos básicos
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim();
  }

  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }

  if (typeof input === 'object' && input !== null) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[sanitizeInput(key)] = sanitizeInput(value);
    }
    return sanitized;
  }

  return input;
}

// Validación de tokens JWT
export function validateJWT(token: string): boolean {
  try {
    // Verificación básica del formato JWT
    const parts = token.split('.');
    if (parts.length !== 3) return false;

    // Verificar que sean base64 válidos
    parts.forEach(part => {
      atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    });

    return true;
  } catch {
    return false;
  }
}

// Logging de seguridad
export function logSecurityEvent(
  event: 'RATE_LIMIT_EXCEEDED' | 'UNAUTHORIZED_ACCESS' | 'INVALID_TOKEN' | 'SUSPICIOUS_ACTIVITY',
  details: Record<string, any>
) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    event,
    details: sanitizeInput(details),
    environment: process.env.NODE_ENV,
  };

  // En producción, esto debería enviarse a un sistema de logging
  if (process.env.NODE_ENV === 'production') {
    console.warn('SECURITY_EVENT:', JSON.stringify(logEntry));
  } else {
    console.log('Security Event:', logEntry);
  }
}

// Headers de seguridad adicionales
export function setSecurityHeaders(response: NextResponse): NextResponse {
  // Prevenir clickjacking
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');

  // Prevenir MIME type sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff');

  // Habilitar protección XSS del navegador
  response.headers.set('X-XSS-Protection', '1; mode=block');

  // Referrer policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions policy
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );

  // HSTS solo en producción con HTTPS
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  return response;
}

// Detector de actividad sospechosa
export interface SuspiciousActivityConfig {
  maxFailedAttempts: number;
  timeWindow: number;
  blockDuration: number;
}

export async function detectSuspiciousActivity(
  identifier: string,
  config: SuspiciousActivityConfig
): Promise<{ isBlocked: boolean; remainingTime?: number }> {
  const key = `suspicious:${identifier}`;

  try {
    const data = await getCache<{
      attempts: number[];
      blockedUntil?: number;
    }>(key);

    const now = Date.now();

    // Verificar si está actualmente bloqueado
    if (data?.blockedUntil && now < data.blockedUntil) {
      return {
        isBlocked: true,
        remainingTime: data.blockedUntil - now,
      };
    }

    // Filtrar intentos dentro de la ventana de tiempo
    const recentAttempts = data?.attempts?.filter(
      time => time > now - config.timeWindow
    ) || [];

    // Si se excede el límite, bloquear
    if (recentAttempts.length >= config.maxFailedAttempts) {
      const blockedUntil = now + config.blockDuration;
      await setCache(
        key,
        { attempts: recentAttempts, blockedUntil },
        Math.ceil(config.blockDuration / 1000)
      );

      logSecurityEvent('SUSPICIOUS_ACTIVITY', {
        identifier,
        attempts: recentAttempts.length,
        blockedUntil: new Date(blockedUntil).toISOString(),
      });

      return {
        isBlocked: true,
        remainingTime: config.blockDuration,
      };
    }

    return { isBlocked: false };

  } catch (error) {
    console.warn('Suspicious activity detection failed:', error);
    return { isBlocked: false };
  }
}

export async function recordFailedAttempt(
  identifier: string,
  config: SuspiciousActivityConfig
): Promise<void> {
  const key = `suspicious:${identifier}`;
  const now = Date.now();

  try {
    const data = await getCache<{
      attempts: number[];
      blockedUntil?: number;
    }>(key);

    const attempts = [
      ...(data?.attempts?.filter(time => time > now - config.timeWindow) || []),
      now,
    ];

    await setCache(
      key,
      { attempts },
      Math.ceil(config.timeWindow / 1000)
    );

  } catch (error) {
    console.warn('Failed to record failed attempt:', error);
  }
}

// Export de configuraciones predefinidas
export const suspiciousActivityConfigs = {
  login: {
    maxFailedAttempts: 5,
    timeWindow: 15 * 60 * 1000, // 15 minutos
    blockDuration: 30 * 60 * 1000, // 30 minutos
  },
  api: {
    maxFailedAttempts: 20,
    timeWindow: 60 * 60 * 1000, // 1 hora
    blockDuration: 60 * 60 * 1000, // 1 hora
  },
};