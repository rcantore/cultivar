/**
 * API Route: /api/sync/assignments
 * Endpoint para sincronizar tareas de Google Classroom
 */

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { syncAssignments } from '@/lib/google-classroom/sync';
import { ClassroomClientConfig } from '@/lib/google-classroom/client';
import { validateSyncOptions, validateCourseIdParam } from '@/lib/google-classroom/schemas';
import { setSyncStatus } from '@/lib/redis/cache';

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

    // Validar datos de entrada
    const body = await request.json().catch(() => ({}));
    const options = validateSyncOptions(body);

    // Obtener courseId de query params si está presente
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');

    // Validar courseId si se proporciona
    if (courseId) {
      try {
        validateCourseIdParam({ courseId });
      } catch (error) {
        return NextResponse.json(
          { error: 'Invalid courseId parameter' },
          { status: 400 }
        );
      }
    }

    // Configurar cliente de Google Classroom
    const config: ClassroomClientConfig = {
      accessToken: token.access_token as string,
      refreshToken: token.refresh_token as string,
      tokenType: token.token_type as string,
      expiryDate: token.expires_at ? (token.expires_at as number) * 1000 : undefined,
    };

    console.log(`Starting assignments sync for user ${token.sub}`, {
      courseId,
      options
    });

    // Ejecutar sincronización
    const result = await syncAssignments(config, courseId, options);

    // Guardar estado de sincronización
    await setSyncStatus('assignments', {
      ...result,
      userId: token.sub,
      courseId,
      triggeredBy: 'manual'
    });

    // Retornar resultado
    if (result.success) {
      return NextResponse.json(result, { status: 200 });
    } else {
      return NextResponse.json(result, { status: 207 }); // Multi-status para errores parciales
    }

  } catch (error: any) {
    console.error('Error in assignments sync API:', error);

    const errorResponse = {
      success: false,
      assignmentsProcessed: 0,
      errors: [error.message || 'Unknown error occurred'],
      timestamp: new Date().toISOString()
    };

    // Guardar estado de error
    await setSyncStatus('assignments', {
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

    // Obtener estado de la última sincronización
    const lastSyncStatus = await getSyncStatus('assignments');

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
    console.error('Error getting assignments sync status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Función auxiliar para obtener estado de sync
async function getSyncStatus(type: string) {
  try {
    const { getSyncStatus: getCachedSyncStatus } = await import('@/lib/redis/cache');
    return await getCachedSyncStatus(type);
  } catch (error) {
    console.warn('Could not get sync status from cache:', error);
    return null;
  }
}