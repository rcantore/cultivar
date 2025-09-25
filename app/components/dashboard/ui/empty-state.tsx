"use client";

import React from 'react';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import {
  FileText,
  Users,
  BookOpen,
  Calendar,
  Search,
  Plus,
  Upload,
  RefreshCw,
  AlertCircle,
  Inbox,
  FolderOpen,
  UserX,
  ClipboardList,
  BarChart3,
  Bell
} from 'lucide-react';

interface EmptyStateProps {
  type?: 'default' | 'search' | 'error' | 'loading' | 'success';
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'ghost';
    icon?: React.ComponentType<{ className?: string }>;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'ghost';
    icon?: React.ComponentType<{ className?: string }>;
  };
  illustration?: 'students' | 'assignments' | 'courses' | 'notifications' | 'analytics' | 'search';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const illustrations = {
  students: {
    icon: Users,
    color: 'text-blue-400',
    bgColor: 'bg-blue-50'
  },
  assignments: {
    icon: FileText,
    color: 'text-cultivar-400',
    bgColor: 'bg-cultivar-50'
  },
  courses: {
    icon: BookOpen,
    color: 'text-purple-400',
    bgColor: 'bg-purple-50'
  },
  notifications: {
    icon: Bell,
    color: 'text-orange-400',
    bgColor: 'bg-orange-50'
  },
  analytics: {
    icon: BarChart3,
    color: 'text-indigo-400',
    bgColor: 'bg-indigo-50'
  },
  search: {
    icon: Search,
    color: 'text-gray-400',
    bgColor: 'bg-gray-50'
  }
};

const typeStyles = {
  default: {
    titleColor: 'text-gray-900',
    descColor: 'text-gray-600'
  },
  search: {
    titleColor: 'text-gray-700',
    descColor: 'text-gray-500'
  },
  error: {
    titleColor: 'text-red-900',
    descColor: 'text-red-600'
  },
  loading: {
    titleColor: 'text-blue-900',
    descColor: 'text-blue-600'
  },
  success: {
    titleColor: 'text-cultivar-900',
    descColor: 'text-cultivar-600'
  }
};

const sizeVariants = {
  sm: {
    container: 'py-8',
    iconSize: 'w-12 h-12',
    iconContainer: 'w-16 h-16',
    title: 'text-lg',
    description: 'text-sm',
    spacing: 'space-y-3'
  },
  md: {
    container: 'py-12',
    iconSize: 'w-16 h-16',
    iconContainer: 'w-20 h-20',
    title: 'text-xl',
    description: 'text-base',
    spacing: 'space-y-4'
  },
  lg: {
    container: 'py-16',
    iconSize: 'w-20 h-20',
    iconContainer: 'w-24 h-24',
    title: 'text-2xl',
    description: 'text-lg',
    spacing: 'space-y-6'
  }
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  type = 'default',
  icon,
  title,
  description,
  action,
  secondaryAction,
  illustration,
  size = 'md',
  className
}) => {
  const sizeConfig = sizeVariants[size];
  const typeConfig = typeStyles[type];

  const getIcon = () => {
    if (icon) return icon;
    if (illustration) return illustrations[illustration].icon;

    // Default icons based on type
    switch (type) {
      case 'search': return Search;
      case 'error': return AlertCircle;
      case 'loading': return RefreshCw;
      case 'success': return Plus;
      default: return FolderOpen;
    }
  };

  const getIconStyles = () => {
    if (illustration) {
      const config = illustrations[illustration];
      return {
        color: config.color,
        bgColor: config.bgColor
      };
    }

    switch (type) {
      case 'search':
        return { color: 'text-gray-400', bgColor: 'bg-gray-50' };
      case 'error':
        return { color: 'text-red-400', bgColor: 'bg-red-50' };
      case 'loading':
        return { color: 'text-blue-400', bgColor: 'bg-blue-50' };
      case 'success':
        return { color: 'text-cultivar-400', bgColor: 'bg-cultivar-50' };
      default:
        return { color: 'text-gray-400', bgColor: 'bg-gray-50' };
    }
  };

  const IconComponent = getIcon();
  const iconStyles = getIconStyles();

  return (
    <div className={cn(
      'flex flex-col items-center justify-center text-center',
      sizeConfig.container,
      className
    )}>
      <div className={cn(sizeConfig.spacing)}>
        {/* Icon */}
        <div className="flex justify-center">
          <div className={cn(
            'rounded-full flex items-center justify-center',
            sizeConfig.iconContainer,
            iconStyles.bgColor
          )}>
            <IconComponent className={cn(
              sizeConfig.iconSize,
              iconStyles.color,
              type === 'loading' && 'animate-spin'
            )} />
          </div>
        </div>

        {/* Content */}
        <div className="space-y-2 max-w-md mx-auto">
          <h3 className={cn(
            'font-semibold',
            sizeConfig.title,
            typeConfig.titleColor
          )}>
            {title}
          </h3>

          {description && (
            <p className={cn(
              sizeConfig.description,
              typeConfig.descColor
            )}>
              {description}
            </p>
          )}
        </div>

        {/* Actions */}
        {(action || secondaryAction) && (
          <div className={cn(
            'flex flex-col sm:flex-row items-center justify-center gap-3',
            size === 'sm' ? 'mt-4' : 'mt-6'
          )}>
            {action && (
              <Button
                onClick={action.onClick}
                variant={action.variant || 'default'}
                className={cn(
                  action.variant === 'default' && 'bg-cultivar-500 hover:bg-cultivar-600',
                  size === 'sm' ? 'px-4 py-2' : 'px-6 py-3'
                )}
              >
                {action.icon && <action.icon className="w-4 h-4 mr-2" />}
                {action.label}
              </Button>
            )}

            {secondaryAction && (
              <Button
                onClick={secondaryAction.onClick}
                variant={secondaryAction.variant || 'outline'}
                className={cn(
                  size === 'sm' ? 'px-4 py-2' : 'px-6 py-3'
                )}
              >
                {secondaryAction.icon && <secondaryAction.icon className="w-4 h-4 mr-2" />}
                {secondaryAction.label}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Specialized empty state components for common scenarios
export const NoStudentsEmpty: React.FC<{
  onAddStudent?: () => void;
  onImportStudents?: () => void;
}> = ({ onAddStudent, onImportStudents }) => (
  <EmptyState
    illustration="students"
    title="No hay estudiantes"
    description="Comienza agregando estudiantes a tu clase para ver su progreso y gestionar las tareas."
    action={onAddStudent ? {
      label: "Agregar Estudiante",
      onClick: onAddStudent,
      icon: Plus
    } : undefined}
    secondaryAction={onImportStudents ? {
      label: "Importar Lista",
      onClick: onImportStudents,
      variant: "outline",
      icon: Upload
    } : undefined}
  />
);

export const NoAssignmentsEmpty: React.FC<{
  onCreateAssignment?: () => void;
}> = ({ onCreateAssignment }) => (
  <EmptyState
    illustration="assignments"
    title="No hay tareas asignadas"
    description="Crea tu primera tarea para comenzar a evaluar el progreso de tus estudiantes."
    action={onCreateAssignment ? {
      label: "Crear Tarea",
      onClick: onCreateAssignment,
      icon: Plus
    } : undefined}
  />
);

export const NoCoursesEmpty: React.FC<{
  onCreateCourse?: () => void;
}> = ({ onCreateCourse }) => (
  <EmptyState
    illustration="courses"
    title="No hay materias disponibles"
    description="Agrega materias a tu programa para organizar el contenido y las tareas."
    action={onCreateCourse ? {
      label: "Agregar Materia",
      onClick: onCreateCourse,
      icon: Plus
    } : undefined}
  />
);

export const NoNotificationsEmpty: React.FC<{}> = () => (
  <EmptyState
    illustration="notifications"
    title="No tienes notificaciones"
    description="Te notificaremos aquí cuando tengas nuevas tareas, calificaciones o anuncios importantes."
    size="sm"
  />
);

export const SearchEmpty: React.FC<{
  query?: string;
  onClearSearch?: () => void;
}> = ({ query, onClearSearch }) => (
  <EmptyState
    type="search"
    illustration="search"
    title={query ? `No se encontraron resultados para "${query}"` : "No se encontraron resultados"}
    description="Intenta con otros términos de búsqueda o revisa los filtros aplicados."
    action={onClearSearch ? {
      label: "Limpiar Búsqueda",
      onClick: onClearSearch,
      variant: "outline",
      icon: X
    } : undefined}
  />
);

export const ErrorState: React.FC<{
  title?: string;
  description?: string;
  onRetry?: () => void;
}> = ({
  title = "Algo salió mal",
  description = "Ocurrió un error inesperado. Por favor, intenta nuevamente.",
  onRetry
}) => (
  <EmptyState
    type="error"
    title={title}
    description={description}
    action={onRetry ? {
      label: "Intentar Nuevamente",
      onClick: onRetry,
      icon: RefreshCw
    } : undefined}
  />
);

export const LoadingState: React.FC<{
  title?: string;
  description?: string;
}> = ({
  title = "Cargando...",
  description = "Estamos preparando tu información."
}) => (
  <EmptyState
    type="loading"
    title={title}
    description={description}
    size="sm"
  />
);

export default EmptyState;