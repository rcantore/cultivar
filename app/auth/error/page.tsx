"use client"

import { useSearchParams, useRouter } from "next/navigation"
import { CultivarLogo } from "@/app/components/cultivar/logo"
import { Button } from "@/app/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card"
import { Alert, AlertDescription } from "@/app/components/ui/alert"
import { AlertCircle, Home, RefreshCw } from "lucide-react"

export default function AuthErrorPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const error = searchParams.get("error")

  const getErrorDetails = (error: string | null) => {
    switch (error) {
      case "Configuration":
        return {
          title: "Error de Configuración",
          description: "Hay un problema con la configuración del servidor de autenticación.",
          suggestion: "Por favor, contacta al administrador del sistema."
        }
      case "AccessDenied":
        return {
          title: "Acceso Denegado",
          description: "No tienes permisos para acceder a esta aplicación.",
          suggestion: "Contacta al administrador si crees que deberías tener acceso."
        }
      case "Verification":
        return {
          title: "Error de Verificación",
          description: "El enlace de verificación ha expirado o es inválido.",
          suggestion: "Solicita un nuevo enlace de verificación."
        }
      case "OAuthSignin":
        return {
          title: "Error de OAuth",
          description: "Hubo un problema al intentar iniciar sesión con Google.",
          suggestion: "Verifica que tengas una conexión estable y vuelve a intentar."
        }
      case "OAuthCallback":
        return {
          title: "Error de Callback",
          description: "Error al procesar la respuesta de Google.",
          suggestion: "Intenta iniciar sesión nuevamente."
        }
      case "OAuthCreateAccount":
        return {
          title: "Error al Crear Cuenta",
          description: "No se pudo crear tu cuenta automáticamente.",
          suggestion: "Contacta al administrador para que configure tu cuenta manualmente."
        }
      case "EmailCreateAccount":
        return {
          title: "Error de Email",
          description: "No se pudo crear la cuenta con este email.",
          suggestion: "Verifica que el email sea correcto o contacta al administrador."
        }
      case "Callback":
        return {
          title: "Error de Callback",
          description: "Error general en el proceso de autenticación.",
          suggestion: "Intenta cerrar y abrir el navegador, luego vuelve a intentar."
        }
      case "OAuthAccountNotLinked":
        return {
          title: "Cuenta No Vinculada",
          description: "Ya existe una cuenta con este email usando otro método de inicio de sesión.",
          suggestion: "Contacta al administrador para vincular tu cuenta de Google."
        }
      case "EmailSignin":
        return {
          title: "Error de Email",
          description: "No se pudo enviar el email de inicio de sesión.",
          suggestion: "Verifica tu email y vuelve a intentar."
        }
      case "CredentialsSignin":
        return {
          title: "Credenciales Incorrectas",
          description: "Las credenciales proporcionadas no son válidas.",
          suggestion: "Verifica tu información e intenta nuevamente."
        }
      case "SessionRequired":
        return {
          title: "Sesión Requerida",
          description: "Debes iniciar sesión para acceder a esta página.",
          suggestion: "Haz clic en 'Intentar de Nuevo' para iniciar sesión."
        }
      default:
        return {
          title: "Error Desconocido",
          description: "Ocurrió un error inesperado durante la autenticación.",
          suggestion: "Intenta nuevamente o contacta al soporte técnico si el problema persiste."
        }
    }
  }

  const errorDetails = getErrorDetails(error)

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-red-100 dark:from-red-950 dark:via-gray-900 dark:to-red-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <div className="w-full max-w-2xl">
            <div className="text-center mb-8">
              <CultivarLogo size="lg" className="mb-6" />
            </div>

            <Card className="mx-auto">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900">
                  <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
                <CardTitle className="text-2xl font-bold text-red-700 dark:text-red-300">
                  {errorDetails.title}
                </CardTitle>
                <CardDescription className="text-base">
                  {errorDetails.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Sugerencia:</strong> {errorDetails.suggestion}
                  </AlertDescription>
                </Alert>

                {error && (
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      <strong>Código de error:</strong> {error}
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <Button
                    onClick={() => router.push("/auth/login")}
                    variant="cultivar"
                    className="flex-1"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Intentar de Nuevo
                  </Button>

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
                    Si el problema persiste, contacta al soporte técnico en{" "}
                    <a
                      href="mailto:soporte@cultivar.edu"
                      className="text-cultivar-600 hover:text-cultivar-700 font-medium"
                    >
                      soporte@cultivar.edu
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