/**
 * API Route: /api/sync/all
 * Endpoint para sincronización completa de Google Classroom
 */

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { syncAll } from '@/lib/google-classroom/sync';
import { ClassroomClientConfig } from '@/lib/google-classroom/client';
import { validateSyncOptions } from '@/lib/google-classroom/schemas';
import { setSyncStatus, clearClassroomCache } from '@/lib/redis/cache';

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticación
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET
    });

    if (!token || !token.access_token) {
      return NextResponse.json(
        { error: 'Unauthorized - No valid session' },
        { status: 401 }
      );
    }

    // Validar opciones de sincronización
    const body = await request.json().catch(() => ({}));
    const options = validateSyncOptions(body);

    // Configurar cliente de Google Classroom
    const config: ClassroomClientConfig = {
      accessToken: token.access_token as string,
      refreshToken: token.refresh_token as string,
      tokenType: token.token_type as string,
      expiryDate: token.expires_at ? (token.expires_at as number) * 1000 : undefined,
    };

    console.log(`Starting complete sync for user ${token.sub} with options:`, options);

    // Limpiar caché antes de la sincronización completa si se fuerza
    if (options.force) {
      console.log('Clearing Classroom cache before complete sync...');
      await clearClassroomCache().catch(error =>
        console.warn('Could not clear cache:', error)
      );
    }

    // Ejecutar sincronización completa
    const result = await syncAll(config, options);

    // Guardar estado de sincronización completa
    await setSyncStatus('all', {
      ...result,
      userId: token.sub,
      triggeredBy: 'manual',
      options
    });

    // Retornar resultado
    if (result.success) {
      return NextResponse.json(result, { status: 200 });
    } else {
      return NextResponse.json(result, { status: 207 }); // Multi-status para errores parciales
    }

  } catch (error: any) {
    console.error('Error in complete sync API:', error);

    const errorResponse = {
      success: false,
      courses: {
        success: false,
        coursesProcessed: 0,
        errors: [error.message],
        timestamp: new Date().toISOString()
      },
      enrollments: {
        success: false,
        enrollmentsProcessed: 0,
        errors: [error.message],
        timestamp: new Date().toISOString()
      },
      assignments: {
        success: false,
        assignmentsProcessed: 0,
        errors: [error.message],
        timestamp: new Date().toISOString()
      },
      submissions: {
        success: false,
        submissionsProcessed: 0,
        errors: [error.message],
        timestamp: new Date().toISOString()
      },
      totalTime: 0,
      timestamp: new Date().toISOString()
    };

    // Guardar estado de error
    await setSyncStatus('all', {
      ...errorResponse,
      triggeredBy: 'manual'
    }).catch(() => {});

    return NextResponse.json(errorResponse, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticación
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET
    });

    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized - No valid session' },
        { status: 401 }
      );
    }

    // Obtener estado de todas las sincronizaciones
    const allStatus = await Promise.allSettled([
      getSyncStatus('all'),
      getSyncStatus('courses'),
      getSyncStatus('assignments'),
      getSyncStatus('enrollments'),
      getSyncStatus('submissions')
    ]);

    const [
      completeSync,
      coursesSync,
      assignmentsSync,
      enrollmentsSync,
      submissionsSync
    ] = allStatus.map(result =>
      result.status === 'fulfilled' ? result.value : null
    );

    // Obtener estadísticas del caché
    const cacheStats = await getCacheStats().catch(() => ({
      isConnected: false,
      totalKeys: 0,
      classroomKeys: 0
    }));

    return NextResponse.json({
      message: 'Synchronization status dashboard',
      completeSync,
      individualSyncs: {
        courses: coursesSync,
        assignments: assignmentsSync,
        enrollments: enrollmentsSync,
        submissions: submissionsSync
      },
      cacheStats,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Error getting sync dashboard:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Funciones auxiliares
async function getSyncStatus(type: string) {
  try {
    const { getSyncStatus: getCachedSyncStatus } = await import('@/lib/redis/cache');
    return await getCachedSyncStatus(type);
  } catch (error) {
    console.warn(`Could not get sync status for ${type}:`, error);
    return null;
  }
}

async function getCacheStats() {
  try {
    const { getCacheStats: getRedisStats } = await import('@/lib/redis/cache');
    return await getRedisStats();
  } catch (error) {
    console.warn('Could not get cache stats:', error);
    return {
      isConnected: false,
      totalKeys: 0,
      classroomKeys: 0
    };
  }
}