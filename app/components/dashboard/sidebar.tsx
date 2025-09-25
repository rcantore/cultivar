'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  TrendingUp,
  Settings,
  HelpCircle,
  Sprout,
  Target,
  Calendar,
} from 'lucide-react';
import { CultivarLogo } from '@/app/components/cultivar/logo';
import { Button } from '@/app/components/ui/button';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Emprendedores', href: '/entrepreneurs', icon: Users },
  { name: 'Programas', href: '/programs', icon: BookOpen },
  { name: 'Métricas', href: '/metrics', icon: TrendingUp },
  { name: 'Eventos', href: '/events', icon: Calendar },
  { name: 'Objetivos', href: '/goals', icon: Target },
  { name: 'Cultivos', href: '/crops', icon: Sprout },
];

const secondaryNavigation = [
  { name: 'Configuración', href: '/settings', icon: Settings },
  { name: 'Ayuda', href: '/help', icon: HelpCircle },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-64 flex-col bg-white dark:bg-gray-900 border-r cultivar-border">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center border-b cultivar-border px-6">
        <CultivarLogo size="md" />
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col px-4 py-6">
        <div className="space-y-1">
          {navigation.map(item => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive ? 'cultivar' : 'ghost'}
                  className={cn(
                    'w-full justify-start gap-3 h-11',
                    isActive
                      ? 'bg-cultivar-500 text-white hover:bg-cultivar-600'
                      : 'text-gray-700 dark:text-gray-300 hover:text-cultivar-600 hover:bg-cultivar-50 dark:hover:bg-cultivar-950'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Button>
              </Link>
            );
          })}
        </div>

        {/* Secondary Navigation */}
        <div className="mt-auto space-y-1 pt-6 border-t cultivar-border">
          {secondaryNavigation.map(item => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive ? 'cultivar' : 'ghost'}
                  className={cn(
                    'w-full justify-start gap-3 h-11',
                    isActive
                      ? 'bg-cultivar-500 text-white hover:bg-cultivar-600'
                      : 'text-gray-700 dark:text-gray-300 hover:text-cultivar-600 hover:bg-cultivar-50 dark:hover:bg-cultivar-950'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}