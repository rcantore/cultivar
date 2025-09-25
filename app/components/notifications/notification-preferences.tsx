/**
 * Notification Preferences Component
 * Configuración de preferencias de notificaciones
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Switch } from '@/app/components/ui/switch';
import { Label } from '@/app/components/ui/label';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Input } from '@/app/components/ui/input';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface NotificationPreferences {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  assignments: boolean;
  grades: boolean;
  reminders: boolean;
  scheduleChanges: boolean;
  riskAlerts: boolean;
  quietHours?: {
    start: string;
    end: string;
  };
  maxFrequency: 'immediate' | 'hourly' | 'daily';
}

export function NotificationPreferences() {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const response = await fetch('/api/notifications/preferences');
      if (response.ok) {
        const data = await response.json();
        setPreferences(data.data);
      } else {
        throw new Error('Failed to load preferences');
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
      setMessage({ type: 'error', text: 'Error al cargar las preferencias' });
    } finally {
      setLoading(false);
    }
  };

  const savePreferences = async () => {
    if (!preferences) return;

    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Preferencias guardadas exitosamente' });
      } else {
        throw new Error('Failed to save preferences');
      }
    } catch (error) {
      console.error('Error saving preferences:', error);
      setMessage({ type: 'error', text: 'Error al guardar las preferencias' });
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K]
  ) => {
    if (!preferences) return;
    setPreferences({ ...preferences, [key]: value });
  };

  const updateQuietHours = (field: 'start' | 'end', value: string) => {
    if (!preferences) return;
    setPreferences({
      ...preferences,
      quietHours: {
        ...preferences.quietHours,
        [field]: value
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!preferences) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Error al cargar las preferencias de notificación.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Mensaje de estado */}
      {message && (
        <Alert className={message.type === 'success' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
          {message.type === 'success' ? (
            <CheckCircle className="h-4 w-4 text-green-600" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600" />
          )}
          <AlertDescription className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Canales de notificación */}
      <Card>
        <CardHeader>
          <CardTitle>Canales de Notificación</CardTitle>
          <CardDescription>
            Elige cómo quieres recibir las notificaciones
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="email-notifications">Notificaciones por Email</Label>
              <p className="text-sm text-muted-foreground">
                Recibe notificaciones en tu correo electrónico
              </p>
            </div>
            <Switch
              id="email-notifications"
              checked={preferences.emailEnabled}
              onCheckedChange={(checked) => updatePreference('emailEnabled', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="inapp-notifications">Notificaciones en la App</Label>
              <p className="text-sm text-muted-foreground">
                Ver notificaciones dentro del dashboard
              </p>
            </div>
            <Switch
              id="inapp-notifications"
              checked={preferences.inAppEnabled}
              onCheckedChange={(checked) => updatePreference('inAppEnabled', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="push-notifications">Notificaciones Push</Label>
              <p className="text-sm text-muted-foreground">
                Notificaciones en el navegador (próximamente)
              </p>
            </div>
            <Switch
              id="push-notifications"
              checked={preferences.pushEnabled}
              onCheckedChange={(checked) => updatePreference('pushEnabled', checked)}
              disabled
            />
          </div>
        </CardContent>
      </Card>

      {/* Tipos de notificaciones */}
      <Card>
        <CardHeader>
          <CardTitle>Tipos de Notificaciones</CardTitle>
          <CardDescription>
            Personaliza qué notificaciones quieres recibir
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>📝 Nuevas Tareas</Label>
              <p className="text-sm text-muted-foreground">
                Cuando se asignan nuevas tareas en tus cursos
              </p>
            </div>
            <Switch
              checked={preferences.assignments}
              onCheckedChange={(checked) => updatePreference('assignments', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>📊 Calificaciones</Label>
              <p className="text-sm text-muted-foreground">
                Cuando se publican nuevas calificaciones
              </p>
            </div>
            <Switch
              checked={preferences.grades}
              onCheckedChange={(checked) => updatePreference('grades', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>⏰ Recordatorios</Label>
              <p className="text-sm text-muted-foreground">
                Recordatorios de fechas límite próximas
              </p>
            </div>
            <Switch
              checked={preferences.reminders}
              onCheckedChange={(checked) => updatePreference('reminders', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>📅 Cambios de Horario</Label>
              <p className="text-sm text-muted-foreground">
                Modificaciones en el calendario de clases
              </p>
            </div>
            <Switch
              checked={preferences.scheduleChanges}
              onCheckedChange={(checked) => updatePreference('scheduleChanges', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>⚠️ Alertas de Riesgo</Label>
              <p className="text-sm text-muted-foreground">
                Para profesores: estudiantes que requieren atención
              </p>
            </div>
            <Switch
              checked={preferences.riskAlerts}
              onCheckedChange={(checked) => updatePreference('riskAlerts', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Configuración avanzada */}
      <Card>
        <CardHeader>
          <CardTitle>Configuración Avanzada</CardTitle>
          <CardDescription>
            Personaliza cuándo y con qué frecuencia recibir notificaciones
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Frecuencia máxima */}
          <div className="space-y-2">
            <Label>Frecuencia Máxima</Label>
            <Select
              value={preferences.maxFrequency}
              onValueChange={(value: 'immediate' | 'hourly' | 'daily') =>
                updatePreference('maxFrequency', value)
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="immediate">Inmediata</SelectItem>
                <SelectItem value="hourly">Máximo cada hora</SelectItem>
                <SelectItem value="daily">Máximo diaria</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Controla la frecuencia de las notificaciones por email
            </p>
          </div>

          {/* Horarios de silencio */}
          <div className="space-y-3">
            <div>
              <Label>Horarios de Silencio</Label>
              <p className="text-sm text-muted-foreground">
                No enviar notificaciones durante estos horarios
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quiet-start">Desde</Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={preferences.quietHours?.start || '22:00'}
                  onChange={(e) => updateQuietHours('start', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quiet-end">Hasta</Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={preferences.quietHours?.end || '08:00'}
                  onChange={(e) => updateQuietHours('end', e.target.value)}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Botones de acción */}
      <div className="flex justify-end space-x-4">
        <Button variant="outline" onClick={loadPreferences} disabled={loading}>
          Descartar Cambios
        </Button>
        <Button onClick={savePreferences} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Guardar Preferencias
        </Button>
      </div>
    </div>
  );
}