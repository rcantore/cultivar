/**
 * Notification Background Jobs
 * Procesador de trabajos de notificaciones en segundo plano
 */

import { notificationQueue } from '@/lib/jobs/queue';
import { notificationService } from '../service';
import { classroomNotificationTriggers } from '../triggers/classroom';
import { NotificationJobData } from '@/lib/jobs/queue';
import { prisma } from '@/lib/prisma';
import { addMinutes, addHours, addDays } from 'date-fns';

// ============================================================================
// TIPOS DE TRABAJOS DE NOTIFICACIÓN
// ============================================================================

export interface NotificationJobData extends Record<string, any> {
  type: string;
  userId?: string;
  courseId?: string;
  metadata?: Record<string, any>;
}

export interface ScheduledNotificationJob {
  notificationId: string;
  scheduledFor: Date;
}

export interface ReminderJob {
  type: 'due_date_reminder' | 'weekly_digest' | 'student_risk_check';
  frequency: 'hourly' | 'daily' | 'weekly';
}

// ============================================================================
// PROCESADOR DE TRABAJOS DE NOTIFICACIÓN
// ============================================================================

class NotificationJobProcessor {
  /**
   * Inicializa los procesadores de trabajos de notificación
   */
  initialize(): void {
    // Procesador principal de notificaciones
    notificationQueue.process('process-notification', this.processNotification.bind(this));

    // Procesador de notificaciones programadas
    notificationQueue.process('scheduled-notification', this.processScheduledNotification.bind(this));

    // Procesador de recordatorios de fechas límite
    notificationQueue.process('due-date-reminders', this.processDueDateReminders.bind(this));

    // Procesador de análisis de estudiantes en riesgo
    notificationQueue.process('student-risk-analysis', this.processStudentRiskAnalysis.bind(this));

    // Procesador de limpieza de notificaciones
    notificationQueue.process('cleanup-notifications', this.processNotificationCleanup.bind(this));

    // Procesador de digest semanal
    notificationQueue.process('weekly-digest', this.processWeeklyDigest.bind(this));

    console.log('Notification job processors initialized');
  }

  /**
   * Programa trabajos recurrentes
   */
  scheduleRecurringJobs(): void {
    // Recordatorios de fechas límite (cada 30 minutos)
    notificationQueue.add('due-date-reminders', {}, {
      repeat: { cron: '*/30 * * * *' },
      removeOnComplete: 10,
      removeOnFail: 5
    });

    // Análisis de estudiantes en riesgo (diario a las 10 AM)
    notificationQueue.add('student-risk-analysis', {}, {
      repeat: { cron: '0 10 * * *' },
      removeOnComplete: 5,
      removeOnFail: 3
    });

    // Limpieza de notificaciones (diario a las 2 AM)
    notificationQueue.add('cleanup-notifications', {}, {
      repeat: { cron: '0 2 * * *' },
      removeOnComplete: 5,
      removeOnFail: 3
    });

    // Digest semanal (domingos a las 8 AM)
    notificationQueue.add('weekly-digest', {}, {
      repeat: { cron: '0 8 * * 0' },
      removeOnComplete: 5,
      removeOnFail: 3
    });

    console.log('Recurring notification jobs scheduled');
  }

  /**
   * Programa una notificación para procesamiento inmediato o futuro
   */
  async scheduleNotificationProcessing(notificationId: string, delay = 0): Promise<void> {
    await notificationQueue.add('process-notification', {
      notificationId
    }, {
      delay,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000
      }
    });
  }

  /**
   * Programa notificaciones basadas en eventos de Classroom
   */
  async scheduleClassroomNotifications(courseId: string, eventType: string): Promise<void> {
    const delay = eventType === 'assignment_created' ? 5 * 60 * 1000 : 0; // 5 min delay for new assignments

    await notificationQueue.add('classroom-event', {
      courseId,
      eventType
    }, {
      delay,
      attempts: 2
    });
  }

  // ============================================================================
  // PROCESADORES DE TRABAJOS
  // ============================================================================

  /**
   * Procesa una notificación individual
   */
  private async processNotification(job: any): Promise<void> {
    const { notificationId } = job.data;

    try {
      await job.progress(10);

      await notificationService.processNotification(notificationId);

      await job.progress(100);

      console.log(`Notification ${notificationId} processed successfully`);

    } catch (error: any) {
      console.error(`Error processing notification ${notificationId}:`, error);
      throw error;
    }
  }

  /**
   * Procesa notificaciones programadas que están listas
   */
  private async processScheduledNotification(job: any): Promise<void> {
    try {
      await job.progress(10);

      const now = new Date();

      // Obtener notificaciones programadas que están listas
      const readyNotifications = await prisma.notification.findMany({
        where: {
          status: 'PENDING',
          scheduledFor: {
            lte: now
          }
        },
        take: 50 // Procesar en lotes
      });

      await job.progress(30);

      let processed = 0;
      for (const notification of readyNotifications) {
        try {
          await notificationService.processNotification(notification.id);
          processed++;
        } catch (error: any) {
          console.error(`Error processing scheduled notification ${notification.id}:`, error);
        }
      }

      await job.progress(100);

      console.log(`Processed ${processed} scheduled notifications`);

    } catch (error: any) {
      console.error('Error processing scheduled notifications:', error);
      throw error;
    }
  }

  /**
   * Procesa recordatorios de fechas límite
   */
  private async processDueDateReminders(job: any): Promise<void> {
    try {
      await job.progress(20);

      await classroomNotificationTriggers.processDueDateReminders();

      await job.progress(100);

      console.log('Due date reminders processed');

    } catch (error: any) {
      console.error('Error processing due date reminders:', error);
      throw error;
    }
  }

  /**
   * Procesa análisis de estudiantes en riesgo
   */
  private async processStudentRiskAnalysis(job: any): Promise<void> {
    try {
      await job.progress(20);

      await classroomNotificationTriggers.processStudentsAtRisk();

      await job.progress(100);

      console.log('Student risk analysis completed');

    } catch (error: any) {
      console.error('Error processing student risk analysis:', error);
      throw error;
    }
  }

  /**
   * Procesa limpieza de notificaciones antiguas
   */
  private async processNotificationCleanup(job: any): Promise<void> {
    try {
      await job.progress(20);

      const cleaned = await notificationService.cleanupOldNotifications();

      // Limpiar logs antiguos también (60 días)
      const logsDeleted = await prisma.notificationLog.deleteMany({
        where: {
          createdAt: {
            lt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
          }
        }
      });

      await job.progress(100);

      console.log(`Cleanup completed: ${cleaned} notifications, ${logsDeleted.count} logs`);

    } catch (error: any) {
      console.error('Error processing notification cleanup:', error);
      throw error;
    }
  }

  /**
   * Procesa digest semanal de usuarios (futuro)
   */
  private async processWeeklyDigest(job: any): Promise<void> {
    try {
      await job.progress(10);

      // Obtener usuarios activos con preferencias de digest habilitadas
      const usersForDigest = await prisma.user.findMany({
        where: {
          notificationPreferences: {
            emailEnabled: true
            // TODO: Agregar campo weeklyDigest cuando se implemente
          }
        },
        include: {
          notificationPreferences: true
        }
      });

      await job.progress(30);

      let processed = 0;
      for (const user of usersForDigest) {
        try {
          // TODO: Implementar generación de digest semanal
          // await this.generateWeeklyDigest(user);
          processed++;
        } catch (error: any) {
          console.error(`Error generating digest for user ${user.id}:`, error);
        }
      }

      await job.progress(100);

      console.log(`Weekly digest processed for ${processed} users`);

    } catch (error: any) {
      console.error('Error processing weekly digest:', error);
      throw error;
    }
  }

  // ============================================================================
  // UTILIDADES
  // ============================================================================

  /**
   * Programa notificación con retraso inteligente según preferencias
   */
  async scheduleNotificationWithPreferences(
    userId: string,
    notificationData: any,
    defaultDelay = 0
  ): Promise<void> {
    try {
      const preferences = await notificationService.getUserPreferences(userId);

      if (!preferences) {
        // Si no hay preferencias, crear la notificación inmediatamente
        await notificationService.createNotification(notificationData);
        return;
      }

      let delay = defaultDelay;

      // Ajustar delay según frecuencia máxima
      switch (preferences.maxFrequency) {
        case 'hourly':
          delay = Math.max(delay, 60 * 60 * 1000); // Mínimo 1 hora
          break;
        case 'daily':
          delay = Math.max(delay, 24 * 60 * 60 * 1000); // Mínimo 24 horas
          break;
      }

      // Verificar horarios de silencio
      if (preferences.quietHours) {
        const now = new Date();
        const scheduledTime = addMinutes(now, delay / (60 * 1000));

        // Si cae en horario de silencio, posponer hasta después
        if (this.isInQuietHours(scheduledTime, preferences.quietHours)) {
          const nextMorning = new Date(scheduledTime);
          const quietEnd = preferences.quietHours.end.split(':');
          nextMorning.setHours(parseInt(quietEnd[0]), parseInt(quietEnd[1]), 0, 0);

          if (nextMorning <= scheduledTime) {
            nextMorning.setDate(nextMorning.getDate() + 1);
          }

          delay = nextMorning.getTime() - now.getTime();
        }
      }

      // Crear notificación con delay calculado
      const notification = await notificationService.createNotification({
        ...notificationData,
        scheduledFor: new Date(Date.now() + delay)
      });

      // Programar procesamiento
      if (delay > 0) {
        await this.scheduleNotificationProcessing(notification.id, delay);
      }

    } catch (error: any) {
      console.error('Error scheduling notification with preferences:', error);
      // Fallback: crear notificación inmediatamente
      await notificationService.createNotification(notificationData);
    }
  }

  /**
   * Verifica si una hora está en el rango de silencio
   */
  private isInQuietHours(time: Date, quietHours: { start: string; end: string }): boolean {
    const timeStr = time.toTimeString().slice(0, 5); // HH:MM
    const { start, end } = quietHours;

    if (start < end) {
      return timeStr >= start && timeStr <= end;
    } else {
      // Cruzar medianoche
      return timeStr >= start || timeStr <= end;
    }
  }

  /**
   * Obtiene estadísticas de la cola de notificaciones
   */
  async getQueueStats(): Promise<any> {
    const stats = await notificationQueue.getJobCounts();

    const recentJobs = await notificationQueue.getJobs(['completed', 'failed'], 0, 10);

    return {
      ...stats,
      recentJobs: recentJobs.map(job => ({
        id: job.id,
        type: job.name,
        status: job.finishedOn ? 'completed' : 'failed',
        processedAt: job.finishedOn || job.failedReason,
        data: job.data
      }))
    };
  }
}

// ============================================================================
// INSTANCIA SINGLETON Y INICIALIZACIÓN
// ============================================================================

export const notificationJobProcessor = new NotificationJobProcessor();

// Auto-inicializar si no estamos en test
if (process.env.NODE_ENV !== 'test') {
  // Delay para dar tiempo a que se inicialice Redis
  setTimeout(() => {
    notificationJobProcessor.initialize();
    notificationJobProcessor.scheduleRecurringJobs();
  }, 5000);
}