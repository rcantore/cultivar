import { withAuth } from "next-auth/middleware"
import { NextRequest, NextResponse } from "next/server"
import {
  createRateLimitMiddleware,
  rateLimitConfigs,
  setupCORS,
  setSecurityHeaders,
  logSecurityEvent,
  getClientIP
} from "@/lib/security"
import {
  productionSecurityMiddleware,
  applyProductionSecurity,
  validateOrigin,
  productionRateLimits
} from "@/lib/production-security"

// Determinar si usar configuraciones de producción
const isProduction = process.env.NODE_ENV === 'production'

// Rate limit middleware para diferentes rutas
const apiRateLimit = createRateLimitMiddleware(
  isProduction ? productionRateLimits.api : rateLimitConfigs.api
)
const authRateLimit = createRateLimitMiddleware(
  isProduction ? productionRateLimits.auth : rateLimitConfigs.auth
)

export default withAuth(
  async function middleware(req: NextRequest & { nextauth: { token: any } }) {
    const token = req.nextauth.token
    const { pathname } = req.nextUrl
    let response: NextResponse | null = null

    // En producción, aplicar middleware de seguridad avanzado primero
    if (isProduction) {
      const securityResponse = await productionSecurityMiddleware(req)
      if (securityResponse) {
        return securityResponse // Bloquear la request si no pasa los checks de seguridad
      }
    }

    // Validar origen para requests con CORS
    const origin = req.headers.get('origin')
    if (origin && !validateOrigin(origin)) {
      logSecurityEvent('UNAUTHORIZED_ACCESS', {
        path: pathname,
        origin,
        ip: getClientIP(req),
        reason: 'invalid_origin'
      })
      return NextResponse.json(
        { error: 'Origin not allowed' },
        { status: 403 }
      )
    }

    // Aplicar rate limiting específico por ruta (con configuraciones apropiadas)
    if (pathname.startsWith("/api/auth/")) {
      response = await authRateLimit(req)
      if (response) {
        logSecurityEvent('RATE_LIMIT_EXCEEDED', {
          path: pathname,
          ip: getClientIP(req),
          type: 'auth'
        })
        return isProduction ? applyProductionSecurity(response) : response
      }
    } else if (pathname.startsWith("/api/")) {
      response = await apiRateLimit(req)
      if (response) {
        logSecurityEvent('RATE_LIMIT_EXCEEDED', {
          path: pathname,
          ip: getClientIP(req),
          type: 'api'
        })
        return isProduction ? applyProductionSecurity(response) : response
      }
    }

    // If user is accessing /dashboard without specifying a role-specific path
    if (pathname === "/dashboard" && token?.role) {
      const redirectMap = {
        COORDINATOR: "/dashboard/coordinator",
        TEACHER: "/dashboard/teacher",
        STUDENT: "/dashboard/student"
      }

      const redirectPath = redirectMap[token.role as keyof typeof redirectMap]
      if (redirectPath) {
        const url = req.nextUrl.clone()
        url.pathname = redirectPath
        response = NextResponse.redirect(url)
      }
    }

    // Role-based access control
    if (pathname.startsWith("/dashboard/coordinator")) {
      if (token?.role !== "COORDINATOR") {
        logSecurityEvent('UNAUTHORIZED_ACCESS', {
          path: pathname,
          userRole: token?.role,
          requiredRole: 'COORDINATOR',
          userId: token?.sub,
          ip: getClientIP(req)
        })
        const url = req.nextUrl.clone()
        url.pathname = "/auth/unauthorized"
        response = NextResponse.redirect(url)
      }
    }

    if (pathname.startsWith("/dashboard/teacher")) {
      if (!["TEACHER", "COORDINATOR"].includes(token?.role)) {
        logSecurityEvent('UNAUTHORIZED_ACCESS', {
          path: pathname,
          userRole: token?.role,
          requiredRoles: ['TEACHER', 'COORDINATOR'],
          userId: token?.sub,
          ip: getClientIP(req)
        })
        const url = req.nextUrl.clone()
        url.pathname = "/auth/unauthorized"
        response = NextResponse.redirect(url)
      }
    }

    if (pathname.startsWith("/dashboard/student")) {
      if (token?.role !== "STUDENT") {
        logSecurityEvent('UNAUTHORIZED_ACCESS', {
          path: pathname,
          userRole: token?.role,
          requiredRole: 'STUDENT',
          userId: token?.sub,
          ip: getClientIP(req)
        })
        const url = req.nextUrl.clone()
        url.pathname = "/auth/unauthorized"
        response = NextResponse.redirect(url)
      }
    }

    // Si no hay response específica, continuar normalmente
    if (!response) {
      response = NextResponse.next()
    }

    // Aplicar configuraciones de seguridad apropiadas según el entorno
    if (isProduction) {
      response = applyProductionSecurity(response)
    } else {
      response = setupCORS(req, response)
      response = setSecurityHeaders(response)
    }

    // Headers adicionales para rutas sensibles
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/")) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow')

      if (pathname.startsWith("/api/") && pathname !== "/api/health") {
        response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
        response.headers.set('Pragma', 'no-cache')
        response.headers.set('Expires', '0')
      }
    }

    // Headers adicionales de seguridad para producción
    if (isProduction) {
      response.headers.set('X-Environment', 'production')
      response.headers.set('X-Request-ID', crypto.randomUUID())
    }

    return response
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl

        // Allow access to health check endpoint
        if (pathname === "/api/health") {
          return true
        }

        // Allow access to public auth pages
        if (pathname.startsWith("/auth/")) {
          return true
        }

        // Allow access to public API routes (pero ya están protegidas por rate limiting)
        if (pathname.startsWith("/api/auth/")) {
          return true
        }

        // Require token for protected routes
        if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/")) {
          if (!token) {
            logSecurityEvent('UNAUTHORIZED_ACCESS', {
              path: pathname,
              reason: 'no_token',
              ip: req.headers.get('x-forwarded-for') || req.ip || 'unknown'
            })
          }
          return !!token
        }

        // Allow access to other public pages
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!api|_next/static|_next/image|favicon.ico|public).*)",
  ],
}