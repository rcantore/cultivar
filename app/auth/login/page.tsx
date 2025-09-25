"use client"

import { useSession, getSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect } from "react"
import { CultivarLogo } from "@/app/components/cultivar/logo"
import { LoginButton } from "@/app/components/auth/login-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card"
import { Alert, AlertDescription } from "@/app/components/ui/alert"
import { AlertCircle, BookOpen, Users, GraduationCap } from "lucide-react"
import { getRedirectPath } from "@/lib/auth"

export default function LoginPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const error = searchParams.get("error")
  const callbackUrl = searchParams.get("callbackUrl")

  useEffect(() => {
    if (session?.user) {
      const redirectPath = callbackUrl || getRedirectPath(session.user.role)
      router.push(redirectPath)
    }
  }, [session, router, callbackUrl])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">
          <CultivarLogo size="lg" />
        </div>
      </div>
    )
  }

  if (session) {
    return null // Will redirect via useEffect
  }

  const getErrorMessage = (error: string | null) => {
    switch (error) {
      case "OAuthSignin":
      case "OAuthCallback":
        return "Hubo un problema con la autenticación de Google. Por favor, intenta de nuevo."
      case "OAuthCreateAccount":
        return "No se pudo crear tu cuenta. Contacta al administrador si el problema persiste."
      case "EmailCreateAccount":
        return "No se pudo crear tu cuenta con este email."
      case "Callback":
        return "Error en el proceso de autenticación. Por favor, intenta de nuevo."
      case "OAuthAccountNotLinked":
        return "Esta cuenta ya existe con un proveedor diferente."
      case "EmailSignin":
        return "Error al iniciar sesión con email."
      case "CredentialsSignin":
        return "Credenciales incorrectas."
      case "default":
        return "Ocurrió un error durante el inicio de sesión. Por favor, intenta de nuevo."
      default:
        return null
    }
  }

  const errorMessage = getErrorMessage(error)

  return (
    <div className="min-h-screen bg-gradient-to-br from-cultivar-50 via-white to-cultivar-100 dark:from-cultivar-950 dark:via-gray-900 dark:to-cultivar-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <div className="w-full max-w-4xl">
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              {/* Left side - Branding and information */}
              <div className="flex flex-col space-y-8">
                <div className="text-center lg:text-left">
                  <CultivarLogo size="lg" className="mb-6 justify-center lg:justify-start" />
                  <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                    Semillero Digital
                  </h1>
                  <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
                    Plataforma educativa para el crecimiento y desarrollo académico
                  </p>
                </div>

                <div className="grid gap-4">
                  <div className="flex items-center space-x-3 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                    <BookOpen className="h-8 w-8 text-cultivar-600" />
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        Gestión de Cursos
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        Sincronización automática con Google Classroom
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                    <Users className="h-8 w-8 text-cultivar-600" />
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        Seguimiento Estudiantil
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        Asistencia, calificaciones y progreso académico
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                    <GraduationCap className="h-8 w-8 text-cultivar-600" />
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        Análisis y Reportes
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        Métricas personalizadas y reportes detallados
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right side - Login form */}
              <div className="flex justify-center">
                <Card className="w-full max-w-md">
                  <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold">
                      Iniciar Sesión
                    </CardTitle>
                    <CardDescription>
                      Accede con tu cuenta de Google para continuar
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {errorMessage && (
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{errorMessage}</AlertDescription>
                      </Alert>
                    )}

                    <LoginButton
                      callbackUrl={callbackUrl || "/dashboard"}
                      className="w-full"
                    />

                    <div className="text-center text-sm text-gray-600 dark:text-gray-400">
                      <p>
                        Al iniciar sesión, aceptas nuestros términos de servicio
                        y política de privacidad.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}