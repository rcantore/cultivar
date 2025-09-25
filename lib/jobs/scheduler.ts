/**
 * Cron Job Scheduler
 * Sistema de programación automática de tareas con node-cron
 */

import cron from 'node-cron';
import { prisma } from '@/lib/prisma';
import { scheduleSyncJob, cleanOldJobs, getQueueStats } from './queue';
import { pingRedis } from '@/lib/redis/client';

// ============================================================================
// CONFIGURACIÓN DE CRONS
// ============================================================================

// Configuración de trabajos programados
const CRON_JOBS = {
  // Sincronización completa cada 15 minutos
  FULL_SYNC: {
    schedule: '*/15 * * * *', // Cada 15 minutos
    enabled: process.env.ENABLE_AUTO_SYNC !== 'false',
    name: 'full-sync'
  },

  // Sincronización solo de tareas cada 5 minutos (más frecuente)
  ASSIGNMENTS_SYNC: {
    schedule: '*/5 * * * *', // Cada 5 minutos
    enabled: process.env.ENABLE_ASSIGNMENTS_AUTO_SYNC !== 'false',
    name: 'assignments-sync'
  },

  // Limpieza de trabajos antiguos cada 6 horas
  CLEANUP: {
    schedule: '0 */6 * * *', // Cada 6 horas
    enabled: true,
    name: 'cleanup'
  },

  // Verificación de salud del sistema cada hora
  HEALTH_CHECK: {
    schedule: '0 * * * *', // Cada hora
    enabled: true,
    name: 'health-check'
  },

  // Respaldo de estadísticas de sincronización cada día a las 2 AM
  STATS_BACKUP: {
    schedule: '0 2 * * *', // Diariamente a las 2 AM
    enabled: process.env.ENABLE_STATS_BACKUP !== 'false',
    name: 'stats-backup'
  },

  // Procesamiento de recordatorios de fechas límite cada 30 minutos
  NOTIFICATION_REMINDERS: {
    schedule: '*/30 * * * *', // Cada 30 minutos
    enabled: process.env.ENABLE_NOTIFICATION_REMINDERS !== 'false',
    name: 'notification-reminders'
  },

  // Análisis de estudiantes en riesgo diario a las 10 AM
  STUDENT_RISK_ANALYSIS: {
    schedule: '0 10 * * *', // Diariamente a las 10 AM
    enabled: process.env.ENABLE_STUDENT_RISK_ANALYSIS !== 'false',
    name: 'student-risk-analysis'
  }
} as const;

// ============================================================================
// FUNCIONES DE TRABAJOS PROGRAMADOS
// ============================================================================

/**
 * Ejecuta sincronización completa para todos los usuarios activos
 */
async function executeFullSync(): Promise<void> {
  console.log('Starting scheduled full sync...');

  try {
    // Obtener usuarios que han iniciado sesión recientemente (últimas 48 horas)
    const cutoffDate = new Date(Date.now() - 48 * 60 * 60 * 1000);

    const activeUsers = await prisma.user.findMany({
      where: {
        accounts: {
          some: {
            access_token: {
              not: null
            },
            updatedAt: {
              gte: cutoffDate
            }
          }
        }
      },
      include: {
        accounts: {
          where: {
            provider: 'google',
            access_token: {
              not: null
            }
          },
          orderBy: {
            updatedAt: 'desc'
          },
          take: 1
        }
      }
    });

    console.log(`Found ${activeUsers.length} active users for sync`);

    for (const user of activeUsers) {
      const account = user.accounts[0];

      if (!account || !account.access_token) {
        console.warn(`No valid account found for user ${user.id}`);
        continue;
      }

      try {
        await scheduleSyncJob({
          userId: user.id,
          userEmail: user.email,
          accessToken: account.access_token,
          refreshToken: account.refresh_token || undefined,
          tokenType: account.token_type || undefined,
          expiryDate: account.expires_at ? account.expires_at * 1000 : undefined,
          syncType: 'all',
          options: {
            force: false,
            includeArchived: false,
            batchSize: 25
          },
          triggeredBy: 'cron'
        }, {
          priority: 1, // Prioridad baja para trabajos automáticos
          delay: Math.random() * 30000 // Distribuir en 30 segundos para evitar sobrecarga
        });

        console.log(`Scheduled full sync for user ${user.id} (${user.email})`);

      } catch (error: any) {
        console.error(`Error scheduling sync for user ${user.id}:`, error.message);
      }
    }

    console.log(`Full sync scheduling completed for ${activeUsers.length} users`);

  } catch (error: any) {
    console.error('Error in scheduled full sync:', error);
  }
}

/**
 * Ejecuta sincronización de tareas para usuarios activos
 */
async function executeAssignmentsSync(): Promise<void> {
  console.log('Starting scheduled assignments sync...');

  try {
    // Obtener usuarios que han iniciado sesión recientemente (últimas 24 horas)
    const cutoffDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const activeUsers = await prisma.user.findMany({
      where: {
        accounts: {
          some: {
            access_token: {
              not: null
            },
            updatedAt: {
              gte: cutoffDate
            }
          }
        }
      },
      include: {
        accounts: {
          where: {
            provider: 'google',
            access_token: {
              not: null
            }
          },
          orderBy: {
            updatedAt: 'desc'
          },
          take: 1
        }
      }
    });

    console.log(`Found ${activeUsers.length} active users for assignments sync`);

    for (const user of activeUsers) {
      const account = user.accounts[0];

      if (!account || !account.access_token) continue;

      try {
        await scheduleSyncJob({
          userId: user.id,
          userEmail: user.email,
          accessToken: account.access_token,
          refreshToken: account.refresh_token || undefined,
          tokenType: account.token_type || undefined,
          expiryDate: account.expires_at ? account.expires_at * 1000 : undefined,
          syncType: 'assignments',
          options: {
            force: false,
            batchSize: 50
          },
          triggeredBy: 'cron'
        }, {
          priority: 2, // Prioridad media para tareas
          delay: Math.random() * 15000 // Distribuir en 15 segundos
        });

        console.log(`Scheduled assignments sync for user ${user.id}`);

      } catch (error: any) {
        console.error(`Error scheduling assignments sync for user ${user.id}:`, error.message);
      }
    }

    console.log(`Assignments sync scheduling completed`);

  } catch (error: any) {
    console.error('Error in scheduled assignments sync:', error);
  }
}

/**
 * Ejecuta limpieza de trabajos antiguos y mantenimiento
 */
async function executeCleanup(): Promise<void> {
  console.log('Starting scheduled cleanup...');

  try {
    // Limpiar trabajos de las colas
    await cleanOldJobs();

    // Limpiar sesiones expiradas (más de 30 días)
    const expiredSessionsCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const deletedSessions = await prisma.session.deleteMany({
      where: {
        expires: {
          lt: expiredSessionsCutoff
        }
      }
    });

    console.log(`Deleted ${deletedSessions.count} expired sessions`);

    // Limpiar tokens de verificación antiguos (más de 7 días)
    const expiredTokensCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const deletedTokens = await prisma.verificationToken.deleteMany({
      where: {
        expires: {
          lt: expiredTokensCutoff
        }
      }
    });

    console.log(`Deleted ${deletedTokens.count} expired verification tokens`);

    console.log('Cleanup completed successfully');

  } catch (error: any) {
    console.error('Error in scheduled cleanup:', error);
  }
}

/**
 * Ejecuta verificación de salud del sistema
 */
async function executeHealthCheck(): Promise<void> {
  console.log('Starting system health check...');

  try {
    // Verificar conexión a Redis
    const redisHealthy = await pingRedis();

    // Verificar conexión a base de datos
    let dbHealthy = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbHealthy = true;
    } catch (error) {
      console.error('Database health check failed:', error);
    }

    // Obtener estadísticas de colas
    const queueStats = await getQueueStats();

    // Crear log de salud
    const healthStatus = {
      timestamp: new Date().toISOString(),
      redis: {
        healthy: redisHealthy,
        status: redisHealthy ? 'connected' : 'disconnected'
      },
      database: {
        healthy: dbHealthy,
        status: dbHealthy ? 'connected' : 'disconnected'
      },
      queues: queueStats,
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: process.version
      }
    };

    console.log('System health status:', JSON.stringify(healthStatus, null, 2));

    // Aquí podrías guardar el estado de salud en la base de datos o enviarlo a un servicio de monitoreo

  } catch (error: any) {
    console.error('Error in health check:', error);
  }
}

/**
 * Ejecuta respaldo de estadísticas de sincronización
 */
async function executeStatsBackup(): Promise<void> {
  console.log('Starting stats backup...');

  try {
    // Obtener métricas de sincronización del día anterior
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const endOfYesterday = new Date(yesterday);
    endOfYesterday.setHours(23, 59, 59, 999);

    // Obtener estadísticas de actividad
    const activityStats = await prisma.activityLog.groupBy({
      by: ['action'],
      where: {
        timestamp: {
          gte: yesterday,
          lte: endOfYesterday
        }
      },
      _count: {
        action: true
      }
    });

    // Crear entrada de métricas diarias
    const dailyMetrics = {
      date: yesterday,
      syncActivity: activityStats.filter(stat => stat.action === 'SYNC_CLASSROOM').length,
      totalActivity: activityStats.reduce((sum, stat) => sum + stat._count.action, 0),
      uniqueUsers: await prisma.user.count({
        where: {
          sessions: {
            some: {
              expires: {
                gte: yesterday
              }
            }
          }
        }
      }),
      // Más métricas según sea necesario
    };

    console.log('Daily metrics:', dailyMetrics);

    // Aquí podrías guardar las métricas en una tabla especial o enviarlas a un servicio de analytics

  } catch (error: any) {
    console.error('Error in stats backup:', error);
  }
}

/**
 * Ejecuta procesamiento de recordatorios de notificaciones
 */
async function executeNotificationReminders(): Promise<void> {
  console.log('Starting notification reminders processing...');

  try {
    const { classroomNotificationTriggers } = await import('@/lib/notifications/triggers/classroom');
    await classroomNotificationTriggers.processDueDateReminders();

    console.log('Notification reminders processed successfully');

  } catch (error: any) {
    console.error('Error in notification reminders processing:', error);
  }
}

/**
 * Ejecuta análisis de estudiantes en riesgo
 */
async function executeStudentRiskAnalysis(): Promise<void> {
  console.log('Starting student risk analysis...');

  try {
    const { classroomNotificationTriggers } = await import('@/lib/notifications/triggers/classroom');
    await classroomNotificationTriggers.processStudentsAtRisk();

    console.log('Student risk analysis completed successfully');

  } catch (error: any) {
    console.error('Error in student risk analysis:', error);
  }
}

// ============================================================================
// CONFIGURACIÓN Y INICIO DE CRON JOBS
// ============================================================================

/**
 * Inicia todos los trabajos programados
 */
export function startCronJobs(): void {
  console.log('Starting cron jobs...');

  // Job de sincronización completa
  if (CRON_JOBS.FULL_SYNC.enabled) {
    cron.schedule(CRON_JOBS.FULL_SYNC.schedule, executeFullSync, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Full sync cron job scheduled: ${CRON_JOBS.FULL_SYNC.schedule}`);
  }

  // Job de sincronización de tareas
  if (CRON_JOBS.ASSIGNMENTS_SYNC.enabled) {
    cron.schedule(CRON_JOBS.ASSIGNMENTS_SYNC.schedule, executeAssignmentsSync, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Assignments sync cron job scheduled: ${CRON_JOBS.ASSIGNMENTS_SYNC.schedule}`);
  }

  // Job de limpieza
  if (CRON_JOBS.CLEANUP.enabled) {
    cron.schedule(CRON_JOBS.CLEANUP.schedule, executeCleanup, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Cleanup cron job scheduled: ${CRON_JOBS.CLEANUP.schedule}`);
  }

  // Job de verificación de salud
  if (CRON_JOBS.HEALTH_CHECK.enabled) {
    cron.schedule(CRON_JOBS.HEALTH_CHECK.schedule, executeHealthCheck, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Health check cron job scheduled: ${CRON_JOBS.HEALTH_CHECK.schedule}`);
  }

  // Job de respaldo de estadísticas
  if (CRON_JOBS.STATS_BACKUP.enabled) {
    cron.schedule(CRON_JOBS.STATS_BACKUP.schedule, executeStatsBackup, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Stats backup cron job scheduled: ${CRON_JOBS.STATS_BACKUP.schedule}`);
  }

  // Job de recordatorios de notificaciones
  if (CRON_JOBS.NOTIFICATION_REMINDERS.enabled) {
    cron.schedule(CRON_JOBS.NOTIFICATION_REMINDERS.schedule, executeNotificationReminders, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Notification reminders cron job scheduled: ${CRON_JOBS.NOTIFICATION_REMINDERS.schedule}`);
  }

  // Job de análisis de estudiantes en riesgo
  if (CRON_JOBS.STUDENT_RISK_ANALYSIS.enabled) {
    cron.schedule(CRON_JOBS.STUDENT_RISK_ANALYSIS.schedule, executeStudentRiskAnalysis, {
      scheduled: true,
      timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
    });
    console.log(`✓ Student risk analysis cron job scheduled: ${CRON_JOBS.STUDENT_RISK_ANALYSIS.schedule}`);
  }

  console.log('All cron jobs started successfully');
}

/**
 * Detiene todos los trabajos programados
 */
export function stopCronJobs(): void {
  console.log('Stopping all cron jobs...');
  cron.getTasks().forEach((task) => {
    task.stop();
  });
  console.log('All cron jobs stopped');
}

/**
 * Obtiene el estado de todos los trabajos programados
 */
export function getCronJobsStatus(): Record<string, any> {
  const tasks = cron.getTasks();

  return {
    totalJobs: tasks.size,
    jobs: Object.entries(CRON_JOBS).map(([name, config]) => ({
      name,
      schedule: config.schedule,
      enabled: config.enabled,
      running: tasks.has(config.name)
    })),
    timezone: process.env.TIMEZONE || 'America/Argentina/Buenos_Aires'
  };
}

// ============================================================================
// INICIALIZACIÓN AUTOMÁTICA
// ============================================================================

// Auto-iniciar los cron jobs si no estamos en modo test
if (process.env.NODE_ENV !== 'test' && process.env.DISABLE_CRON !== 'true') {
  // Delay de 30 segundos después del inicio para dar tiempo a que se inicialice todo
  setTimeout(() => {
    startCronJobs();
  }, 30000);
}