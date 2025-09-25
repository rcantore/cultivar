/**
 * API Routes - Mark Notifications as Read
 * POST /api/notifications/mark-read
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { notificationService } from '@/lib/notifications/service';
import { z } from 'zod';

const MarkReadSchema = z.object({
  notificationIds: z.array(z.string()).optional(),
  notificationId: z.string().optional(),
  markAll: z.boolean().optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = MarkReadSchema.parse(body);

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

    // Marcar como leídas según el tipo de request
    if (validatedData.markAll) {
      // Marcar todas las notificaciones del usuario como leídas
      await prisma.notification.updateMany({
        where: {
          userId: user.id,
          status: { not: 'READ' }
        },
        data: {
          status: 'READ',
          readAt: new Date()
        }
      });

      return NextResponse.json({
        success: true,
        message: 'All notifications marked as read'
      });

    } else if (validatedData.notificationId) {
      // Marcar una sola notificación
      await notificationService.markAsRead(validatedData.notificationId);

      return NextResponse.json({
        success: true,
        message: 'Notification marked as read'
      });

    } else if (validatedData.notificationIds && validatedData.notificationIds.length > 0) {
      // Marcar múltiples notificaciones
      await notificationService.markManyAsRead(validatedData.notificationIds);

      return NextResponse.json({
        success: true,
        message: `${validatedData.notificationIds.length} notifications marked as read`
      });

    } else {
      return NextResponse.json(
        { error: 'No notifications specified to mark as read' },
        { status: 400 }
      );
    }

  } catch (error: any) {
    console.error('Error marking notifications as read:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error', message: error.message },
      { status: 500 }
    );
  }
}