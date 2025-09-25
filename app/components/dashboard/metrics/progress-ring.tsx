"use client";

import React from 'react';
import { cn } from '@/lib/utils';

interface ProgressRingProps {
  percentage: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  strokeWidth?: number;
  color?: 'green' | 'blue' | 'purple' | 'orange' | 'red';
  showPercentage?: boolean;
  label?: string;
  animated?: boolean;
  className?: string;
  children?: React.ReactNode;
}

const sizeVariants = {
  sm: {
    dimension: 60,
    fontSize: 'text-xs',
    labelSize: 'text-xs'
  },
  md: {
    dimension: 80,
    fontSize: 'text-sm',
    labelSize: 'text-sm'
  },
  lg: {
    dimension: 120,
    fontSize: 'text-lg',
    labelSize: 'text-base'
  },
  xl: {
    dimension: 160,
    fontSize: 'text-xl',
    labelSize: 'text-lg'
  }
};

const colorVariants = {
  green: {
    stroke: '#22c55e',
    text: 'text-cultivar-600',
    background: '#f0fdf4'
  },
  blue: {
    stroke: '#3b82f6',
    text: 'text-blue-600',
    background: '#eff6ff'
  },
  purple: {
    stroke: '#8b5cf6',
    text: 'text-purple-600',
    background: '#f5f3ff'
  },
  orange: {
    stroke: '#f97316',
    text: 'text-orange-600',
    background: '#fff7ed'
  },
  red: {
    stroke: '#ef4444',
    text: 'text-red-600',
    background: '#fef2f2'
  }
};

export const ProgressRing: React.FC<ProgressRingProps> = ({
  percentage,
  size = 'md',
  strokeWidth = 8,
  color = 'green',
  showPercentage = true,
  label,
  animated = true,
  className,
  children
}) => {
  const { dimension, fontSize, labelSize } = sizeVariants[size];
  const { stroke, text, background } = colorVariants[color];

  const radius = (dimension - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const center = dimension / 2;

  return (
    <div className={cn('flex flex-col items-center space-y-2', className)}>
      <div className="relative">
        <svg
          width={dimension}
          height={dimension}
          className="transform -rotate-90"
        >
          {/* Background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={background}
            strokeWidth={strokeWidth}
            className="opacity-30"
          />

          {/* Progress circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={cn(
              'transition-all duration-1000 ease-out',
              animated && 'animate-pulse'
            )}
            style={{
              transitionProperty: 'stroke-dashoffset',
              transitionDuration: animated ? '1.5s' : '0s',
            }}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center text-center">
            {children ? (
              children
            ) : showPercentage ? (
              <span className={cn('font-bold', fontSize, text)}>
                {Math.round(percentage)}%
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {label && (
        <span className={cn('text-center font-medium', labelSize, text)}>
          {label}
        </span>
      )}
    </div>
  );
};

interface MultiProgressRingProps {
  items: Array<{
    percentage: number;
    color: 'green' | 'blue' | 'purple' | 'orange' | 'red';
    label?: string;
  }>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  strokeWidth?: number;
  showLegend?: boolean;
  className?: string;
}

export const MultiProgressRing: React.FC<MultiProgressRingProps> = ({
  items,
  size = 'md',
  strokeWidth = 6,
  showLegend = false,
  className
}) => {
  const { dimension } = sizeVariants[size];
  const center = dimension / 2;

  return (
    <div className={cn('flex flex-col items-center space-y-4', className)}>
      <div className="relative">
        <svg width={dimension} height={dimension} className="transform -rotate-90">
          {items.map((item, index) => {
            const radius = (dimension - strokeWidth * 2) / 2 - (index * strokeWidth * 1.5);
            const circumference = radius * 2 * Math.PI;
            const offset = circumference - (item.percentage / 100) * circumference;

            return (
              <g key={index}>
                {/* Background circle */}
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth={strokeWidth}
                />

                {/* Progress circle */}
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={colorVariants[item.color].stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                  style={{
                    transitionDelay: `${index * 200}ms`
                  }}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {showLegend && (
        <div className="flex flex-wrap gap-3 justify-center">
          {items.map((item, index) => (
            <div key={index} className="flex items-center space-x-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colorVariants[item.color].stroke }}
              />
              <span className="text-gray-600">
                {item.label || `Item ${index + 1}`}: {Math.round(item.percentage)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProgressRing;