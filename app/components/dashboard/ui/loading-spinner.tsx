"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2, Sprout, BookOpen } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'cultivar' | 'dots' | 'pulse';
  color?: 'default' | 'green' | 'blue' | 'white';
  message?: string;
  fullScreen?: boolean;
  overlay?: boolean;
  className?: string;
}

const sizeVariants = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12'
};

const colorVariants = {
  default: 'text-gray-600',
  green: 'text-cultivar-500',
  blue: 'text-blue-500',
  white: 'text-white'
};

const messageSize = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-lg'
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  variant = 'default',
  color = 'default',
  message,
  fullScreen = false,
  overlay = false,
  className
}) => {
  const renderSpinner = () => {
    switch (variant) {
      case 'cultivar':
        return (
          <div className="relative">
            <Sprout className={cn(
              'animate-spin',
              sizeVariants[size],
              colorVariants[color]
            )} />
            <div className={cn(
              'absolute inset-0 animate-ping',
              sizeVariants[size]
            )}>
              <Sprout className={cn(
                'opacity-20',
                sizeVariants[size],
                colorVariants[color]
              )} />
            </div>
          </div>
        );

      case 'dots':
        return (
          <div className="flex items-center space-x-1">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className={cn(
                  'rounded-full animate-pulse',
                  size === 'sm' && 'w-1 h-1',
                  size === 'md' && 'w-2 h-2',
                  size === 'lg' && 'w-3 h-3',
                  size === 'xl' && 'w-4 h-4',
                  color === 'green' && 'bg-cultivar-500',
                  color === 'blue' && 'bg-blue-500',
                  color === 'white' && 'bg-white',
                  color === 'default' && 'bg-gray-600'
                )}
                style={{
                  animationDelay: `${index * 0.2}s`,
                  animationDuration: '1s'
                }}
              />
            ))}
          </div>
        );

      case 'pulse':
        return (
          <div className={cn(
            'rounded-full animate-pulse',
            size === 'sm' && 'w-4 h-4',
            size === 'md' && 'w-6 h-6',
            size === 'lg' && 'w-8 h-8',
            size === 'xl' && 'w-12 h-12',
            color === 'green' && 'bg-cultivar-500',
            color === 'blue' && 'bg-blue-500',
            color === 'white' && 'bg-white',
            color === 'default' && 'bg-gray-600'
          )} />
        );

      default:
        return (
          <Loader2 className={cn(
            'animate-spin',
            sizeVariants[size],
            colorVariants[color]
          )} />
        );
    }
  };

  const content = (
    <div className={cn(
      'flex flex-col items-center justify-center gap-3',
      className
    )}>
      {renderSpinner()}

      {message && (
        <p className={cn(
          'font-medium text-center',
          messageSize[size],
          colorVariants[color]
        )}>
          {message}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className={cn(
        'fixed inset-0 z-50 flex items-center justify-center',
        overlay && 'bg-black/20 backdrop-blur-sm',
        !overlay && color === 'white' && 'bg-gray-900',
        !overlay && color !== 'white' && 'bg-white'
      )}>
        {content}
      </div>
    );
  }

  return content;
};

// Specialized loading components for common use cases
export const PageLoader: React.FC<{ message?: string }> = ({
  message = "Cargando..."
}) => (
  <LoadingSpinner
    size="lg"
    variant="cultivar"
    color="green"
    message={message}
    fullScreen
    overlay
  />
);

export const ContentLoader: React.FC<{ message?: string; className?: string }> = ({
  message = "Cargando contenido...",
  className
}) => (
  <div className={cn('flex items-center justify-center py-12', className)}>
    <LoadingSpinner
      size="md"
      variant="default"
      color="green"
      message={message}
    />
  </div>
);

export const ButtonLoader: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => (
  <LoadingSpinner
    size={size}
    variant="default"
    color="white"
  />
);

export const CardLoader: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn(
    'animate-pulse bg-gray-100 rounded-lg',
    className
  )}>
    <div className="p-4 space-y-3">
      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
    </div>
  </div>
);

export const TableLoader: React.FC<{
  rows?: number;
  columns?: number;
  className?: string;
}> = ({
  rows = 5,
  columns = 4,
  className
}) => (
  <div className={cn('animate-pulse', className)}>
    <div className="space-y-3">
      {/* Header */}
      <div className="flex space-x-4 p-4 border-b">
        {Array.from({ length: columns }).map((_, index) => (
          <div
            key={index}
            className="h-4 bg-gray-200 rounded flex-1"
          />
        ))}
      </div>

      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex space-x-4 p-4 border-b">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <div
              key={colIndex}
              className={cn(
                'h-3 bg-gray-200 rounded flex-1',
                colIndex === 0 && 'w-1/4',
                colIndex === columns - 1 && 'w-1/6'
              )}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export default LoadingSpinner;