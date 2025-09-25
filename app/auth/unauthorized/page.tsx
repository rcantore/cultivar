"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { CultivarLogo } from "@/app/components/cultivar/logo"
import { Button } from "@/app/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card"
import { Shield, Home, ArrowLeft } from "lucide-react"
import { getRedirectPath } from "@/lib/auth"

const roleLabels = {
  STUDENT: "Estudiante",
  TEACHER: "Docente",
  COORDINATOR: "Coordinador",
}

export default function UnauthorizedPage() {
  const { data: session } = useSession()
  const router = useRouter()

  const handleGoToDashboard = () => {
    if (session?.user?.role) {
      const dashboardPath = getRedirectPath(session.user.role)
      router.push(dashboardPath)
    } else {
      router.push("/dashboard")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-100 dark:from-orange-950 dark:via-gray-900 dark:to-orange-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <div className="w-full max-w-2xl">
            <div className="text-center mb-8">
              <CultivarLogo size="lg" className="mb-6" />
            </div>

            <Card className="mx-auto">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900">
                  <Shield className="h-8 w-8 text-orange-600 dark:text-orange-400" />
                </div>
                <CardTitle className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                  Acceso No Autorizado
                </CardTitle>
                <CardDescription className="text-base">
                  No tienes permisos para acceder a esta sección de la plataforma.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {session?.user && (
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Sesión actual: <strong>{session.user.name}</strong>
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Rol: <strong>{roleLabels[session.user.role as keyof typeof roleLabels]}</strong>
                    </p>
                  </div>
                )}

                <div className="text-center space-y-2">
                  <p className="text-gray-700 dark:text-gray-300">
                    Esta página requiere permisos específicos que tu cuenta actual no posee.
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Si crees que deberías tener acceso a esta sección, contacta al administrador del sistema.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  {session?.user ? (
                    <Button
                      onClick={handleGoToDashboard}
                      variant="cultivar"
                      className="flex-1"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Ir a Mi Dashboard
                    </Button>
                  ) : (
                    <Button
                      onClick={() => router.push("/auth/login")}
                      variant="cultivar"
                      className="flex-1"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Iniciar Sesión
                    </Button>
                  )}

                  <Button
                    onClick={() => router.push("/")}
                    variant="outline"
                    className="flex-1"
                  >
                    <Home className="mr-2 h-4 w-4" />
                    Ir al Inicio
                  </Button>
                </div>

                <div className="text-center text-sm text-gray-600 dark:text-gray-400">
                  <p>
                    Para solicitar permisos adicionales, contacta al administrador en{" "}
                    <a
                      href="mailto:admin@cultivar.edu"
                      className="text-cultivar-600 hover:text-cultivar-700 font-medium"
                    >
                      admin@cultivar.edu
                    </a>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}