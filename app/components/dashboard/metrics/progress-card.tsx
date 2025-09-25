"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Progress } from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ProgressCardProps {
  title: string;
  value: number;
  maxValue?: number;
  percentage: number;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: number;
  description?: string;
  color?: 'green' | 'blue' | 'orange' | 'red';
  size?: 'sm' | 'md' | 'lg';
  showAnimation?: boolean;
  className?: string;
}

const colorVariants = {
  green: {
    progress: 'bg-cultivar-500',
    background: 'bg-cultivar-50',
    text: 'text-cultivar-700',
    trend: 'text-cultivar-600'
  },
  blue: {
    progress: 'bg-blue-500',
    background: 'bg-blue-50',
    text: 'text-blue-700',
    trend: 'text-blue-600'
  },
  orange: {
    progress: 'bg-orange-500',
    background: 'bg-orange-50',
    text: 'text-orange-700',
    trend: 'text-orange-600'
  },
  red: {
    progress: 'bg-red-500',
    background: 'bg-red-50',
    text: 'text-red-700',
    trend: 'text-red-600'
  }
};

const sizeVariants = {
  sm: {
    card: 'p-3',
    title: 'text-sm',
    value: 'text-lg',
    progress: 'h-2',
    description: 'text-xs'
  },
  md: {
    card: 'p-4',
    title: 'text-sm',
    value: 'text-2xl',
    progress: 'h-3',
    description: 'text-sm'
  },
  lg: {
    card: 'p-6',
    title: 'text-base',
    value: 'text-3xl',
    progress: 'h-4',
    description: 'text-base'
  }
};

export const ProgressCard: React.FC<ProgressCardProps> = ({
  title,
  value,
  maxValue,
  percentage,
  trend,
  trendValue,
  description,
  color = 'green',
  size = 'md',
  showAnimation = true,
  className
}) => {
  const colors = colorVariants[color];
  const sizes = sizeVariants[size];

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4" />;
      case 'down':
        return <TrendingDown className="w-4 h-4" />;
      case 'neutral':
        return <Minus className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-cultivar-600';
      case 'down':
        return 'text-red-600';
      case 'neutral':
        return 'text-gray-600';
      default:
        return colors.trend;
    }
  };

  return (
    <Card className={cn(
      'transition-all duration-300 hover:shadow-md',
      showAnimation && 'animate-fade-in',
      className
    )}>
      <CardHeader className={cn('flex flex-row items-center justify-between space-y-0 pb-2', sizes.card)}>
        <CardTitle className={cn('font-medium', colors.text, sizes.title)}>
          {title}
        </CardTitle>
        {trend && (
          <div className={cn('flex items-center space-x-1', getTrendColor())}>
            {getTrendIcon()}
            {trendValue && (
              <span className="text-xs font-medium">
                {trendValue > 0 ? '+' : ''}{trendValue}%
              </span>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className={cn(sizes.card)}>
        <div className="space-y-3">
          <div className="flex items-baseline space-x-2">
            <div className={cn('font-bold', colors.text, sizes.value)}>
              {value}
              {maxValue && (
                <span className="text-sm font-normal text-gray-500 ml-1">
                  / {maxValue}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600">Progreso</span>
              <span className={cn('text-xs font-medium', colors.text)}>
                {Math.round(percentage)}%
              </span>
            </div>

            <Progress
              value={percentage}
              className={cn(
                'w-full',
                sizes.progress,
                colors.background
              )}
              style={{
                background: colorVariants[color].background.replace('bg-', '')
              }}
            >
              <div
                className={cn(
                  'h-full transition-all duration-700 ease-out rounded-full',
                  colors.progress,
                  showAnimation && 'animate-pulse'
                )}
                style={{
                  width: `${Math.min(percentage, 100)}%`
                }}
              />
            </Progress>
          </div>

          {description && (
            <p className={cn('text-gray-600 mt-2', sizes.description)}>
              {description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProgressCard;