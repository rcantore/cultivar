"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Loader2 } from "lucide-react"
import { getRedirectPath } from "@/lib/auth"

interface AuthGuardProps {
  children: React.ReactNode
  allowedRoles?: string[]
  redirectTo?: string
  requireAuth?: boolean
}

export function AuthGuard({
  children,
  allowedRoles,
  redirectTo,
  requireAuth = true
}: AuthGuardProps) {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "loading") return // Still loading

    // If authentication is required but user is not authenticated
    if (requireAuth && status === "unauthenticated") {
      router.push(redirectTo || "/auth/login")
      return
    }

    // If user is authenticated but doesn't have required role
    if (session?.user && allowedRoles && !allowedRoles.includes(session.user.role)) {
      // Redirect to appropriate dashboard based on user role
      const userRedirectPath = getRedirectPath(session.user.role)
      router.push(redirectTo || userRedirectPath)
      return
    }
  }, [session, status, router, allowedRoles, redirectTo, requireAuth])

  // Show loading spinner while checking authentication
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-cultivar-600" />
          <p className="text-sm text-muted-foreground">Verificando autenticación...</p>
        </div>
      </div>
    )
  }

  // Don't render children if not authenticated and auth is required
  if (requireAuth && status === "unauthenticated") {
    return null
  }

  // Don't render children if user doesn't have required role
  if (session?.user && allowedRoles && !allowedRoles.includes(session.user.role)) {
    return null
  }

  return <>{children}</>
}

// Convenience components for specific roles
export function StudentGuard({ children }: { children: React.ReactNode }) {
  return <AuthGuard allowedRoles={["STUDENT"]}>{children}</AuthGuard>
}

export function TeacherGuard({ children }: { children: React.ReactNode }) {
  return <AuthGuard allowedRoles={["TEACHER", "COORDINATOR"]}>{children}</AuthGuard>
}

export function CoordinatorGuard({ children }: { children: React.ReactNode }) {
  return <AuthGuard allowedRoles={["COORDINATOR"]}>{children}</AuthGuard>
}