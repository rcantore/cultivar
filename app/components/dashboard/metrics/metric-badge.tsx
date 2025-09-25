"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon, CheckCircle, Clock, AlertTriangle, XCircle, Calendar, Target } from 'lucide-react';

type BadgeStatus = 'completed' | 'pending' | 'late' | 'cancelled' | 'scheduled' | 'in-progress';
type BadgeSize = 'sm' | 'md' | 'lg';
type BadgeVariant = 'default' | 'outline' | 'subtle' | 'solid';

interface MetricBadgeProps {
  status: BadgeStatus;
  label?: string;
  count?: number;
  size?: BadgeSize;
  variant?: BadgeVariant;
  showIcon?: boolean;
  customIcon?: LucideIcon;
  pulse?: boolean;
  className?: string;
  onClick?: () => void;
}

const statusConfig = {
  completed: {
    label: 'Completado',
    icon: CheckCircle,
    colors: {
      default: 'bg-cultivar-100 text-cultivar-800 border-cultivar-200',
      outline: 'border-cultivar-300 text-cultivar-700 bg-white',
      subtle: 'bg-cultivar-50 text-cultivar-700 border-cultivar-100',
      solid: 'bg-cultivar-500 text-white border-cultivar-500'
    }
  },
  pending: {
    label: 'Pendiente',
    icon: Clock,
    colors: {
      default: 'bg-orange-100 text-orange-800 border-orange-200',
      outline: 'border-orange-300 text-orange-700 bg-white',
      subtle: 'bg-orange-50 text-orange-700 border-orange-100',
      solid: 'bg-orange-500 text-white border-orange-500'
    }
  },
  late: {
    label: 'Atrasado',
    icon: AlertTriangle,
    colors: {
      default: 'bg-red-100 text-red-800 border-red-200',
      outline: 'border-red-300 text-red-700 bg-white',
      subtle: 'bg-red-50 text-red-700 border-red-100',
      solid: 'bg-red-500 text-white border-red-500'
    }
  },
  cancelled: {
    label: 'Cancelado',
    icon: XCircle,
    colors: {
      default: 'bg-gray-100 text-gray-800 border-gray-200',
      outline: 'border-gray-300 text-gray-700 bg-white',
      subtle: 'bg-gray-50 text-gray-700 border-gray-100',
      solid: 'bg-gray-500 text-white border-gray-500'
    }
  },
  scheduled: {
    label: 'Programado',
    icon: Calendar,
    colors: {
      default: 'bg-blue-100 text-blue-800 border-blue-200',
      outline: 'border-blue-300 text-blue-700 bg-white',
      subtle: 'bg-blue-50 text-blue-700 border-blue-100',
      solid: 'bg-blue-500 text-white border-blue-500'
    }
  },
  'in-progress': {
    label: 'En Progreso',
    icon: Target,
    colors: {
      default: 'bg-purple-100 text-purple-800 border-purple-200',
      outline: 'border-purple-300 text-purple-700 bg-white',
      subtle: 'bg-purple-50 text-purple-700 border-purple-100',
      solid: 'bg-purple-500 text-white border-purple-500'
    }
  }
};

const sizeVariants = {
  sm: {
    container: 'px-2 py-1 text-xs',
    icon: 'w-3 h-3',
    gap: 'gap-1'
  },
  md: {
    container: 'px-3 py-1.5 text-sm',
    icon: 'w-4 h-4',
    gap: 'gap-1.5'
  },
  lg: {
    container: 'px-4 py-2 text-base',
    icon: 'w-5 h-5',
    gap: 'gap-2'
  }
};

export const MetricBadge: React.FC<MetricBadgeProps> = ({
  status,
  label,
  count,
  size = 'md',
  variant = 'default',
  showIcon = true,
  customIcon,
  pulse = false,
  className,
  onClick
}) => {
  const config = statusConfig[status];
  const sizeStyles = sizeVariants[size];
  const colors = config.colors[variant];

  const Icon = customIcon || config.icon;
  const displayLabel = label || config.label;

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center border rounded-full font-medium transition-all duration-200',
        sizeStyles.container,
        sizeStyles.gap,
        colors,
        pulse && 'animate-pulse',
        onClick && 'cursor-pointer hover:shadow-md hover:scale-105',
        className
      )}
      onClick={handleClick}
    >
      {showIcon && (
        <Icon className={cn(sizeStyles.icon)} />
      )}

      {displayLabel}

      {count !== undefined && (
        <span className={cn(
          'ml-1 px-1.5 py-0.5 rounded-full text-xs font-semibold',
          variant === 'solid' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
        )}>
          {count}
        </span>
      )}
    </span>
  );
};

interface BadgeGroupProps {
  badges: Array<{
    status: BadgeStatus;
    label?: string;
    count?: number;
    customIcon?: LucideIcon;
  }>;
  size?: BadgeSize;
  variant?: BadgeVariant;
  showIcons?: boolean;
  spacing?: 'tight' | 'normal' | 'loose';
  direction?: 'horizontal' | 'vertical';
  className?: string;
}

export const BadgeGroup: React.FC<BadgeGroupProps> = ({
  badges,
  size = 'md',
  variant = 'default',
  showIcons = true,
  spacing = 'normal',
  direction = 'horizontal',
  className
}) => {
  const spacingVariants = {
    tight: 'gap-1',
    normal: 'gap-2',
    loose: 'gap-3'
  };

  const directionClass = direction === 'horizontal' ? 'flex-row flex-wrap' : 'flex-col';

  return (
    <div className={cn(
      'flex items-center',
      directionClass,
      spacingVariants[spacing],
      className
    )}>
      {badges.map((badge, index) => (
        <MetricBadge
          key={`${badge.status}-${index}`}
          status={badge.status}
          label={badge.label}
          count={badge.count}
          size={size}
          variant={variant}
          showIcon={showIcons}
          customIcon={badge.customIcon}
        />
      ))}
    </div>
  );
};

interface StatusSummaryProps {
  items: Record<BadgeStatus, number>;
  total?: number;
  size?: BadgeSize;
  variant?: BadgeVariant;
  showPercentages?: boolean;
  className?: string;
}

export const StatusSummary: React.FC<StatusSummaryProps> = ({
  items,
  total,
  size = 'md',
  variant = 'default',
  showPercentages = false,
  className
}) => {
  const actualTotal = total || Object.values(items).reduce((sum, count) => sum + count, 0);

  return (
    <div className={cn('space-y-2', className)}>
      {actualTotal > 0 && (
        <div className="text-sm text-gray-600 font-medium">
          Total: {actualTotal.toLocaleString()} elementos
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(Object.entries(items) as [BadgeStatus, number][])
          .filter(([_, count]) => count > 0)
          .map(([status, count]) => {
            const percentage = actualTotal > 0 ? ((count / actualTotal) * 100).toFixed(1) : '0';

            return (
              <MetricBadge
                key={status}
                status={status}
                count={count}
                size={size}
                variant={variant}
                label={showPercentages ? `${statusConfig[status].label} (${percentage}%)` : undefined}
              />
            );
          })}
      </div>
    </div>
  );
};

export default MetricBadge;