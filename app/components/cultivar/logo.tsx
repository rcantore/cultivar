'use client';

import React from 'react';
import { Sprout } from 'lucide-react';

interface CultivarLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function CultivarLogo({ size = 'md', showText = true, className = '' }: CultivarLogoProps) {
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  const textSizeClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className="cultivar-gradient rounded-lg p-2">
        <Sprout className={`${sizeClasses[size]} text-white`} />
      </div>
      {showText && (
        <span className={`font-bold cultivar-text-gradient ${textSizeClasses[size]}`}>
          Cultivar
        </span>
      )}
    </div>
  );
}