import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { redirect } from "next/navigation"

export async function getCurrentUser() {
  const session = await getServerSession(authOptions)
  return session?.user
}

export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/auth/login")
  }
  return user
}

export async function requireRole(allowedRoles: string[]) {
  const user = await requireAuth()
  if (!allowedRoles.includes(user.role)) {
    redirect("/auth/unauthorized")
  }
  return user
}

export async function requireTeacher() {
  return requireRole(["TEACHER", "COORDINATOR"])
}

export async function requireCoordinator() {
  return requireRole(["COORDINATOR"])
}

export function getRedirectPath(role: string): string {
  switch (role) {
    case "COORDINATOR":
      return "/dashboard/coordinator"
    case "TEACHER":
      return "/dashboard/teacher"
    case "STUDENT":
      return "/dashboard/student"
    default:
      return "/dashboard"
  }
}