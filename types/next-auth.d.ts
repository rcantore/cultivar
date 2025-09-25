import { DefaultSession, DefaultUser } from "next-auth"
import { JWT, DefaultJWT } from "next-auth/jwt"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: "STUDENT" | "TEACHER" | "COORDINATOR"
      googleId: string
    } & DefaultSession["user"]
  }

  interface User extends DefaultUser {
    role: "STUDENT" | "TEACHER" | "COORDINATOR"
    googleId: string
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    userId: string
    role: "STUDENT" | "TEACHER" | "COORDINATOR"
    googleId: string
  }
}