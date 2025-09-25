/**
 * Notification List Component
 * Lista de notificaciones con diferentes estados y tipos
 */

'use client';

import React from 'react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  FileText,
  Calendar,
  Award,
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  Clock
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { cn } from '@/lib/utils';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  status: 'PENDING' | 'SENT' | 'READ';
  createdAt: string;
  metadata?: Record<string, any>;
}

interface NotificationListProps {
  notifications: Notification[];
  loading?: boolean;
  compact?: boolean;
  onMarkAsRead?: (notificationId: string) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'ASSIGNMENT_CREATED':
      return FileText;
    case 'ASSIGNMENT_DUE_SOON':
      return Clock;
    case 'ASSIGNMENT_DUE_URGENT':
      return AlertTriangle;
    case 'GRADE_PUBLISHED':
      return Award;
    case 'SCHEDULE_CHANGED':
      return Calendar;
    case 'STUDENT_AT_RISK':
      return User;
    case 'SYNC_COMPLETED':
      return CheckCircle;
    case 'SYNC_FAILED':
      return XCircle;
    default:
      return FileText;
  }
};

const getNotificationColor = (type: string) => {
  switch (type) {
    case 'ASSIGNMENT_CREATED':
      return 'text-blue-600 bg-blue-100';
    case 'ASSIGNMENT_DUE_SOON':
      return 'text-yellow-600 bg-yellow-100';
    case 'ASSIGNMENT_DUE_URGENT':
      return 'text-red-600 bg-red-100';
    case 'GRADE_PUBLISHED':
      return 'text-green-600 bg-green-100';
    case 'SCHEDULE_CHANGED':
      return 'text-purple-600 bg-purple-100';
    case 'STUDENT_AT_RISK':
      return 'text-orange-600 bg-orange-100';
    case 'SYNC_COMPLETED':
      return 'text-emerald-600 bg-emerald-100';
    case 'SYNC_FAILED':
      return 'text-red-600 bg-red-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
};

export function NotificationList({
  notifications,
  loading = false,
  compact = false,
  onMarkAsRead,
  onLoadMore,
  hasMore = false
}: NotificationListProps) {
  if (loading && notifications.length === 0) {
    return (
      <div className="space-y-3 p-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (notifications.length === 0 && !loading) {
    return (
      <div className="text-center py-8 px-4">
        <FileText className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">
          No hay notificaciones
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Cuando recibas notificaciones aparecerán aquí.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", !compact && "p-4")}>
      {notifications.map((notification) => {
        const Icon = getNotificationIcon(notification.type);
        const iconColors = getNotificationColor(notification.type);
        const isUnread = notification.status !== 'READ';

        return (
          <div
            key={notification.id}
            className={cn(
              "relative flex items-start space-x-3 rounded-lg border p-3 transition-colors",
              isUnread
                ? "bg-blue-50 border-blue-200"
                : "bg-white border-gray-200 hover:bg-gray-50",
              compact && "p-2"
            )}
          >
            {/* Indicador de no leído */}
            {isUnread && (
              <div className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full" />
            )}

            {/* Icono */}
            <div
              className={cn(
                "flex-shrink-0 rounded-full p-2",
                iconColors
              )}
            >
              <Icon className={cn("h-4 w-4", compact ? "h-3 w-3" : "h-4 w-4")} />
            </div>

            {/* Contenido */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className={cn(
                    "text-sm font-medium text-gray-900",
                    compact && "text-xs"
                  )}>
                    {notification.title}
                  </p>
                  <p className={cn(
                    "text-sm text-gray-600 mt-1",
                    compact && "text-xs line-clamp-2"
                  )}>
                    {notification.message}
                  </p>

                  {/* Metadata adicional */}
                  {notification.metadata && !compact && (
                    <div className="mt-2 space-y-1">
                      {notification.metadata.courseName && (
                        <p className="text-xs text-gray-500">
                          📚 {notification.metadata.courseName}
                        </p>
                      )}
                      {notification.metadata.dueDate && (
                        <p className="text-xs text-gray-500">
                          📅 Vence: {new Date(notification.metadata.dueDate).toLocaleString('es-AR')}
                        </p>
                      )}
                      {notification.metadata.grade && notification.metadata.maxPoints && (
                        <p className="text-xs text-gray-500">
                          ⭐ Calificación: {notification.metadata.grade}/{notification.metadata.maxPoints}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Botón marcar como leído */}
                {isUnread && onMarkAsRead && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onMarkAsRead(notification.id)}
                    className={cn(
                      "ml-2 h-auto p-1 text-xs opacity-0 group-hover:opacity-100",
                      compact && "text-xs"
                    )}
                  >
                    Marcar leída
                  </Button>
                )}
              </div>

              {/* Timestamp */}
              <p className={cn(
                "text-xs text-gray-500 mt-2",
                compact && "text-xs mt-1"
              )}>
                {formatDistanceToNow(parseISO(notification.createdAt), {
                  addSuffix: true,
                  locale: es
                })}
              </p>
            </div>
          </div>
        );
      })}

      {/* Botón cargar más */}
      {hasMore && onLoadMore && (
        <div className="text-center py-4">
          <Button
            variant="outline"
            onClick={onLoadMore}
            disabled={loading}
            className="text-sm"
          >
            {loading ? 'Cargando...' : 'Cargar más notificaciones'}
          </Button>
        </div>
      )}
    </div>
  );
}