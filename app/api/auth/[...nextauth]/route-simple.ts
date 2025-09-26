import NextAuth, { AuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "demo-client-id",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "demo-client-secret",
      authorization: {
        params: {
          scope: "openid profile email",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      // Simplificado para desarrollo - siempre permitir
      return true
    },
    async jwt({ token, user, account, profile }) {
      // Simplificado - solo datos básicos
      if (user) {
        token.role = user.role || "STUDENT"
        token.googleId = account?.providerAccountId || null
      }
      return token
    },
    async session({ session, token }) {
      // Simplificado - pasar datos básicos
      if (token && session.user) {
        session.user.id = token.sub!
        session.user.role = (token.role as string) || "STUDENT"
        session.user.googleId = token.googleId as string
      }
      return session
    },
  },
  events: {
    async signIn({ user, account, profile, isNewUser }) {
      // Simplificado - sin logging complejo
      console.log(`User signed in: ${user.email}`)
    },
  },
  debug: process.env.NODE_ENV === "development",
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }