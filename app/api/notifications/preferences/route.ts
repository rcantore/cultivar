/**
 * API Routes - Notification Preferences
 * GET/PUT /api/notifications/preferences
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { notificationService } from '@/lib/notifications/service';
import { z } from 'zod';

const PreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  assignments: z.boolean().optional(),
  grades: z.boolean().optional(),
  reminders: z.boolean().optional(),
  scheduleChanges: z.boolean().optional(),
  riskAlerts: z.boolean().optional(),
  quietHours: z.object({
    start: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/), // HH:MM format
    end: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
  }).optional(),
  maxFrequency: z.enum(['immediate', 'hourly', 'daily']).optional()
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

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

    // Obtener preferencias
    const preferences = await notificationService.getUserPreferences(user.id);

    if (!preferences) {
      // Crear preferencias por defecto
      await notificationService.updateUserPreferences(user.id, {});
      const newPreferences = await notificationService.getUserPreferences(user.id);

      return NextResponse.json({
        success: true,
        data: newPreferences
      });
    }

    return NextResponse.json({
      success: true,
      data: preferences
    });

  } catch (error: any) {
    console.error('Error fetching notification preferences:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = PreferencesSchema.parse(body);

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

    // Actualizar preferencias
    await notificationService.updateUserPreferences(user.id, validatedData);

    // Obtener las preferencias actualizadas
    const updatedPreferences = await notificationService.getUserPreferences(user.id);

    return NextResponse.json({
      success: true,
      message: 'Preferences updated successfully',
      data: updatedPreferences
    });

  } catch (error: any) {
    console.error('Error updating notification preferences:', error);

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