/**
 * Job Queue System
 * Sistema de colas con Bull para procesamiento de tareas en segundo plano
 */

import Bull from 'bull';
import { getRedisClient } from '@/lib/redis/client';
import { syncAll, syncCourses, syncAssignments, syncSubmissions } from '@/lib/google-classroom/sync';
import { ClassroomClientConfig } from '@/lib/google-classroom/client';
import { prisma } from '@/lib/prisma';
import { setSyncStatus } from '@/lib/redis/cache';

// ============================================================================
// CONFIGURACIÓN DE COLAS
// ============================================================================

// Configuración de Redis para Bull
const redisConfig = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0'),
  },
  defaultJobOptions: {
    removeOnComplete: 10, // Mantener solo los últimos 10 trabajos completados
    removeOnFail: 25, // Mantener los últimos 25 trabajos fallidos para debugging
    attempts: 3, // Reintentos automáticos
    backoff: {
      type: 'exponential',
      delay: 2000, // Comenzar con 2 segundos
    },
  },
  settings: {
    stalledInterval: 30 * 1000, // 30 segundos
    maxStalledCount: 1,
  }
};

// ============================================================================
// DEFINICIÓN DE COLAS
// ============================================================================

// Cola para sincronización de Google Classroom
export const classroomSyncQueue = new Bull('classroom-sync', redisConfig);

// Cola para notificaciones
export const notificationQueue = new Bull('notifications', redisConfig);

// Cola para generación de reportes
export const reportsQueue = new Bull('reports', redisConfig);

// ============================================================================
// TIPOS DE TRABAJOS
// ============================================================================

export interface SyncJobData {
  userId: string;
  userEmail: string;
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  expiryDate?: number;
  syncType: 'all' | 'courses' | 'assignments' | 'submissions';
  courseId?: string;
  assignmentId?: string;
  options?: {
    force?: boolean;
    includeArchived?: boolean;
    batchSize?: number;
  };
  triggeredBy: 'cron' | 'manual' | 'webhook';
  scheduledAt: string;
}

export interface NotificationJobData {
  userId: string;
  type: 'sync_completed' | 'sync_failed' | 'assignment_due' | 'grade_posted';
  title: string;
  message: string;
  metadata?: Record<string, any>;
}

export interface ReportJobData {
  userId: string;
  reportType: 'course_summary' | 'student_progress' | 'assignment_analytics';
  courseId?: string;
  dateRange?: {
    start: string;
    end: string;
  };
  format: 'json' | 'csv' | 'pdf';
}

// ============================================================================
// PROCESADORES DE TRABAJOS
// ============================================================================

/**
 * Procesador para trabajos de sincronización de Google Classroom
 */
classroomSyncQueue.process('sync', async (job) => {
  const data: SyncJobData = job.data;

  console.log(`Processing sync job for user ${data.userId}, type: ${data.syncType}`);

  try {
    // Actualizar progreso
    await job.progress(10);

    // Configurar cliente de Google Classroom
    const config: ClassroomClientConfig = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      tokenType: data.tokenType,
      expiryDate: data.expiryDate,
    };

    await job.progress(20);

    let result: any;

    // Ejecutar sincronización según el tipo
    switch (data.syncType) {
      case 'all':
        await job.progress(30);
        result = await syncAll(config, data.options);
        break;

      case 'courses':
        await job.progress(30);
        result = await syncCourses(config, data.options);
        break;

      case 'assignments':
        await job.progress(30);
        result = await syncAssignments(config, data.courseId, data.options);
        break;

      case 'submissions':
        await job.progress(30);
        result = await syncSubmissions(config, data.courseId, data.assignmentId, data.options);
        break;

      default:
        throw new Error(`Unknown sync type: ${data.syncType}`);
    }

    await job.progress(80);

    // Guardar estado de sincronización
    await setSyncStatus(data.syncType, {
      ...result,
      userId: data.userId,
      triggeredBy: data.triggeredBy,
      scheduledAt: data.scheduledAt,
      completedAt: new Date().toISOString()
    });

    await job.progress(90);

    // Programar notificación de éxito si es necesario
    if (data.triggeredBy === 'cron' && result.success) {
      await notificationQueue.add('notification', {
        userId: data.userId,
        type: 'sync_completed',
        title: 'Sincronización Completada',
        message: `La sincronización de ${data.syncType} se completó exitosamente.`,
        metadata: {
          syncType: data.syncType,
          result
        }
      } as NotificationJobData, {
        delay: 1000 // Enviar después de 1 segundo
      });
    }

    await job.progress(100);

    console.log(`Sync job completed for user ${data.userId}, type: ${data.syncType}`, {
      success: result.success,
      errors: result.errors?.length || 0
    });

    return result;

  } catch (error: any) {
    console.error(`Sync job failed for user ${data.userId}:`, error);

    // Programar notificación de error
    await notificationQueue.add('notification', {
      userId: data.userId,
      type: 'sync_failed',
      title: 'Error en Sincronización',
      message: `La sincronización de ${data.syncType} falló: ${error.message}`,
      metadata: {
        syncType: data.syncType,
        error: error.message,
        triggeredBy: data.triggeredBy
      }
    } as NotificationJobData, {
      delay: 1000
    });

    throw error;
  }
});

/**
 * Procesador para trabajos de notificaciones
 */
notificationQueue.process('notification', async (job) => {
  const data: NotificationJobData = job.data;

  console.log(`Processing notification for user ${data.userId}, type: ${data.type}`);

  try {
    // Importar el servicio de notificaciones
    const { notificationService } = await import('@/lib/notifications/service');

    // Crear y procesar la notificación usando el nuevo sistema
    await notificationService.createNotification({
      userId: data.userId,
      type: data.type as any,
      title: data.title,
      message: data.message,
      metadata: data.metadata
    });

    return { success: true };

  } catch (error: any) {
    console.error(`Notification job failed for user ${data.userId}:`, error);
    throw error;
  }
});

/**
 * Procesador para eventos de Classroom que requieren notificaciones
 */
notificationQueue.process('classroom-event', async (job) => {
  const { courseId, eventType, userId } = job.data;

  console.log(`Processing classroom event: ${eventType} for course ${courseId}`);

  try {
    const { classroomNotificationTriggers } = await import('@/lib/notifications/triggers/classroom');

    switch (eventType) {
      case 'new_assignments':
        await classroomNotificationTriggers.processNewAssignments(courseId);
        break;
      case 'new_grades':
        await classroomNotificationTriggers.processNewGrades(courseId);
        break;
      case 'sync_completed':
        if (userId) {
          await classroomNotificationTriggers.onSyncCompleted(userId, job.data.syncResult || {});
        }
        break;
      case 'sync_failed':
        if (userId) {
          await classroomNotificationTriggers.onSyncFailed(userId, job.data.error || new Error('Unknown sync error'));
        }
        break;
      default:
        console.warn(`Unknown classroom event type: ${eventType}`);
    }

    return { success: true };

  } catch (error: any) {
    console.error(`Classroom event processing failed:`, error);
    throw error;
  }
});

/**
 * Procesador para trabajos de reportes
 */
reportsQueue.process('report', async (job) => {
  const data: ReportJobData = job.data;

  console.log(`Processing report for user ${data.userId}, type: ${data.reportType}`);

  try {
    await job.progress(10);

    // Aquí implementarías la generación de reportes
    // Por ejemplo: extraer datos, generar gráficos, crear PDFs, etc.

    await job.progress(50);

    // Simulación de generación de reporte
    const reportData = {
      userId: data.userId,
      reportType: data.reportType,
      courseId: data.courseId,
      dateRange: data.dateRange,
      generatedAt: new Date().toISOString(),
      format: data.format,
      // data: ... datos del reporte
    };

    await job.progress(100);

    console.log(`Report generated for user ${data.userId}`);

    return reportData;

  } catch (error: any) {
    console.error(`Report job failed for user ${data.userId}:`, error);
    throw error;
  }
});

// ============================================================================
// UTILIDADES PARA PROGRAMAR TRABAJOS
// ============================================================================

/**
 * Programa un trabajo de sincronización
 */
export async function scheduleSyncJob(
  data: Omit<SyncJobData, 'scheduledAt'>,
  options?: {
    delay?: number;
    priority?: number;
    attempts?: number;
  }
): Promise<Bull.Job<SyncJobData>> {
  const jobData: SyncJobData = {
    ...data,
    scheduledAt: new Date().toISOString()
  };

  return await classroomSyncQueue.add('sync', jobData, {
    delay: options?.delay || 0,
    priority: options?.priority || 0,
    attempts: options?.attempts || 3,
  });
}

/**
 * Programa un trabajo de notificación
 */
export async function scheduleNotificationJob(
  data: NotificationJobData,
  options?: {
    delay?: number;
    priority?: number;
  }
): Promise<Bull.Job<NotificationJobData>> {
  return await notificationQueue.add('notification', data, {
    delay: options?.delay || 0,
    priority: options?.priority || 0,
  });
}

/**
 * Programa un trabajo de reporte
 */
export async function scheduleReportJob(
  data: ReportJobData,
  options?: {
    delay?: number;
    priority?: number;
  }
): Promise<Bull.Job<ReportJobData>> {
  return await reportsQueue.add('report', data, {
    delay: options?.delay || 0,
    priority: options?.priority || 0,
  });
}

// ============================================================================
// MONITOREO Y ESTADÍSTICAS
// ============================================================================

/**
 * Obtiene estadísticas de las colas
 */
export async function getQueueStats() {
  try {
    const [syncStats, notificationStats, reportStats] = await Promise.all([
      classroomSyncQueue.getJobCounts(),
      notificationQueue.getJobCounts(),
      reportsQueue.getJobCounts(),
    ]);

    return {
      classroomSync: syncStats,
      notifications: notificationStats,
      reports: reportStats,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error getting queue stats:', error);
    return null;
  }
}

/**
 * Limpia trabajos completados y fallidos antiguos
 */
export async function cleanOldJobs(): Promise<void> {
  try {
    await Promise.all([
      classroomSyncQueue.clean(24 * 60 * 60 * 1000, 'completed'), // 24 horas
      classroomSyncQueue.clean(7 * 24 * 60 * 60 * 1000, 'failed'), // 7 días
      notificationQueue.clean(24 * 60 * 60 * 1000, 'completed'),
      notificationQueue.clean(7 * 24 * 60 * 60 * 1000, 'failed'),
      reportsQueue.clean(24 * 60 * 60 * 1000, 'completed'),
      reportsQueue.clean(7 * 24 * 60 * 60 * 1000, 'failed'),
    ]);

    console.log('Old jobs cleaned successfully');
  } catch (error) {
    console.error('Error cleaning old jobs:', error);
  }
}

// ============================================================================
// EVENTOS DE MONITOREO
// ============================================================================

// Eventos para la cola de sincronización
classroomSyncQueue.on('completed', (job) => {
  console.log(`Sync job ${job.id} completed for user ${job.data.userId}`);
});

classroomSyncQueue.on('failed', (job, err) => {
  console.error(`Sync job ${job.id} failed for user ${job.data.userId}:`, err);
});

classroomSyncQueue.on('stalled', (job) => {
  console.warn(`Sync job ${job.id} stalled for user ${job.data.userId}`);
});

// Eventos para la cola de notificaciones
notificationQueue.on('completed', (job) => {
  console.log(`Notification job ${job.id} completed for user ${job.data.userId}`);
});

notificationQueue.on('failed', (job, err) => {
  console.error(`Notification job ${job.id} failed:`, err);
});

// Eventos para la cola de reportes
reportsQueue.on('completed', (job) => {
  console.log(`Report job ${job.id} completed for user ${job.data.userId}`);
});

reportsQueue.on('failed', (job, err) => {
  console.error(`Report job ${job.id} failed:`, err);
});

// Limpieza periódica de trabajos antiguos (cada 6 horas)
setInterval(cleanOldJobs, 6 * 60 * 60 * 1000);