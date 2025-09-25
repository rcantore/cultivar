import NextAuth, { AuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: "openid profile email https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.rosters.readonly https://www.googleapis.com/auth/classroom.coursework.students https://www.googleapis.com/auth/classroom.coursework.me https://www.googleapis.com/auth/classroom.announcements.readonly",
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
      if (account?.provider === "google") {
        try {
          // Store Google ID for future reference
          await prisma.user.upsert({
            where: { email: user.email! },
            update: {
              googleId: account.providerAccountId,
              name: user.name,
              image: user.image,
            },
            create: {
              email: user.email!,
              name: user.name,
              image: user.image,
              googleId: account.providerAccountId,
              role: "STUDENT", // Default role, can be changed by admin
            },
          })
          return true
        } catch (error) {
          console.error("Error during sign in:", error)
          return false
        }
      }
      return true
    },
    async jwt({ token, user, account }) {
      if (account && user) {
        // Fetch user from database to get role and additional info
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
        })

        if (dbUser) {
          token.role = dbUser.role
          token.googleId = dbUser.googleId
          token.userId = dbUser.id
        }
      }
      return token
    },
    async session({ session, token }) {
      if (session?.user && token) {
        session.user.id = token.userId as string
        session.user.role = token.role as string
        session.user.googleId = token.googleId as string
      }
      return session
    },
  },
  events: {
    async signIn({ user, account, profile }) {
      // Log sign in activity
      if (user.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
        })

        if (dbUser) {
          await prisma.activityLog.create({
            data: {
              userId: dbUser.id,
              action: "LOGIN",
              description: `User signed in with ${account?.provider || "unknown"} provider`,
              metadata: {
                provider: account?.provider,
                ip: "unknown", // You can add IP tracking if needed
              },
            },
          })
        }
      }
    },
    async signOut({ session, token }) {
      // Log sign out activity
      if (token?.userId) {
        await prisma.activityLog.create({
          data: {
            userId: token.userId as string,
            action: "LOGOUT",
            description: "User signed out",
          },
        })
      }
    },
  },
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }