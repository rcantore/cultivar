"use client";

import React from 'react';
import { Card, CardContent } from '../../ui/card';
import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    type: 'increase' | 'decrease' | 'neutral';
    period?: string;
  };
  icon?: LucideIcon;
  description?: string;
  color?: 'green' | 'blue' | 'purple' | 'orange' | 'red' | 'gray';
  variant?: 'default' | 'gradient' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  className?: string;
}

const colorVariants = {
  green: {
    default: 'bg-cultivar-50 border-cultivar-200 text-cultivar-900',
    gradient: 'bg-gradient-to-br from-cultivar-400 to-cultivar-600 text-white',
    outline: 'border-cultivar-300 text-cultivar-900',
    icon: 'text-cultivar-600',
    iconBg: 'bg-cultivar-100'
  },
  blue: {
    default: 'bg-blue-50 border-blue-200 text-blue-900',
    gradient: 'bg-gradient-to-br from-blue-400 to-blue-600 text-white',
    outline: 'border-blue-300 text-blue-900',
    icon: 'text-blue-600',
    iconBg: 'bg-blue-100'
  },
  purple: {
    default: 'bg-purple-50 border-purple-200 text-purple-900',
    gradient: 'bg-gradient-to-br from-purple-400 to-purple-600 text-white',
    outline: 'border-purple-300 text-purple-900',
    icon: 'text-purple-600',
    iconBg: 'bg-purple-100'
  },
  orange: {
    default: 'bg-orange-50 border-orange-200 text-orange-900',
    gradient: 'bg-gradient-to-br from-orange-400 to-orange-600 text-white',
    outline: 'border-orange-300 text-orange-900',
    icon: 'text-orange-600',
    iconBg: 'bg-orange-100'
  },
  red: {
    default: 'bg-red-50 border-red-200 text-red-900',
    gradient: 'bg-gradient-to-br from-red-400 to-red-600 text-white',
    outline: 'border-red-300 text-red-900',
    icon: 'text-red-600',
    iconBg: 'bg-red-100'
  },
  gray: {
    default: 'bg-gray-50 border-gray-200 text-gray-900',
    gradient: 'bg-gradient-to-br from-gray-400 to-gray-600 text-white',
    outline: 'border-gray-300 text-gray-900',
    icon: 'text-gray-600',
    iconBg: 'bg-gray-100'
  }
};

const sizeVariants = {
  sm: {
    container: 'p-4',
    value: 'text-xl',
    title: 'text-xs',
    icon: 'w-8 h-8 p-1.5',
    description: 'text-xs'
  },
  md: {
    container: 'p-6',
    value: 'text-2xl',
    title: 'text-sm',
    icon: 'w-10 h-10 p-2',
    description: 'text-sm'
  },
  lg: {
    container: 'p-8',
    value: 'text-3xl',
    title: 'text-base',
    icon: 'w-12 h-12 p-2.5',
    description: 'text-base'
  }
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  icon: Icon,
  description,
  color = 'green',
  variant = 'default',
  size = 'md',
  loading = false,
  className
}) => {
  const colors = colorVariants[color];
  const sizes = sizeVariants[size];

  const getChangeIcon = () => {
    if (!change) return null;

    switch (change.type) {
      case 'increase':
        return <TrendingUp className="w-3 h-3" />;
      case 'decrease':
        return <TrendingDown className="w-3 h-3" />;
      case 'neutral':
        return <Minus className="w-3 h-3" />;
      default:
        return null;
    }
  };

  const getChangeColor = () => {
    if (!change) return '';

    switch (change.type) {
      case 'increase':
        return 'text-cultivar-600 bg-cultivar-50';
      case 'decrease':
        return 'text-red-600 bg-red-50';
      case 'neutral':
        return 'text-gray-600 bg-gray-50';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <Card className={cn('animate-pulse', className)}>
        <CardContent className={sizes.container}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
            </div>
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-3 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      'transition-all duration-300 hover:shadow-lg hover:-translate-y-1',
      'border',
      colors[variant],
      className
    )}>
      <CardContent className={sizes.container}>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className={cn(
              'font-medium',
              sizes.title,
              variant === 'gradient' ? 'text-white/90' : 'text-gray-600'
            )}>
              {title}
            </p>
            <p className={cn(
              'font-bold',
              sizes.value,
              variant === 'gradient' ? 'text-white' : colors.icon
            )}>
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
          </div>

          {Icon && (
            <div className={cn(
              'rounded-lg flex items-center justify-center',
              sizes.icon,
              variant === 'gradient' ? 'bg-white/20 text-white' : `${colors.iconBg} ${colors.icon}`
            )}>
              <Icon className="w-full h-full" />
            </div>
          )}
        </div>

        {change && (
          <div className={cn(
            'flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium mt-3 w-fit',
            variant === 'gradient' ? 'bg-white/20 text-white' : getChangeColor()
          )}>
            {getChangeIcon()}
            <span>
              {change.value > 0 ? '+' : ''}{change.value}%
            </span>
            {change.period && (
              <span className="opacity-75">vs {change.period}</span>
            )}
          </div>
        )}

        {description && (
          <p className={cn(
            'mt-2',
            sizes.description,
            variant === 'gradient' ? 'text-white/80' : 'text-gray-500'
          )}>
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default StatCard;