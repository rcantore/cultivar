"use client";

import React from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent } from '../../ui/card';
import { cn } from '@/lib/utils';
import { formatDistanceToNow, format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  FileText,
  Award,
  Megaphone,
  Clock,
  Settings,
  Check,
  X,
  ExternalLink,
  Circle,
  CheckCircle,
  MoreHorizontal,
  Bell,
  BellOff
} from 'lucide-react';

interface Notification {
  id: string;
  type: 'assignment' | 'grade' | 'announcement' | 'reminder' | 'system';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  priority?: 'low' | 'medium' | 'high';
  actionUrl?: string;
  metadata?: Record<string, any>;
}

interface NotificationCardProps {
  notification: Notification;
  onClick?: (notification: Notification) => void;
  onMarkAsRead?: (notificationId: string) => void;
  onMarkAsUnread?: (notificationId: string) => void;
  onDelete?: (notificationId: string) => void;
  showActions?: boolean;
  showTimestamp?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  className?: string;
}

const typeConfig = {
  assignment: {
    icon: FileText,
    label: 'Tarea',
    colors: 'text-blue-600 bg-blue-50 border-blue-200'
  },
  grade: {
    icon: Award,
    label: 'Calificación',
    colors: 'text-cultivar-600 bg-cultivar-50 border-cultivar-200'
  },
  announcement: {
    icon: Megaphone,
    label: 'Anuncio',
    colors: 'text-purple-600 bg-purple-50 border-purple-200'
  },
  reminder: {
    icon: Clock,
    label: 'Recordatorio',
    colors: 'text-orange-600 bg-orange-50 border-orange-200'
  },
  system: {
    icon: Settings,
    label: 'Sistema',
    colors: 'text-gray-600 bg-gray-50 border-gray-200'
  }
};

const priorityConfig = {
  low: {
    color: 'border-l-gray-300',
    badge: 'bg-gray-100 text-gray-600'
  },
  medium: {
    color: 'border-l-orange-300',
    badge: 'bg-orange-100 text-orange-700'
  },
  high: {
    color: 'border-l-red-300',
    badge: 'bg-red-100 text-red-700'
  }
};

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onClick,
  onMarkAsRead,
  onMarkAsUnread,
  onDelete,
  showActions = true,
  showTimestamp = true,
  variant = 'default',
  className
}) => {
  const config = typeConfig[notification.type];
  const Icon = config.icon;

  const timeAgo = formatDistanceToNow(new Date(notification.timestamp), {
    addSuffix: true,
    locale: es
  });

  const fullTimestamp = format(new Date(notification.timestamp), 'dd MMM yyyy, HH:mm', {
    locale: es
  });

  const handleClick = () => {
    if (onClick) {
      onClick(notification);
    }
  };

  const handleMarkAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
  };

  const handleMarkAsUnread = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMarkAsUnread) {
      onMarkAsUnread(notification.id);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(notification.id);
    }
  };

  const handleActionClick = () => {
    if (notification.actionUrl) {
      window.open(notification.actionUrl, '_blank');
    }
    handleClick();
  };

  if (variant === 'compact') {
    return (
      <div
        className={cn(
          'flex items-center gap-3 p-3 cursor-pointer transition-all duration-200',
          'hover:bg-gray-50 border-l-4 group',
          !notification.read && 'bg-blue-50/30',
          notification.priority ? priorityConfig[notification.priority].color : 'border-l-transparent',
          className
        )}
        onClick={handleClick}
      >
        <div className={cn('flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center', config.colors)}>
          <Icon className="w-3 h-3" />
        </div>

        <div className="flex-1 min-w-0">
          <p className={cn(
            'text-sm font-medium truncate',
            !notification.read ? 'text-gray-900' : 'text-gray-700'
          )}>
            {notification.title}
          </p>
          <p className="text-xs text-gray-600 truncate">{notification.message}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">{timeAgo}</span>
          {!notification.read && (
            <div className="w-2 h-2 bg-blue-500 rounded-full" />
          )}
        </div>
      </div>
    );
  }

  return (
    <Card
      className={cn(
        'transition-all duration-200 cursor-pointer group border-l-4',
        'hover:shadow-md hover:-translate-y-0.5',
        !notification.read && 'bg-blue-50/20 border-blue-100',
        notification.priority ? priorityConfig[notification.priority].color : 'border-l-transparent',
        className
      )}
      onClick={handleClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          {/* Icon and Content */}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={cn(
              'flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center border',
              config.colors
            )}>
              <Icon className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex items-center gap-2 mb-1">
                <h4 className={cn(
                  'font-semibold truncate',
                  !notification.read ? 'text-gray-900' : 'text-gray-700',
                  variant === 'detailed' ? 'text-base' : 'text-sm'
                )}>
                  {notification.title}
                </h4>

                <span className={cn(
                  'px-2 py-0.5 rounded-full text-xs font-medium',
                  config.colors
                )}>
                  {config.label}
                </span>

                {notification.priority && (
                  <span className={cn(
                    'px-2 py-0.5 rounded-full text-xs font-medium uppercase',
                    priorityConfig[notification.priority].badge
                  )}>
                    {notification.priority}
                  </span>
                )}
              </div>

              {/* Message */}
              <p className={cn(
                'text-gray-600 mb-2',
                variant === 'detailed' ? 'text-sm' : 'text-sm line-clamp-2'
              )}>
                {notification.message}
              </p>

              {/* Metadata */}
              {notification.metadata && variant === 'detailed' && (
                <div className="space-y-1 mb-3">
                  {notification.metadata.subject && (
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Materia:</span> {notification.metadata.subject}
                    </p>
                  )}
                  {notification.metadata.dueDate && (
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Fecha límite:</span>{' '}
                      {format(new Date(notification.metadata.dueDate), 'dd MMM yyyy', { locale: es })}
                    </p>
                  )}
                  {notification.metadata.grade && (
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Calificación:</span> {notification.metadata.grade}
                    </p>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {showTimestamp && (
                    <span className="text-xs text-gray-500" title={fullTimestamp}>
                      {timeAgo}
                    </span>
                  )}

                  {notification.actionUrl && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActionClick();
                      }}
                      className="text-xs h-6 px-2 text-cultivar-600 hover:text-cultivar-700"
                    >
                      <ExternalLink className="w-3 h-3 mr-1" />
                      Ver detalles
                    </Button>
                  )}
                </div>

                {/* Read/Unread Indicator */}
                {!notification.read && (
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full" />
                    <span className="text-xs font-medium text-blue-600">Nuevo</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          {showActions && (
            <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {notification.read ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAsUnread}
                  className="p-1 h-6 w-6"
                  title="Marcar como no leída"
                >
                  <Circle className="w-3 h-3" />
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAsRead}
                  className="p-1 h-6 w-6"
                  title="Marcar como leída"
                >
                  <CheckCircle className="w-3 h-3" />
                </Button>
              )}

              {onDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="p-1 h-6 w-6 text-red-600 hover:text-red-700"
                  title="Eliminar notificación"
                >
                  <X className="w-3 h-3" />
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default NotificationCard;