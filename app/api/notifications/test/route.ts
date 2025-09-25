/**
 * API Routes - Test Notifications
 * POST /api/notifications/test - Para testing del sistema
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { notificationService, notificationTriggers } from '@/lib/notifications/service';
import { emailService } from '@/lib/notifications/email/service';
import { NotificationType } from '@prisma/client';
import { z } from 'zod';

const TestNotificationSchema = z.object({
  type: z.enum(['email', 'notification', 'all']),
  notificationType: z.nativeEnum(NotificationType).optional(),
  testEmail: z.string().email().optional()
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
    const validatedData = TestNotificationSchema.parse(body);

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

    const results: any[] = [];

    // Test de email directo
    if (validatedData.type === 'email' || validatedData.type === 'all') {
      try {
        const testEmail = validatedData.testEmail || user.email;
        await emailService.sendTestEmail(testEmail);
        results.push({
          type: 'email',
          status: 'success',
          message: `Test email sent to ${testEmail}`
        });
      } catch (error: any) {
        results.push({
          type: 'email',
          status: 'error',
          message: error.message
        });
      }
    }

    // Test de notificación completa
    if (validatedData.type === 'notification' || validatedData.type === 'all') {
      try {
        const notType = validatedData.notificationType || NotificationType.SYNC_COMPLETED;

        const testNotification = await notificationService.createNotification({
          userId: user.id,
          type: notType,
          title: 'Notificación de Prueba',
          message: 'Esta es una notificación de prueba del sistema Cultivar Dashboard.',
          metadata: {
            test: true,
            timestamp: new Date().toISOString()
          }
        });

        results.push({
          type: 'notification',
          status: 'success',
          message: 'Test notification created and processed',
          notificationId: testNotification.id
        });
      } catch (error: any) {
        results.push({
          type: 'notification',
          status: 'error',
          message: error.message
        });
      }
    }

    // Test de triggers específicos
    if (validatedData.type === 'all') {
      try {
        // Test de nueva tarea
        await notificationTriggers.onNewAssignment(user.id, {
          id: 'test-assignment',
          title: 'Tarea de Prueba',
          courseId: 'test-course',
          courseName: 'Curso de Prueba',
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 días
        });

        results.push({
          type: 'trigger-assignment',
          status: 'success',
          message: 'Assignment notification trigger tested'
        });

        // Test de fecha límite próxima
        await notificationTriggers.onDueDateApproaching(user.id, {
          id: 'test-assignment-due',
          title: 'Tarea Próxima a Vencer',
          courseId: 'test-course',
          courseName: 'Curso de Prueba',
          dueDate: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString() // 4 horas
        }, 4);

        results.push({
          type: 'trigger-due-soon',
          status: 'success',
          message: 'Due date notification trigger tested'
        });

      } catch (error: any) {
        results.push({
          type: 'triggers',
          status: 'error',
          message: error.message
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Test notifications processed',
      results
    });

  } catch (error: any) {
    console.error('Error in test notifications:', error);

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

// GET endpoint para obtener información de test
export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      data: {
        availableTypes: ['email', 'notification', 'all'],
        notificationTypes: Object.values(NotificationType),
        description: 'Use POST to send test notifications',
        examples: {
          testEmail: {
            type: 'email',
            testEmail: 'test@example.com'
          },
          testNotification: {
            type: 'notification',
            notificationType: 'ASSIGNMENT_CREATED'
          },
          testAll: {
            type: 'all'
          }
        }
      }
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Internal server error', message: error.message },
      { status: 500 }
    );
  }
}