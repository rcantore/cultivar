/**
 * API Route: /api/sync/courses
 * Endpoint para sincronizar cursos de Google Classroom
 */

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { syncCourses } from '@/lib/google-classroom/sync';
import { ClassroomClientConfig } from '@/lib/google-classroom/client';
import { validateSyncOptions } from '@/lib/google-classroom/schemas';
import { invalidateCourseCache, setSyncStatus } from '@/lib/redis/cache';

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

    console.log(`Starting courses sync for user ${token.sub} with options:`, options);

    // Ejecutar sincronización
    const result = await syncCourses(config, options);

    // Invalidar caché relacionado con cursos si la sincronización fue exitosa
    if (result.success && options.force) {
      // Invalidar caché de todos los cursos si es forzado
      const patterns = ['classroom:courses:*'];
      for (const pattern of patterns) {
        // Note: Esta función se implementaría en el cache module
        console.log(`Cache pattern ${pattern} should be invalidated`);
      }
    }

    // Guardar estado de sincronización
    await setSyncStatus('courses', {
      ...result,
      userId: token.sub,
      triggeredBy: 'manual'
    });

    // Retornar resultado
    if (result.success) {
      return NextResponse.json(result, { status: 200 });
    } else {
      return NextResponse.json(result, { status: 207 }); // Multi-status para errores parciales
    }

  } catch (error: any) {
    console.error('Error in courses sync API:', error);

    const errorResponse = {
      success: false,
      coursesProcessed: 0,
      errors: [error.message || 'Unknown error occurred'],
      timestamp: new Date().toISOString()
    };

    // Guardar estado de error
    await setSyncStatus('courses', {
      ...errorResponse,
      triggeredBy: 'manual'
    }).catch(() => {}); // Ignorar errores de caché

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

    // Obtener estado de la última sincronización
    const lastSyncStatus = await getSyncStatus('courses');

    if (!lastSyncStatus) {
      return NextResponse.json({
        message: 'No previous synchronization found',
        lastSync: null
      });
    }

    return NextResponse.json({
      message: 'Last synchronization status',
      lastSync: lastSyncStatus
    });

  } catch (error: any) {
    console.error('Error getting courses sync status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Función auxiliar para obtener estado de sync (se mueve aquí para evitar imports circulares)
async function getSyncStatus(type: string) {
  try {
    const { getSyncStatus: getCachedSyncStatus } = await import('@/lib/redis/cache');
    return await getCachedSyncStatus(type);
  } catch (error) {
    console.warn('Could not get sync status from cache:', error);
    return null;
  }
}