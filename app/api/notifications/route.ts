/**
 * API Routes - Notifications
 * GET /api/notifications - Lista paginada de notificaciones
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { notificationService } from '@/lib/notifications/service';
import { NotificationType } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    const typesParam = searchParams.get('types');

    const types = typesParam
      ? typesParam.split(',').filter(type => Object.values(NotificationType).includes(type as NotificationType))
      : undefined;

    // Obtener el usuario actual
    const { prisma } = await import('@/lib/prisma');
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Obtener notificaciones
    const result = await notificationService.getUserNotifications(user.id, {
      page,
      limit,
      unreadOnly,
      types: types as NotificationType[]
    });

    return NextResponse.json({
      success: true,
      data: result
    });

  } catch (error: any) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: error.message },
      { status: 500 }
    );
  }
}