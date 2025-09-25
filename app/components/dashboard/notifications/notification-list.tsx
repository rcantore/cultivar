"use client";

import React from 'react';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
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
  CheckCircle
} from 'lucide-react';
import NotificationCard from './notification-card';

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

interface NotificationListProps {
  notifications: Notification[];
  onNotificationClick?: (notification: Notification) => void;
  onMarkAsRead?: (notificationId: string) => void;
  onMarkAsUnread?: (notificationId: string) => void;
  onDelete?: (notificationId: string) => void;
  groupByDate?: boolean;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  emptyMessage?: string;
  className?: string;
}

const typeIcons = {
  assignment: FileText,
  grade: Award,
  announcement: Megaphone,
  reminder: Clock,
  system: Settings
};

const typeColors = {
  assignment: 'text-blue-600 bg-blue-50',
  grade: 'text-cultivar-600 bg-cultivar-50',
  announcement: 'text-purple-600 bg-purple-50',
  reminder: 'text-orange-600 bg-orange-50',
  system: 'text-gray-600 bg-gray-50'
};

const priorityColors = {
  low: 'border-l-gray-300',
  medium: 'border-l-orange-300',
  high: 'border-l-red-300'
};

const groupNotificationsByDate = (notifications: Notification[]) => {
  const groups: { [key: string]: Notification[] } = {};
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

  notifications.forEach(notification => {
    const notificationDate = new Date(notification.timestamp);
    const notificationDateOnly = new Date(
      notificationDate.getFullYear(),
      notificationDate.getMonth(),
      notificationDate.getDate()
    );

    let groupKey: string;

    if (notificationDateOnly.getTime() === today.getTime()) {
      groupKey = 'Hoy';
    } else if (notificationDateOnly.getTime() === yesterday.getTime()) {
      groupKey = 'Ayer';
    } else if (notificationDate > new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)) {
      groupKey = 'Esta semana';
    } else if (notificationDate > new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)) {
      groupKey = 'Este mes';
    } else {
      groupKey = 'Anterior';
    }

    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(notification);
  });

  // Sort groups by recency
  const groupOrder = ['Hoy', 'Ayer', 'Esta semana', 'Este mes', 'Anterior'];
  const sortedGroups: { [key: string]: Notification[] } = {};

  groupOrder.forEach(group => {
    if (groups[group]) {
      // Sort notifications within group by timestamp (newest first)
      sortedGroups[group] = groups[group].sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    }
  });

  return sortedGroups;
};

export const NotificationList: React.FC<NotificationListProps> = ({
  notifications,
  onNotificationClick,
  onMarkAsRead,
  onMarkAsUnread,
  onDelete,
  groupByDate = false,
  showActions = true,
  variant = 'default',
  emptyMessage = 'No tienes notificaciones',
  className
}) => {
  const handleNotificationClick = (notification: Notification) => {
    if (onNotificationClick) {
      onNotificationClick(notification);
    }

    // Auto-mark as read when clicked
    if (!notification.read && onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
  };

  const handleMarkAsRead = (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMarkAsRead) {
      onMarkAsRead(notificationId);
    }
  };

  const handleMarkAsUnread = (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMarkAsUnread) {
      onMarkAsUnread(notificationId);
    }
  };

  const handleDelete = (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(notificationId);
    }
  };

  const renderNotificationItem = (notification: Notification) => {
    if (variant === 'detailed') {
      return (
        <NotificationCard
          key={notification.id}
          notification={notification}
          onClick={() => handleNotificationClick(notification)}
          onMarkAsRead={onMarkAsRead}
          onMarkAsUnread={onMarkAsUnread}
          onDelete={onDelete}
          showActions={showActions}
        />
      );
    }

    const Icon = typeIcons[notification.type];
    const timeAgo = formatDistanceToNow(new Date(notification.timestamp), {
      addSuffix: true,
      locale: es
    });

    return (
      <div
        key={notification.id}
        className={cn(
          'flex items-start gap-3 p-3 cursor-pointer transition-all duration-200',
          'hover:bg-gray-50 border-l-4',
          !notification.read && 'bg-blue-50/30',
          notification.priority ? priorityColors[notification.priority] : 'border-l-transparent',
          variant === 'compact' && 'p-2'
        )}
        onClick={() => handleNotificationClick(notification)}
      >
        {/* Icon */}
        <div className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
          typeColors[notification.type],
          variant === 'compact' && 'w-6 h-6'
        )}>
          <Icon className={cn(
            'w-4 h-4',
            variant === 'compact' && 'w-3 h-3'
          )} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className={cn(
                'font-medium truncate',
                !notification.read ? 'text-gray-900' : 'text-gray-700',
                variant === 'compact' ? 'text-sm' : 'text-base'
              )}>
                {notification.title}
              </p>

              <p className={cn(
                'text-gray-600 mt-1',
                variant === 'compact' ? 'text-xs line-clamp-1' : 'text-sm line-clamp-2'
              )}>
                {notification.message}
              </p>

              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  'text-gray-500',
                  variant === 'compact' ? 'text-xs' : 'text-xs'
                )}>
                  {timeAgo}
                </span>

                {notification.actionUrl && (
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                )}
              </div>
            </div>

            {/* Read/Unread Indicator */}
            <div className="flex items-center gap-2">
              {!notification.read && (
                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
              )}

              {/* Actions */}
              {showActions && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {notification.read ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleMarkAsUnread(notification.id, e)}
                      className="p-1 h-6 w-6"
                      title="Marcar como no leída"
                    >
                      <Circle className="w-3 h-3" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleMarkAsRead(notification.id, e)}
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
                      onClick={(e) => handleDelete(notification.id, e)}
                      className="p-1 h-6 w-6 text-red-600 hover:text-red-700"
                      title="Eliminar notificación"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (notifications.length === 0) {
    return (
      <div className={cn('text-center py-8 text-gray-500', className)}>
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
          <FileText className="w-8 h-8 text-gray-400" />
        </div>
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  if (groupByDate) {
    const groupedNotifications = groupNotificationsByDate(notifications);

    return (
      <div className={cn('space-y-4', className)}>
        {Object.entries(groupedNotifications).map(([group, groupNotifications]) => (
          <div key={group}>
            <h3 className="text-sm font-semibold text-gray-900 px-3 py-2 bg-gray-50 border-b">
              {group} ({groupNotifications.length})
            </h3>
            <div className="divide-y divide-gray-100">
              {groupNotifications.map(renderNotificationItem)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('divide-y divide-gray-100', className)}>
      {notifications.map(renderNotificationItem)}
    </div>
  );
};

export default NotificationList;