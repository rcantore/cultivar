/**
 * Redis Caching Service
 * Sistema de caché con fallback a base de datos y estrategias de invalidación
 */

import { getRedisClient, isRedisConnected } from './client';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// ============================================================================
// CONFIGURACIÓN Y CONSTANTES
// ============================================================================

// TTL por defecto (15 minutos)
export const DEFAULT_TTL = 15 * 60; // 900 segundos

// Prefijos para las claves de caché
export const CACHE_PREFIXES = {
  COURSES: 'classroom:courses',
  ENROLLMENTS: 'classroom:enrollments',
  ASSIGNMENTS: 'classroom:assignments',
  SUBMISSIONS: 'classroom:submissions',
  USER_DATA: 'classroom:user',
  SYNC_STATUS: 'sync:status'
} as const;

// Esquemas para validación de datos en caché
const CacheMetadataSchema = z.object({
  timestamp: z.number(),
  ttl: z.number(),
  version: z.string().default('1.0')
});

type CacheMetadata = z.infer<typeof CacheMetadataSchema>;

interface CacheEntry<T = any> {
  data: T;
  metadata: CacheMetadata;
}

interface CacheOptions {
  ttl?: number;
  force?: boolean;
  fallbackToDb?: boolean;
}

// ============================================================================
// FUNCIONES PRINCIPALES DE CACHÉ
// ============================================================================

/**
 * Guarda datos en el caché Redis
 */
export async function setCache<T>(
  key: string,
  data: T,
  options: CacheOptions = {}
): Promise<boolean> {
  const { ttl = DEFAULT_TTL, force = false } = options;

  try {
    if (!isRedisConnected()) {
      console.warn('Redis not available, skipping cache set');
      return false;
    }

    const client = getRedisClient();

    const cacheEntry: CacheEntry<T> = {
      data,
      metadata: {
        timestamp: Date.now(),
        ttl,
        version: '1.0'
      }
    };

    const serializedData = JSON.stringify(cacheEntry);

    if (force) {
      await client.set(key, serializedData, 'EX', ttl);
    } else {
      await client.setex(key, ttl, serializedData);
    }

    return true;
  } catch (error) {
    console.error(`Error setting cache for key ${key}:`, error);
    return false;
  }
}

/**
 * Obtiene datos del caché Redis
 */
export async function getCache<T>(
  key: string,
  options: CacheOptions = {}
): Promise<T | null> {
  const { fallbackToDb = false } = options;

  try {
    if (!isRedisConnected()) {
      console.warn('Redis not available for cache get');
      return null;
    }

    const client = getRedisClient();
    const cachedData = await client.get(key);

    if (!cachedData) {
      return null;
    }

    const cacheEntry: CacheEntry<T> = JSON.parse(cachedData);

    // Validar metadata
    const metadata = CacheMetadataSchema.safeParse(cacheEntry.metadata);
    if (!metadata.success) {
      console.warn(`Invalid cache metadata for key ${key}, removing entry`);
      await deleteCache(key);
      return null;
    }

    // Verificar si ha expirado (doble verificación)
    const now = Date.now();
    const isExpired = now - metadata.data.timestamp > metadata.data.ttl * 1000;

    if (isExpired) {
      await deleteCache(key);
      return null;
    }

    return cacheEntry.data;
  } catch (error) {
    console.error(`Error getting cache for key ${key}:`, error);
    return null;
  }
}

/**
 * Elimina una entrada del caché
 */
export async function deleteCache(key: string): Promise<boolean> {
  try {
    if (!isRedisConnected()) {
      return false;
    }

    const client = getRedisClient();
    const result = await client.del(key);
    return result > 0;
  } catch (error) {
    console.error(`Error deleting cache for key ${key}:`, error);
    return false;
  }
}

/**
 * Elimina múltiples entradas del caché por patrón
 */
export async function deleteCachePattern(pattern: string): Promise<number> {
  try {
    if (!isRedisConnected()) {
      return 0;
    }

    const client = getRedisClient();
    const keys = await client.keys(pattern);

    if (keys.length === 0) {
      return 0;
    }

    const result = await client.del(...keys);
    return result;
  } catch (error) {
    console.error(`Error deleting cache pattern ${pattern}:`, error);
    return 0;
  }
}

/**
 * Verifica si una clave existe en el caché
 */
export async function hasCache(key: string): Promise<boolean> {
  try {
    if (!isRedisConnected()) {
      return false;
    }

    const client = getRedisClient();
    const result = await client.exists(key);
    return result === 1;
  } catch (error) {
    console.error(`Error checking cache existence for key ${key}:`, error);
    return false;
  }
}

// ============================================================================
// FUNCIONES ESPECÍFICAS PARA CLASSROOM
// ============================================================================

/**
 * Obtiene cursos del caché o de la base de datos
 */
export async function getCachedCourses(userId: string, options: CacheOptions = {}) {
  const cacheKey = `${CACHE_PREFIXES.COURSES}:user:${userId}`;

  // Intentar obtener del caché
  let courses = await getCache(cacheKey, options);

  if (courses === null && options.fallbackToDb) {
    // Fallback a la base de datos
    courses = await prisma.course.findMany({
      where: {
        enrollments: {
          some: {
            user: {
              id: userId
            }
          }
        }
      },
      include: {
        teacher: true,
        enrollments: {
          include: {
            user: true
          }
        },
        assignments: true
      }
    });

    // Guardar en caché para próximas consultas
    if (courses) {
      await setCache(cacheKey, courses, { ttl: DEFAULT_TTL });
    }
  }

  return courses;
}

/**
 * Obtiene asignaciones del caché o de la base de datos
 */
export async function getCachedAssignments(courseId: string, options: CacheOptions = {}) {
  const cacheKey = `${CACHE_PREFIXES.ASSIGNMENTS}:course:${courseId}`;

  // Intentar obtener del caché
  let assignments = await getCache(cacheKey, options);

  if (assignments === null && options.fallbackToDb) {
    // Fallback a la base de datos
    assignments = await prisma.assignment.findMany({
      where: {
        courseId: courseId
      },
      include: {
        course: true,
        submissions: {
          include: {
            student: true
          }
        }
      }
    });

    // Guardar en caché
    if (assignments) {
      await setCache(cacheKey, assignments, { ttl: DEFAULT_TTL });
    }
  }

  return assignments;
}

/**
 * Obtiene entregas del caché o de la base de datos
 */
export async function getCachedSubmissions(assignmentId: string, options: CacheOptions = {}) {
  const cacheKey = `${CACHE_PREFIXES.SUBMISSIONS}:assignment:${assignmentId}`;

  // Intentar obtener del caché
  let submissions = await getCache(cacheKey, options);

  if (submissions === null && options.fallbackToDb) {
    // Fallback a la base de datos
    submissions = await prisma.submission.findMany({
      where: {
        assignmentId: assignmentId
      },
      include: {
        student: true,
        assignment: {
          include: {
            course: true
          }
        }
      }
    });

    // Guardar en caché
    if (submissions) {
      await setCache(cacheKey, submissions, { ttl: DEFAULT_TTL });
    }
  }

  return submissions;
}

// ============================================================================
// ESTRATEGIAS DE INVALIDACIÓN
// ============================================================================

/**
 * Invalida el caché relacionado con un usuario específico
 */
export async function invalidateUserCache(userId: string): Promise<void> {
  const patterns = [
    `${CACHE_PREFIXES.COURSES}:user:${userId}`,
    `${CACHE_PREFIXES.USER_DATA}:${userId}:*`
  ];

  for (const pattern of patterns) {
    await deleteCachePattern(pattern);
  }

  console.log(`Invalidated cache for user ${userId}`);
}

/**
 * Invalida el caché relacionado con un curso específico
 */
export async function invalidateCourseCache(courseId: string): Promise<void> {
  const patterns = [
    `${CACHE_PREFIXES.COURSES}:*`,
    `${CACHE_PREFIXES.ENROLLMENTS}:course:${courseId}`,
    `${CACHE_PREFIXES.ASSIGNMENTS}:course:${courseId}`
  ];

  for (const pattern of patterns) {
    await deleteCachePattern(pattern);
  }

  console.log(`Invalidated cache for course ${courseId}`);
}

/**
 * Invalida el caché relacionado con una asignación específica
 */
export async function invalidateAssignmentCache(assignmentId: string): Promise<void> {
  const patterns = [
    `${CACHE_PREFIXES.ASSIGNMENTS}:*`,
    `${CACHE_PREFIXES.SUBMISSIONS}:assignment:${assignmentId}`
  ];

  for (const pattern of patterns) {
    await deleteCachePattern(pattern);
  }

  console.log(`Invalidated cache for assignment ${assignmentId}`);
}

/**
 * Limpia todo el caché relacionado con Classroom
 */
export async function clearClassroomCache(): Promise<void> {
  const patterns = Object.values(CACHE_PREFIXES).map(prefix => `${prefix}:*`);

  for (const pattern of patterns) {
    const deletedCount = await deleteCachePattern(pattern);
    console.log(`Deleted ${deletedCount} cache entries for pattern ${pattern}`);
  }

  console.log('Cleared all Classroom cache');
}

/**
 * Guarda el estado de sincronización en el caché
 */
export async function setSyncStatus(type: string, status: any): Promise<void> {
  const cacheKey = `${CACHE_PREFIXES.SYNC_STATUS}:${type}`;
  await setCache(cacheKey, status, { ttl: 3600 }); // 1 hora
}

/**
 * Obtiene el estado de sincronización del caché
 */
export async function getSyncStatus(type: string): Promise<any> {
  const cacheKey = `${CACHE_PREFIXES.SYNC_STATUS}:${type}`;
  return await getCache(cacheKey);
}

// ============================================================================
// UTILIDADES DE ESTADÍSTICAS
// ============================================================================

/**
 * Obtiene estadísticas del caché
 */
export async function getCacheStats(): Promise<{
  isConnected: boolean;
  totalKeys: number;
  classroomKeys: number;
  memoryUsage?: string;
}> {
  try {
    if (!isRedisConnected()) {
      return {
        isConnected: false,
        totalKeys: 0,
        classroomKeys: 0
      };
    }

    const client = getRedisClient();

    // Obtener número total de claves
    const totalKeys = await client.dbsize();

    // Obtener claves relacionadas con Classroom
    const classroomPatterns = Object.values(CACHE_PREFIXES).map(prefix => `${prefix}:*`);
    let classroomKeys = 0;

    for (const pattern of classroomPatterns) {
      const keys = await client.keys(pattern);
      classroomKeys += keys.length;
    }

    // Obtener información de memoria (si está disponible)
    let memoryUsage: string | undefined;
    try {
      const info = await client.info('memory');
      const memoryMatch = info.match(/used_memory_human:(.+)/);
      memoryUsage = memoryMatch?.[1]?.trim();
    } catch (error) {
      console.warn('Could not get memory usage info');
    }

    return {
      isConnected: true,
      totalKeys,
      classroomKeys,
      memoryUsage
    };

  } catch (error) {
    console.error('Error getting cache stats:', error);
    return {
      isConnected: false,
      totalKeys: 0,
      classroomKeys: 0
    };
  }
}