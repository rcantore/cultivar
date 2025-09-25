import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { SessionProvider } from './components/providers/session-provider';
import { getServerSession } from 'next-auth';
import { authOptions } from './api/auth/[...nextauth]/route';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Cultivar - Dashboard de Semillero Digital',
  description: 'Plataforma de gestión para el semillero de emprendimiento digital Cultivar',
  keywords: ['emprendimiento', 'startups', 'incubadora', 'semillero digital'],
  authors: [{ name: 'Team Cultivar' }],
  viewport: 'width=device-width, initial-scale=1',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <SessionProvider session={session}>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}