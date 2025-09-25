/**
 * Utilidades para Google Classroom API
 * Funciones auxiliares, métricas y monitoring
 */

import { prisma } from '@/lib/prisma';
import { ClassroomError, withErrorHandling } from './errors';
import { getCacheStats, isRedisConnected } from '@/lib/redis/client';

// ============================================================================
// MÉTRICAS Y MONITORING
// ============================================================================

export interface ClassroomMetrics {
  timestamp: string;
  sync: {
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    lastSyncTime?: string;
    averageSyncDuration?: number;
  };
  data: {
    totalCourses: number;
    totalEnrollments: number;
    totalAssignments: number;
    totalSubmissions: number;
    activeUsers: number;
  };
  system: {
    cacheConnected: boolean;
    dbConnected: boolean;
    cacheHitRate?: number;
    memoryUsage: NodeJS.MemoryUsage;
    uptime: number;
  };
}

/**
 * Recopila métricas completas del sistema
 */
export async function collectClassroomMetrics(): Promise<ClassroomMetrics> {
  return withErrorHandling(async () => {
    // Métricas de datos
    const [
      totalCourses,
      totalEnrollments,
      totalAssignments,
      totalSubmissions,
      activeUsers
    ] = await Promise.all([
      prisma.course.count(),
      prisma.enrollment.count(),
      prisma.assignment.count(),
      prisma.submission.count(),
      prisma.user.count({
        where: {
          sessions: {
            some: {
              expires: {
                gt: new Date()
              }
            }
          }
        }
      })
    ]);

    // Métricas de sincronización
    const recentSyncs = await prisma.activityLog.findMany({
      where: {
        action: 'SYNC_CLASSROOM',
        timestamp: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Últimas 24 horas
        }
      },
      orderBy: {
        timestamp: 'desc'
      }
    });

    const successfulSyncs = recentSyncs.filter(log =>
      log.metadata &&
      typeof log.metadata === 'object' &&
      'success' in log.metadata &&
      log.metadata.success === true
    );

    // Métricas del sistema
    const cacheConnected = await isRedisConnected();
    const cacheStats = cacheConnected ? await getCacheStats() : null;

    return {
      timestamp: new Date().toISOString(),
      sync: {
        totalSyncs: recentSyncs.length,
        successfulSyncs: successfulSyncs.length,
        failedSyncs: recentSyncs.length - successfulSyncs.length,
        lastSyncTime: recentSyncs[0]?.timestamp.toISOString(),
        averageSyncDuration: calculateAverageDuration(recentSyncs)
      },
      data: {
        totalCourses,
        totalEnrollments,
        totalAssignments,
        totalSubmissions,
        activeUsers
      },
      system: {
        cacheConnected,
        dbConnected: true, // Si llegamos aquí, la DB está conectada
        cacheHitRate: cacheStats ? calculateCacheHitRate(cacheStats) : undefined,
        memoryUsage: process.memoryUsage(),
        uptime: process.uptime()
      }
    };
  }, 'collectClassroomMetrics');
}

/**
 * Calcula la duración promedio de las sincronizaciones
 */
function calculateAverageDuration(syncLogs: any[]): number | undefined {
  const durationsWithTime = syncLogs
    .filter(log =>
      log.metadata &&
      typeof log.metadata === 'object' &&
      'totalTime' in log.metadata &&
      typeof log.metadata.totalTime === 'number'
    )
    .map(log => log.metadata.totalTime);

  if (durationsWithTime.length === 0) return undefined;

  const average = durationsWithTime.reduce((sum, duration) => sum + duration, 0) / durationsWithTime.length;
  return Math.round(average);
}

/**
 * Calcula la tasa de acierto del caché (estimada)
 */
function calculateCacheHitRate(cacheStats: any): number | undefined {
  // Esta es una implementación simplificada
  // En una implementación real, necesitarías métricas más específicas
  if (cacheStats.totalKeys > 0) {
    return Math.min(100, (cacheStats.classroomKeys / cacheStats.totalKeys) * 100);
  }
  return undefined;
}

// ============================================================================
// UTILIDADES DE FECHA Y HORA
// ============================================================================

/**
 * Convierte fecha de Google Classroom a formato ISO
 */
export function googleDateToISO(
  googleDate?: { year?: number; month?: number; day?: number },
  googleTime?: { hours?: number; minutes?: number; seconds?: number }
): string | undefined {
  if (!googleDate || !googleDate.year || !googleDate.month || !googleDate.day) {
    return undefined;
  }

  const date = new Date(
    googleDate.year,
    googleDate.month - 1, // Google usa 1-12, JavaScript usa 0-11
    googleDate.day,
    googleTime?.hours || 0,
    googleTime?.minutes || 0,
    googleTime?.seconds || 0
  );

  return date.toISOString();
}

/**
 * Convierte fecha ISO a formato de Google Classroom
 */
export function isoToGoogleDate(isoDate: string): {
  date: { year: number; month: number; day: number };
  time: { hours: number; minutes: number; seconds: number };
} {
  const date = new Date(isoDate);

  return {
    date: {
      year: date.getFullYear(),
      month: date.getMonth() + 1, // JavaScript usa 0-11, Google usa 1-12
      day: date.getDate()
    },
    time: {
      hours: date.getHours(),
      minutes: date.getMinutes(),
      seconds: date.getSeconds()
    }
  };
}

/**
 * Calcula si una fecha está próxima a vencer
 */
export function isUpcoming(dueDate: Date | string, daysThreshold: number = 3): boolean {
  const due = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  const now = new Date();
  const diffInDays = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

  return diffInDays > 0 && diffInDays <= daysThreshold;
}

/**
 * Calcula si una fecha está vencida
 */
export function isOverdue(dueDate: Date | string): boolean {
  const due = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  const now = new Date();

  return due < now;
}

// ============================================================================
// UTILIDADES DE FORMATO Y VALIDACIÓN
// ============================================================================

/**
 * Valida formato de email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Limpia y normaliza nombres
 */
export function normalizeName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s-']/g, '');
}

/**
 * Genera un ID único para elementos temporales
 */
export function generateTempId(): string {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Valida que un string sea un ID válido de Google Classroom
 */
export function isValidClassroomId(id: string): boolean {
  // Los IDs de Google Classroom suelen ser numéricos o alfanuméricos
  return /^[a-zA-Z0-9_-]+$/.test(id) && id.length > 0;
}

// ============================================================================
// UTILIDADES DE DATOS
// ============================================================================

/**
 * Agrupa elementos por una propiedad específica
 */
export function groupBy<T, K extends keyof T>(
  items: T[],
  key: K
): Record<string, T[]> {
  return items.reduce((groups, item) => {
    const group = String(item[key]);
    if (!groups[group]) {
      groups[group] = [];
    }
    groups[group].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

/**
 * Filtra elementos únicos por una propiedad
 */
export function uniqueBy<T, K extends keyof T>(items: T[], key: K): T[] {
  const seen = new Set();
  return items.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
}

/**
 * Calcula estadísticas básicas de un array de números
 */
export function calculateStats(numbers: number[]): {
  count: number;
  sum: number;
  mean: number;
  min: number;
  max: number;
  median: number;
} | null {
  if (numbers.length === 0) return null;

  const sorted = [...numbers].sort((a, b) => a - b);
  const sum = numbers.reduce((acc, n) => acc + n, 0);

  return {
    count: numbers.length,
    sum,
    mean: sum / numbers.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    median: sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)]
  };
}

// ============================================================================
// UTILIDADES DE LOGGING Y DEBUG
// ============================================================================

/**
 * Logger estructurado para operaciones de Classroom
 */
export function logClassroomOperation(
  operation: string,
  details: Record<string, any>,
  level: 'info' | 'warn' | 'error' = 'info'
): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    component: 'google-classroom',
    operation,
    level,
    ...details
  };

  console[level](`[${level.toUpperCase()}] Classroom:`, JSON.stringify(logEntry, null, 2));
}

/**
 * Crea un hash simple para identificar operaciones similares
 */
export function createOperationHash(operation: string, params: any): string {
  const payload = JSON.stringify({ operation, params });

  // Simple hash function (para uso interno, no criptográficamente seguro)
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    const char = payload.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convertir a 32bit integer
  }

  return Math.abs(hash).toString(36);
}

// ============================================================================
// UTILIDADES DE CONFIGURACIÓN
// ============================================================================

/**
 * Valida que todas las variables de entorno necesarias estén presentes
 */
export function validateEnvironment(): {
  isValid: boolean;
  missing: string[];
  warnings: string[];
} {
  const required = [
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'NEXTAUTH_SECRET',
    'DATABASE_URL'
  ];

  const optional = [
    'REDIS_HOST',
    'REDIS_PORT',
    'REDIS_PASSWORD',
    'GOOGLE_CLOUD_PROJECT_ID'
  ];

  const missing: string[] = [];
  const warnings: string[] = [];

  // Verificar variables requeridas
  for (const key of required) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }

  // Verificar variables opcionales pero recomendadas
  for (const key of optional) {
    if (!process.env[key]) {
      warnings.push(`Optional but recommended: ${key}`);
    }
  }

  return {
    isValid: missing.length === 0,
    missing,
    warnings
  };
}

/**
 * Obtiene la configuración del entorno para Google Classroom
 */
export function getClassroomConfig(): {
  clientId: string;
  clientSecret: string;
  scopes: string[];
  apiTimeout: number;
  rateLimitRpm: number;
  cacheEnabled: boolean;
  cacheTtl: number;
} {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    scopes: [
      'https://www.googleapis.com/auth/classroom.courses.readonly',
      'https://www.googleapis.com/auth/classroom.rosters.readonly',
      'https://www.googleapis.com/auth/classroom.coursework.students.readonly',
      'https://www.googleapis.com/auth/classroom.student-submissions.students.readonly'
    ],
    apiTimeout: parseInt(process.env.GOOGLE_API_TIMEOUT || '10000'),
    rateLimitRpm: parseInt(process.env.RATE_LIMIT_RPM || '100'),
    cacheEnabled: process.env.REDIS_HOST !== undefined,
    cacheTtl: parseInt(process.env.CACHE_TTL || '900') // 15 minutos por defecto
  };
}

// ============================================================================
// UTILIDADES DE TESTING (para desarrollo)
// ============================================================================

/**
 * Genera datos de prueba para desarrollo (solo en modo desarrollo)
 */
export function generateMockData(type: 'course' | 'assignment' | 'submission', count: number = 1): any[] {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Mock data generation not allowed in production');
  }

  const mockData = [];

  for (let i = 0; i < count; i++) {
    switch (type) {
      case 'course':
        mockData.push({
          id: `mock_course_${i}`,
          name: `Mock Course ${i + 1}`,
          section: `Section ${i + 1}`,
          description: `This is a mock course for testing purposes ${i + 1}`,
          ownerId: `mock_teacher_${i}`,
          courseState: 'ACTIVE',
          enrollmentCode: `MOCK${i}`
        });
        break;

      case 'assignment':
        mockData.push({
          id: `mock_assignment_${i}`,
          courseId: 'mock_course_1',
          title: `Mock Assignment ${i + 1}`,
          description: `This is a mock assignment for testing ${i + 1}`,
          state: 'PUBLISHED',
          maxPoints: 100,
          dueDate: {
            year: 2024,
            month: 12,
            day: 15 + i
          },
          dueTime: {
            hours: 23,
            minutes: 59
          }
        });
        break;

      case 'submission':
        mockData.push({
          id: `mock_submission_${i}`,
          courseId: 'mock_course_1',
          courseWorkId: 'mock_assignment_1',
          userId: `mock_student_${i}`,
          state: i % 3 === 0 ? 'TURNED_IN' : 'CREATED',
          late: i % 5 === 0,
          assignedGrade: i % 2 === 0 ? 85 + (i * 2) % 15 : undefined
        });
        break;
    }
  }

  return mockData;
}

/**
 * Utililty para medir tiempo de ejecución
 */
export function measureExecutionTime<T>(operation: () => Promise<T>): Promise<{ result: T; duration: number }> {
  return withErrorHandling(async () => {
    const startTime = Date.now();
    const result = await operation();
    const duration = Date.now() - startTime;

    return { result, duration };
  }, 'measureExecutionTime');
}