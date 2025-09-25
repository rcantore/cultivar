"use client"

import { signOut } from "next-auth/react"
import { useState } from "react"
import { Loader2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/app/components/ui/alert-dialog"

interface SignOutButtonProps {
  children: React.ReactNode
  className?: string
  showConfirmation?: boolean
}

export function SignOutButton({ children, className, showConfirmation = true }: SignOutButtonProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleSignOut = async () => {
    setIsLoading(true)
    try {
      await signOut({
        callbackUrl: "/",
        redirect: true
      })
    } catch (error) {
      console.error("Error during sign out:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const buttonContent = isLoading ? (
    <>
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      <span>Cerrando sesión...</span>
    </>
  ) : (
    children
  )

  if (!showConfirmation) {
    return (
      <div
        onClick={handleSignOut}
        className={`flex items-center w-full ${isLoading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'} ${className}`}
      >
        {buttonContent}
      </div>
    )
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <div
          className={`flex items-center w-full ${isLoading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'} ${className}`}
        >
          {buttonContent}
        </div>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Cerrar sesión?</AlertDialogTitle>
          <AlertDialogDescription>
            Estás a punto de cerrar tu sesión en Cultivar Dashboard.
            Tendrás que iniciar sesión nuevamente para acceder a tu cuenta.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleSignOut}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            Cerrar sesión
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}