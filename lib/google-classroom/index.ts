/**
 * Google Classroom API Integration
 * Punto de entrada principal para todas las funcionalidades de Google Classroom
 */

// Exportar cliente y configuración
export * from './client';

// Exportar funciones de sincronización
export * from './sync';

// Exportar esquemas y validación
export * from './schemas';

// Exportar transformadores
export * from './transformers';

// Exportar manejo de errores
export * from './errors';

// Exportar utilidades
export * from './utils';

// Exportar sistema de caché
export * from '../redis/cache';

// Exportar sistema de trabajos
export * from '../jobs/queue';
export * from '../jobs/scheduler';

// ============================================================================
// FUNCIONES DE CONVENIENCIA
// ============================================================================

import { ClassroomClientConfig, createClassroomClientFromSession } from './client';
import { syncAll } from './sync';
import { validateEnvironment, logClassroomOperation } from './utils';
import { Session } from 'next-auth';

/**
 * Función principal para inicializar Google Classroom
 */
export async function initializeClassroom(): Promise<{
  success: boolean;
  errors: string[];
  warnings: string[];
}> {
  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    // Validar configuración del entorno
    const envValidation = validateEnvironment();

    if (!envValidation.isValid) {
      errors.push(...envValidation.missing.map(key => `Missing environment variable: ${key}`));
    }

    if (envValidation.warnings.length > 0) {
      warnings.push(...envValidation.warnings);
    }

    // Intentar conectar a Redis (opcional)
    try {
      const { isRedisConnected } = await import('../redis/client');
      const redisConnected = await isRedisConnected();

      if (!redisConnected) {
        warnings.push('Redis connection failed - caching will be disabled');
      } else {
        logClassroomOperation('redis_connected', { status: 'success' });
      }
    } catch (error: any) {
      warnings.push(`Redis initialization warning: ${error.message}`);
    }

    // Inicializar sistema de trabajos (opcional)
    try {
      const { startCronJobs } = await import('../jobs/scheduler');

      if (process.env.NODE_ENV !== 'test' && process.env.DISABLE_CRON !== 'true') {
        // Los cron jobs se inician automáticamente, solo logeamos el estado
        logClassroomOperation('cron_jobs_initialized', { status: 'scheduled' });
      }
    } catch (error: any) {
      warnings.push(`Cron jobs initialization warning: ${error.message}`);
    }

    logClassroomOperation('classroom_initialized', {
      status: errors.length === 0 ? 'success' : 'partial',
      errorsCount: errors.length,
      warningsCount: warnings.length
    });

    return {
      success: errors.length === 0,
      errors,
      warnings
    };

  } catch (error: any) {
    errors.push(`Initialization failed: ${error.message}`);
    logClassroomOperation('classroom_initialization_failed', { error: error.message }, 'error');

    return {
      success: false,
      errors,
      warnings
    };
  }
}

/**
 * Función de conveniencia para sincronización rápida desde una sesión
 */
export async function quickSync(
  session: Session,
  options?: {
    syncType?: 'all' | 'courses' | 'assignments' | 'submissions';
    courseId?: string;
    assignmentId?: string;
    force?: boolean;
  }
): Promise<any> {
  const { syncType = 'all', force = false, courseId, assignmentId } = options || {};

  try {
    // Crear cliente desde la sesión
    const clientResult = await createClassroomClientFromSession(session);

    if (!clientResult) {
      throw new Error('Could not create Classroom client from session');
    }

    // Configurar cliente
    const config: ClassroomClientConfig = {
      accessToken: (session as any).account?.access_token,
      refreshToken: (session as any).account?.refresh_token,
      tokenType: (session as any).account?.token_type,
      expiryDate: (session as any).account?.expires_at
        ? (session as any).account.expires_at * 1000
        : undefined
    };

    const syncOptions = { force };

    // Ejecutar sincronización según el tipo
    switch (syncType) {
      case 'all':
        return await syncAll(config, syncOptions);

      case 'courses':
        const { syncCourses } = await import('./sync');
        return await syncCourses(config, syncOptions);

      case 'assignments':
        const { syncAssignments } = await import('./sync');
        return await syncAssignments(config, courseId, syncOptions);

      case 'submissions':
        const { syncSubmissions } = await import('./sync');
        return await syncSubmissions(config, courseId, assignmentId, syncOptions);

      default:
        throw new Error(`Unknown sync type: ${syncType}`);
    }

  } catch (error: any) {
    logClassroomOperation('quick_sync_failed', {
      syncType,
      userId: session.user?.email,
      error: error.message
    }, 'error');

    throw error;
  }
}

/**
 * Función para obtener el estado general del sistema
 */
export async function getSystemStatus(): Promise<{
  classroom: {
    initialized: boolean;
    configValid: boolean;
  };
  cache: {
    connected: boolean;
    stats?: any;
  };
  jobs: {
    active: boolean;
    stats?: any;
  };
  database: {
    connected: boolean;
  };
}> {
  const status = {
    classroom: {
      initialized: false,
      configValid: false
    },
    cache: {
      connected: false,
      stats: undefined
    },
    jobs: {
      active: false,
      stats: undefined
    },
    database: {
      connected: false
    }
  };

  try {
    // Verificar configuración de Classroom
    const envValidation = validateEnvironment();
    status.classroom.configValid = envValidation.isValid;
    status.classroom.initialized = true;

    // Verificar caché
    try {
      const { isRedisConnected, getCacheStats } = await import('../redis/client');
      status.cache.connected = await isRedisConnected();

      if (status.cache.connected) {
        const { getCacheStats: getStats } = await import('../redis/cache');
        status.cache.stats = await getStats();
      }
    } catch (error) {
      // Cache es opcional
    }

    // Verificar trabajos
    try {
      const { getQueueStats } = await import('../jobs/queue');
      status.jobs.stats = await getQueueStats();
      status.jobs.active = true;
    } catch (error) {
      // Jobs son opcionales
    }

    // Verificar base de datos
    try {
      const { prisma } = await import('../prisma');
      await prisma.$queryRaw`SELECT 1`;
      status.database.connected = true;
    } catch (error) {
      // DB es crítica, pero no detenemos el estado general
    }

    return status;

  } catch (error: any) {
    logClassroomOperation('system_status_check_failed', { error: error.message }, 'error');
    return status;
  }
}

// ============================================================================
// CONFIGURACIÓN DE INICIALIZACIÓN AUTOMÁTICA
// ============================================================================

// Auto-inicializar en importación si no estamos en test
if (process.env.NODE_ENV !== 'test' && process.env.AUTO_INIT_CLASSROOM !== 'false') {
  // Delay para permitir que la aplicación se inicialice completamente
  setTimeout(() => {
    initializeClassroom()
      .then(result => {
        if (result.success) {
          console.log('✅ Google Classroom integration initialized successfully');

          if (result.warnings.length > 0) {
            console.warn('⚠️  Warnings during initialization:', result.warnings);
          }
        } else {
          console.error('❌ Google Classroom initialization failed:', result.errors);
        }
      })
      .catch(error => {
        console.error('❌ Critical error during Classroom initialization:', error);
      });
  }, 5000); // 5 segundos de delay
}