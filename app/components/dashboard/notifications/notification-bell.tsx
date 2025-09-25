"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import { Bell, BellRing, X, Check, Settings } from 'lucide-react';
import NotificationList from './notification-list';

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

interface NotificationBellProps {
  notifications: Notification[];
  onNotificationClick?: (notification: Notification) => void;
  onMarkAsRead?: (notificationId: string) => void;
  onMarkAllAsRead?: () => void;
  onClearAll?: () => void;
  onSettings?: () => void;
  maxDisplayCount?: number;
  showCounter?: boolean;
  animateNewNotifications?: boolean;
  disabled?: boolean;
  className?: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  notifications = [],
  onNotificationClick,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
  onSettings,
  maxDisplayCount = 10,
  showCounter = true,
  animateNewNotifications = true,
  disabled = false,
  className
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [animating, setAnimating] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;
  const hasUnread = unreadCount > 0;
  const displayedNotifications = notifications.slice(0, maxDisplayCount);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        bellRef.current &&
        panelRef.current &&
        !bellRef.current.contains(event.target as Node) &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Animate bell when new notifications arrive
  useEffect(() => {
    if (animateNewNotifications && hasUnread && !animating) {
      setAnimating(true);
      const timer = setTimeout(() => setAnimating(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [notifications.length, animateNewNotifications, hasUnread, animating]);

  const handleBellClick = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (onNotificationClick) {
      onNotificationClick(notification);
    }

    // Mark as read if not already read
    if (!notification.read && onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
  };

  const handleMarkAllAsRead = () => {
    if (onMarkAllAsRead) {
      onMarkAllAsRead();
    }
  };

  const handleClearAll = () => {
    if (onClearAll) {
      onClearAll();
    }
    setIsOpen(false);
  };

  const handleSettings = () => {
    if (onSettings) {
      onSettings();
    }
    setIsOpen(false);
  };

  return (
    <div className={cn('relative', className)}>
      {/* Bell Button */}
      <Button
        ref={bellRef}
        variant="ghost"
        size="sm"
        onClick={handleBellClick}
        disabled={disabled}
        className={cn(
          'relative p-2 hover:bg-gray-100 transition-all duration-200',
          animating && 'animate-bounce',
          isOpen && 'bg-gray-100'
        )}
      >
        {hasUnread ? (
          <BellRing className={cn(
            'w-5 h-5',
            hasUnread ? 'text-cultivar-600' : 'text-gray-600'
          )} />
        ) : (
          <Bell className="w-5 h-5 text-gray-600" />
        )}

        {/* Notification Counter */}
        {showCounter && unreadCount > 0 && (
          <span className={cn(
            'absolute -top-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center text-xs font-bold text-white',
            'bg-red-500 border-2 border-white',
            animating && 'animate-pulse'
          )}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {/* Unread Indicator Dot */}
        {!showCounter && hasUnread && (
          <span className={cn(
            'absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full',
            animating && 'animate-ping'
          )} />
        )}
      </Button>

      {/* Notification Panel */}
      {isOpen && (
        <div
          ref={panelRef}
          className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden"
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Notificaciones</h3>
                <p className="text-sm text-gray-600">
                  {notifications.length === 0 ? 'No tienes notificaciones' :
                   unreadCount > 0 ? `${unreadCount} sin leer` : 'Todas leídas'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {onSettings && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSettings}
                    className="p-1"
                    title="Configuración de notificaciones"
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="p-1"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Quick Actions */}
            {notifications.length > 0 && (
              <div className="flex gap-2 mt-3">
                {unreadCount > 0 && onMarkAllAsRead && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleMarkAllAsRead}
                    className="flex items-center gap-1 text-xs"
                  >
                    <Check className="w-3 h-3" />
                    Marcar todas como leídas
                  </Button>
                )}

                {onClearAll && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearAll}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    Limpiar todo
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto">
            {displayedNotifications.length > 0 ? (
              <NotificationList
                notifications={displayedNotifications}
                onNotificationClick={handleNotificationClick}
                onMarkAsRead={onMarkAsRead}
                showActions={false}
                variant="compact"
              />
            ) : (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-sm">No tienes notificaciones</p>
                <p className="text-xs text-gray-400 mt-1">
                  Te notificaremos cuando tengas algo nuevo
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > maxDisplayCount && (
            <div className="p-3 border-t border-gray-200 bg-gray-50 text-center">
              <Button
                variant="ghost"
                size="sm"
                className="text-sm text-cultivar-600 hover:text-cultivar-700"
              >
                Ver todas las notificaciones ({notifications.length})
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;