/**
 * Notification Service
 * Servicio principal para el manejo de notificaciones
 */

import { prisma } from '@/lib/prisma';
import { emailService } from './email/service';
import { NotificationType, NotificationStatus, Notification } from '@prisma/client';

// ============================================================================
// TIPOS Y INTERFACES
// ============================================================================

export interface NotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  scheduledFor?: Date;
  channels?: {
    email?: boolean;
    inApp?: boolean;
    push?: boolean;
  };
}

export interface NotificationPrefs {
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

// ============================================================================
// SERVICIO PRINCIPAL DE NOTIFICACIONES
// ============================================================================

class NotificationService {
  /**
   * Crea y programa una notificación
   */
  async createNotification(data: NotificationData): Promise<Notification> {
    // Verificar preferencias del usuario
    const preferences = await this.getUserPreferences(data.userId);

    if (!preferences) {
      throw new Error('User preferences not found');
    }

    // Verificar si el usuario acepta este tipo de notificación
    if (!this.shouldSendNotification(data.type, preferences)) {
      throw new Error('User has disabled this type of notification');
    }

    // Crear la notificación en la base de datos
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        metadata: data.metadata,
        scheduledFor: data.scheduledFor || new Date(),
        emailSent: false,
        inAppSent: false,
        pushSent: false,
        status: NotificationStatus.PENDING
      }
    });

    // Si está programada para el futuro, no procesarla ahora
    if (data.scheduledFor && data.scheduledFor > new Date()) {
      return notification;
    }

    // Procesar inmediatamente si no hay retraso
    await this.processNotification(notification.id);

    return notification;
  }

  /**
   * Procesa una notificación pendiente
   */
  async processNotification(notificationId: string): Promise<void> {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      include: {
        user: {
          include: {
            notificationPreferences: true
          }
        }
      }
    });

    if (!notification || !notification.user) {
      throw new Error('Notification or user not found');
    }

    const preferences = notification.user.notificationPreferences;
    if (!preferences) {
      throw new Error('User preferences not found');
    }

    // Verificar horarios de silencio
    if (this.isInQuietHours(preferences)) {
      await this.rescheduleNotification(notificationId);
      return;
    }

    try {
      const channels = this.determineChannels(notification.type, preferences);
      let hasSuccess = false;

      // Enviar por email
      if (channels.email && preferences.emailEnabled) {
        try {
          await emailService.sendNotificationEmail(notification);
          await this.logNotificationChannel(notificationId, 'email', 'sent');
          await prisma.notification.update({
            where: { id: notificationId },
            data: { emailSent: true }
          });
          hasSuccess = true;
        } catch (error: any) {
          await this.logNotificationChannel(notificationId, 'email', 'failed', error.message);
        }
      }

      // Guardar como notificación in-app
      if (channels.inApp && preferences.inAppEnabled) {
        try {
          await prisma.notification.update({
            where: { id: notificationId },
            data: { inAppSent: true }
          });
          await this.logNotificationChannel(notificationId, 'in_app', 'sent');
          hasSuccess = true;
        } catch (error: any) {
          await this.logNotificationChannel(notificationId, 'in_app', 'failed', error.message);
        }
      }

      // TODO: Implementar push notifications
      if (channels.push && preferences.pushEnabled) {
        // await pushService.send(notification);
      }

      // Actualizar estado final
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: hasSuccess ? NotificationStatus.SENT : NotificationStatus.FAILED,
          sentAt: hasSuccess ? new Date() : null
        }
      });

    } catch (error: any) {
      console.error(`Error processing notification ${notificationId}:`, error);
      await prisma.notification.update({
        where: { id: notificationId },
        data: { status: NotificationStatus.FAILED }
      });
    }
  }

  /**
   * Obtiene las preferencias de notificación de un usuario
   */
  async getUserPreferences(userId: string): Promise<NotificationPrefs | null> {
    const prefs = await prisma.notificationPreferences.findUnique({
      where: { userId }
    });

    if (!prefs) {
      return null;
    }

    return {
      emailEnabled: prefs.emailEnabled,
      inAppEnabled: prefs.inAppEnabled,
      pushEnabled: prefs.pushEnabled,
      assignments: prefs.assignments,
      grades: prefs.grades,
      reminders: prefs.reminders,
      scheduleChanges: prefs.scheduleChanges,
      riskAlerts: prefs.riskAlerts,
      quietHours: prefs.quietHours as any,
      maxFrequency: prefs.maxFrequency as any
    };
  }

  /**
   * Actualiza las preferencias de notificación
   */
  async updateUserPreferences(userId: string, preferences: Partial<NotificationPrefs>): Promise<void> {
    await prisma.notificationPreferences.upsert({
      where: { userId },
      create: {
        userId,
        emailEnabled: preferences.emailEnabled ?? true,
        inAppEnabled: preferences.inAppEnabled ?? true,
        pushEnabled: preferences.pushEnabled ?? false,
        assignments: preferences.assignments ?? true,
        grades: preferences.grades ?? true,
        reminders: preferences.reminders ?? true,
        scheduleChanges: preferences.scheduleChanges ?? true,
        riskAlerts: preferences.riskAlerts ?? true,
        quietHours: preferences.quietHours,
        maxFrequency: preferences.maxFrequency ?? 'immediate'
      },
      update: {
        emailEnabled: preferences.emailEnabled,
        inAppEnabled: preferences.inAppEnabled,
        pushEnabled: preferences.pushEnabled,
        assignments: preferences.assignments,
        grades: preferences.grades,
        reminders: preferences.reminders,
        scheduleChanges: preferences.scheduleChanges,
        riskAlerts: preferences.riskAlerts,
        quietHours: preferences.quietHours,
        maxFrequency: preferences.maxFrequency
      }
    });
  }

  /**
   * Marca una notificación como leída
   */
  async markAsRead(notificationId: string): Promise<void> {
    await prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date()
      }
    });

    await this.logNotificationChannel(notificationId, 'in_app', 'read');
  }

  /**
   * Marca múltiples notificaciones como leídas
   */
  async markManyAsRead(notificationIds: string[]): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        id: { in: notificationIds }
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date()
      }
    });

    // Log individual para cada notificación
    for (const id of notificationIds) {
      await this.logNotificationChannel(id, 'in_app', 'read');
    }
  }

  /**
   * Obtiene notificaciones de un usuario con paginación
   */
  async getUserNotifications(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      unreadOnly?: boolean;
      types?: NotificationType[];
    } = {}
  ) {
    const { page = 1, limit = 20, unreadOnly = false, types } = options;
    const offset = (page - 1) * limit;

    const where: any = {
      userId,
      inAppSent: true // Solo mostrar notificaciones in-app
    };

    if (unreadOnly) {
      where.status = { not: NotificationStatus.READ };
    }

    if (types && types.length > 0) {
      where.type = { in: types };
    }

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.notification.count({ where })
    ]);

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Limpia notificaciones antiguas (más de 30 días)
   */
  async cleanupOldNotifications(): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 30);

    const result = await prisma.notification.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
        status: { in: [NotificationStatus.READ, NotificationStatus.SENT] }
      }
    });

    console.log(`Cleaned up ${result.count} old notifications`);
    return result.count;
  }

  // ============================================================================
  // MÉTODOS PRIVADOS
  // ============================================================================

  /**
   * Verifica si se debe enviar una notificación según las preferencias
   */
  private shouldSendNotification(type: NotificationType, preferences: NotificationPrefs): boolean {
    switch (type) {
      case NotificationType.ASSIGNMENT_CREATED:
        return preferences.assignments;
      case NotificationType.ASSIGNMENT_DUE_SOON:
      case NotificationType.ASSIGNMENT_DUE_URGENT:
        return preferences.reminders;
      case NotificationType.GRADE_PUBLISHED:
        return preferences.grades;
      case NotificationType.SCHEDULE_CHANGED:
        return preferences.scheduleChanges;
      case NotificationType.STUDENT_AT_RISK:
        return preferences.riskAlerts;
      default:
        return true; // Para tipos como SYNC_COMPLETED, SYNC_FAILED
    }
  }

  /**
   * Determina qué canales usar para un tipo de notificación
   */
  private determineChannels(type: NotificationType, preferences: NotificationPrefs) {
    const channels = {
      email: true,
      inApp: true,
      push: false
    };

    // Configurar canales específicos según el tipo
    switch (type) {
      case NotificationType.ASSIGNMENT_DUE_URGENT:
        // Notificaciones urgentes van por todos los canales disponibles
        channels.push = true;
        break;
      case NotificationType.SYNC_COMPLETED:
      case NotificationType.SYNC_FAILED:
        // Notificaciones del sistema solo in-app
        channels.email = false;
        break;
    }

    return channels;
  }

  /**
   * Verifica si estamos en horario de silencio
   */
  private isInQuietHours(preferences: NotificationPrefs): boolean {
    if (!preferences.quietHours) {
      return false;
    }

    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM

    const { start, end } = preferences.quietHours;

    // Si las horas de silencio cruzan medianoche
    if (start > end) {
      return currentTime >= start || currentTime <= end;
    }

    return currentTime >= start && currentTime <= end;
  }

  /**
   * Reprograma una notificación fuera del horario de silencio
   */
  private async rescheduleNotification(notificationId: string): Promise<void> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0); // Reprogramar para las 8 AM del siguiente día

    await prisma.notification.update({
      where: { id: notificationId },
      data: { scheduledFor: tomorrow }
    });
  }

  /**
   * Registra el log de un canal de notificación
   */
  private async logNotificationChannel(
    notificationId: string,
    channel: string,
    status: string,
    errorMessage?: string,
    providerResponse?: any
  ): Promise<void> {
    try {
      await prisma.notificationLog.create({
        data: {
          notificationId,
          channel,
          status,
          errorMessage,
          providerResponse
        }
      });
    } catch (error) {
      console.error('Error logging notification channel:', error);
    }
  }
}

// ============================================================================
// FUNCIONES DE CONVENIENCIA
// ============================================================================

/**
 * Crea notificaciones específicas para eventos de Classroom
 */
export class NotificationTriggers {
  private notificationService = new NotificationService();

  async onNewAssignment(userId: string, assignmentData: any): Promise<void> {
    await this.notificationService.createNotification({
      userId,
      type: NotificationType.ASSIGNMENT_CREATED,
      title: 'Nueva Tarea Asignada',
      message: `Se ha asignado una nueva tarea: ${assignmentData.title}`,
      metadata: {
        assignmentId: assignmentData.id,
        courseId: assignmentData.courseId,
        dueDate: assignmentData.dueDate
      }
    });
  }

  async onDueDateApproaching(userId: string, assignmentData: any, hoursRemaining: number): Promise<void> {
    const isUrgent = hoursRemaining <= 2;

    await this.notificationService.createNotification({
      userId,
      type: isUrgent ? NotificationType.ASSIGNMENT_DUE_URGENT : NotificationType.ASSIGNMENT_DUE_SOON,
      title: isUrgent ? '⚠️ Tarea Vence Pronto!' : '📅 Recordatorio de Tarea',
      message: `La tarea "${assignmentData.title}" vence en ${hoursRemaining} horas`,
      metadata: {
        assignmentId: assignmentData.id,
        courseId: assignmentData.courseId,
        dueDate: assignmentData.dueDate,
        hoursRemaining
      }
    });
  }

  async onGradePublished(userId: string, gradeData: any): Promise<void> {
    await this.notificationService.createNotification({
      userId,
      type: NotificationType.GRADE_PUBLISHED,
      title: '📊 Calificación Publicada',
      message: `Se ha publicado la calificación para: ${gradeData.assignmentTitle}`,
      metadata: {
        assignmentId: gradeData.assignmentId,
        grade: gradeData.grade,
        maxPoints: gradeData.maxPoints
      }
    });
  }

  async onScheduleChange(userId: string, changeData: any): Promise<void> {
    await this.notificationService.createNotification({
      userId,
      type: NotificationType.SCHEDULE_CHANGED,
      title: '📅 Cambio en el Calendario',
      message: `Se ha modificado el calendario de clases: ${changeData.description}`,
      metadata: {
        courseId: changeData.courseId,
        changeType: changeData.type,
        details: changeData.details
      }
    });
  }

  async onStudentAtRisk(teacherId: string, studentData: any): Promise<void> {
    await this.notificationService.createNotification({
      userId: teacherId,
      type: NotificationType.STUDENT_AT_RISK,
      title: '⚠️ Estudiante en Riesgo',
      message: `El estudiante ${studentData.name} requiere atención: ${studentData.reason}`,
      metadata: {
        studentId: studentData.id,
        courseId: studentData.courseId,
        riskFactors: studentData.riskFactors
      }
    });
  }
}

// Instancia singleton del servicio
export const notificationService = new NotificationService();
export const notificationTriggers = new NotificationTriggers();