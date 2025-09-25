"use client";

import React, { useState } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { cn } from '@/lib/utils';
import {
  Bell,
  BellRing,
  Mail,
  MessageSquare,
  Smartphone,
  Clock,
  Settings,
  Check,
  X,
  Volume2,
  VolumeX,
  Moon,
  Sun
} from 'lucide-react';

interface NotificationMethod {
  id: 'browser' | 'email' | 'sms' | 'push';
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  enabled: boolean;
}

interface NotificationType {
  id: string;
  name: string;
  description: string;
  category: 'academic' | 'system' | 'social';
  methods: {
    browser: boolean;
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  priority: 'low' | 'medium' | 'high';
  frequency?: 'instant' | 'daily' | 'weekly';
}

interface NotificationPreferencesProps {
  preferences: {
    methods: NotificationMethod[];
    types: NotificationType[];
    quietHours: {
      enabled: boolean;
      start: string;
      end: string;
    };
    sound: boolean;
    frequency: 'all' | 'important' | 'minimal';
  };
  onPreferencesChange?: (preferences: any) => void;
  onSave?: (preferences: any) => void;
  onCancel?: () => void;
  className?: string;
}

const categoryLabels = {
  academic: 'Académico',
  system: 'Sistema',
  social: 'Social'
};

const categoryColors = {
  academic: 'text-cultivar-600 bg-cultivar-50',
  system: 'text-blue-600 bg-blue-50',
  social: 'text-purple-600 bg-purple-50'
};

const priorityLabels = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta'
};

const priorityColors = {
  low: 'text-gray-600 bg-gray-100',
  medium: 'text-orange-600 bg-orange-100',
  high: 'text-red-600 bg-red-100'
};

const frequencyLabels = {
  all: 'Todas las notificaciones',
  important: 'Solo importantes',
  minimal: 'Mínimas (críticas)'
};

export const NotificationPreferences: React.FC<NotificationPreferencesProps> = ({
  preferences,
  onPreferencesChange,
  onSave,
  onCancel,
  className
}) => {
  const [localPreferences, setLocalPreferences] = useState(preferences);
  const [hasChanges, setHasChanges] = useState(false);

  const updatePreferences = (newPreferences: any) => {
    setLocalPreferences(newPreferences);
    setHasChanges(true);
    if (onPreferencesChange) {
      onPreferencesChange(newPreferences);
    }
  };

  const handleMethodToggle = (methodId: string) => {
    const newMethods = localPreferences.methods.map(method =>
      method.id === methodId ? { ...method, enabled: !method.enabled } : method
    );

    updatePreferences({
      ...localPreferences,
      methods: newMethods
    });
  };

  const handleTypeMethodToggle = (typeId: string, methodId: string) => {
    const newTypes = localPreferences.types.map(type => {
      if (type.id === typeId) {
        return {
          ...type,
          methods: {
            ...type.methods,
            [methodId]: !type.methods[methodId]
          }
        };
      }
      return type;
    });

    updatePreferences({
      ...localPreferences,
      types: newTypes
    });
  };

  const handleQuietHoursToggle = () => {
    updatePreferences({
      ...localPreferences,
      quietHours: {
        ...localPreferences.quietHours,
        enabled: !localPreferences.quietHours.enabled
      }
    });
  };

  const handleQuietHoursChange = (field: 'start' | 'end', value: string) => {
    updatePreferences({
      ...localPreferences,
      quietHours: {
        ...localPreferences.quietHours,
        [field]: value
      }
    });
  };

  const handleSoundToggle = () => {
    updatePreferences({
      ...localPreferences,
      sound: !localPreferences.sound
    });
  };

  const handleFrequencyChange = (frequency: 'all' | 'important' | 'minimal') => {
    updatePreferences({
      ...localPreferences,
      frequency
    });
  };

  const handleSave = () => {
    if (onSave) {
      onSave(localPreferences);
    }
    setHasChanges(false);
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
    setLocalPreferences(preferences);
    setHasChanges(false);
  };

  const groupedTypes = localPreferences.types.reduce((acc, type) => {
    if (!acc[type.category]) {
      acc[type.category] = [];
    }
    acc[type.category].push(type);
    return acc;
  }, {} as Record<string, NotificationType[]>);

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Preferencias de Notificaciones
          </CardTitle>
          <p className="text-sm text-gray-600">
            Configura cómo y cuándo quieres recibir notificaciones
          </p>
        </CardHeader>
      </Card>

      {/* Notification Methods */}
      <Card>
        <CardHeader>
          <CardTitle>Métodos de Notificación</CardTitle>
          <p className="text-sm text-gray-600">
            Selecciona cómo quieres recibir las notificaciones
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {localPreferences.methods.map((method) => {
              const Icon = method.icon;
              return (
                <div
                  key={method.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center',
                      method.enabled ? 'bg-cultivar-100 text-cultivar-600' : 'bg-gray-100 text-gray-400'
                    )}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{method.name}</h4>
                      <p className="text-sm text-gray-600">{method.description}</p>
                    </div>
                  </div>

                  <Button
                    variant={method.enabled ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleMethodToggle(method.id)}
                    className={cn(
                      method.enabled && 'bg-cultivar-500 hover:bg-cultivar-600'
                    )}
                  >
                    {method.enabled ? 'Activado' : 'Desactivado'}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Configuración General</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Frequency */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Frecuencia de Notificaciones
            </label>
            <div className="space-y-2">
              {(['all', 'important', 'minimal'] as const).map((freq) => (
                <label key={freq} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="frequency"
                    value={freq}
                    checked={localPreferences.frequency === freq}
                    onChange={() => handleFrequencyChange(freq)}
                    className="w-4 h-4 text-cultivar-600 border-gray-300 focus:ring-cultivar-500"
                  />
                  <span className="text-sm text-gray-700">{frequencyLabels[freq]}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Sound */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {localPreferences.sound ? (
                <Volume2 className="w-5 h-5 text-cultivar-600" />
              ) : (
                <VolumeX className="w-5 h-5 text-gray-400" />
              )}
              <div>
                <h4 className="font-medium text-gray-900">Sonidos</h4>
                <p className="text-sm text-gray-600">Reproducir sonido para notificaciones</p>
              </div>
            </div>

            <Button
              variant={localPreferences.sound ? 'default' : 'outline'}
              size="sm"
              onClick={handleSoundToggle}
              className={cn(
                localPreferences.sound && 'bg-cultivar-500 hover:bg-cultivar-600'
              )}
            >
              {localPreferences.sound ? 'Activado' : 'Desactivado'}
            </Button>
          </div>

          {/* Quiet Hours */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Moon className="w-5 h-5 text-blue-600" />
                <div>
                  <h4 className="font-medium text-gray-900">Horario Silencioso</h4>
                  <p className="text-sm text-gray-600">No recibir notificaciones en ciertos horarios</p>
                </div>
              </div>

              <Button
                variant={localPreferences.quietHours.enabled ? 'default' : 'outline'}
                size="sm"
                onClick={handleQuietHoursToggle}
                className={cn(
                  localPreferences.quietHours.enabled && 'bg-cultivar-500 hover:bg-cultivar-600'
                )}
              >
                {localPreferences.quietHours.enabled ? 'Activado' : 'Desactivado'}
              </Button>
            </div>

            {localPreferences.quietHours.enabled && (
              <div className="grid grid-cols-2 gap-4 ml-8">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Desde
                  </label>
                  <input
                    type="time"
                    value={localPreferences.quietHours.start}
                    onChange={(e) => handleQuietHoursChange('start', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Hasta
                  </label>
                  <input
                    type="time"
                    value={localPreferences.quietHours.end}
                    onChange={(e) => handleQuietHoursChange('end', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500"
                  />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notification Types */}
      <Card>
        <CardHeader>
          <CardTitle>Tipos de Notificación</CardTitle>
          <p className="text-sm text-gray-600">
            Configura qué tipos de notificaciones quieres recibir y por qué métodos
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {Object.entries(groupedTypes).map(([category, types]) => (
              <div key={category}>
                <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <span className={cn(
                    'px-2 py-1 rounded-full text-xs font-medium',
                    categoryColors[category as keyof typeof categoryColors]
                  )}>
                    {categoryLabels[category as keyof typeof categoryLabels]}
                  </span>
                </h3>

                <div className="space-y-3">
                  {types.map((type) => (
                    <div key={type.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-gray-900">{type.name}</h4>
                            <span className={cn(
                              'px-2 py-0.5 rounded-full text-xs font-medium',
                              priorityColors[type.priority]
                            )}>
                              {priorityLabels[type.priority]}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{type.description}</p>
                        </div>
                      </div>

                      {/* Methods for this type */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {localPreferences.methods.map((method) => {
                          const isEnabled = method.enabled && type.methods[method.id as keyof typeof type.methods];
                          const Icon = method.icon;

                          return (
                            <Button
                              key={method.id}
                              variant={isEnabled ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => handleTypeMethodToggle(type.id, method.id)}
                              disabled={!method.enabled}
                              className={cn(
                                'flex items-center gap-2 justify-start',
                                isEnabled && 'bg-cultivar-500 hover:bg-cultivar-600',
                                !method.enabled && 'opacity-50'
                              )}
                            >
                              <Icon className="w-3 h-3" />
                              <span className="text-xs truncate">{method.name}</span>
                              {isEnabled && <Check className="w-3 h-3 ml-auto" />}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              {hasChanges ? 'Tienes cambios sin guardar' : 'Configuración actualizada'}
            </p>

            <div className="flex gap-2">
              {hasChanges && (
                <Button
                  variant="outline"
                  onClick={handleCancel}
                >
                  Cancelar
                </Button>
              )}

              <Button
                onClick={handleSave}
                disabled={!hasChanges}
                className="bg-cultivar-500 hover:bg-cultivar-600"
              >
                Guardar Cambios
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationPreferences;