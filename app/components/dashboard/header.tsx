'use client';

import React from 'react';
import { Bell, Search, Menu, Sun, Moon } from 'lucide-react';
import { Button } from '@/app/components/ui/button';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const [isDark, setIsDark] = React.useState(false);

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle('dark');
  };

  return (
    <header className="flex h-16 items-center justify-between border-b cultivar-border bg-white/80 backdrop-blur-sm dark:bg-gray-900/80 px-6">
      {/* Left side */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar emprendedores, programas..."
            className="h-10 w-80 rounded-lg border cultivar-border bg-gray-50 pl-10 pr-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cultivar-500 dark:bg-gray-800 dark:text-white dark:focus:bg-gray-700"
          />
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="hover:bg-cultivar-50 dark:hover:bg-cultivar-950"
        >
          {isDark ? (
            <Sun className="h-5 w-5 text-cultivar-600" />
          ) : (
            <Moon className="h-5 w-5 text-cultivar-600" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="relative hover:bg-cultivar-50 dark:hover:bg-cultivar-950"
        >
          <Bell className="h-5 w-5 text-cultivar-600" />
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500"></span>
        </Button>

        {/* User Profile */}
        <div className="ml-4 flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900 dark:text-white">Admin User</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Coordinador</p>
          </div>
          <div className="h-8 w-8 rounded-full bg-cultivar-500 flex items-center justify-center">
            <span className="text-sm font-medium text-white">AU</span>
          </div>
        </div>
      </div>
    </header>
  );
}