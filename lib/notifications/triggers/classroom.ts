/**
 * Classroom Notification Triggers
 * Disparadores de notificaciones basados en eventos de Google Classroom
 */

import { prisma } from '@/lib/prisma';
import { notificationTriggers, notificationService } from '../service';
import { NotificationType } from '@prisma/client';
import { addHours, differenceInHours, isBefore, parseISO } from 'date-fns';

// ============================================================================
// TRIGGERS PARA EVENTOS DE CLASSROOM
// ============================================================================

export class ClassroomNotificationTriggers {
  /**
   * Procesa notificaciones para nuevas tareas creadas
   */
  async processNewAssignments(courseId: string): Promise<void> {
    try {
      // Obtener tareas creadas en las últimas 24 horas
      const recentAssignments = await prisma.assignment.findMany({
        where: {
          courseId,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
          }
        },
        include: {
          course: {
            include: {
              enrollments: {
                where: {
                  role: 'STUDENT'
                },
                include: {
                  user: true
                }
              }
            }
          }
        }
      });

      for (const assignment of recentAssignments) {
        for (const enrollment of assignment.course.enrollments) {
          // Verificar si ya se envió notificación para esta tarea
          const existingNotification = await prisma.notification.findFirst({
            where: {
              userId: enrollment.user.id,
              type: NotificationType.ASSIGNMENT_CREATED,
              metadata: {
                path: ['assignmentId'],
                equals: assignment.id
              }
            }
          });

          if (!existingNotification) {
            await notificationTriggers.onNewAssignment(enrollment.user.id, {
              id: assignment.id,
              title: assignment.title,
              description: assignment.description,
              courseId: assignment.courseId,
              courseName: assignment.course.name,
              dueDate: assignment.dueDate?.toISOString(),
              maxPoints: assignment.maxPoints
            });
          }
        }
      }

      console.log(`Processed ${recentAssignments.length} new assignments for course ${courseId}`);

    } catch (error: any) {
      console.error(`Error processing new assignments for course ${courseId}:`, error);
    }
  }

  /**
   * Procesa notificaciones para fechas límite próximas
   */
  async processDueDateReminders(): Promise<void> {
    try {
      const now = new Date();

      // Obtener tareas que vencen en 24 horas
      const assignmentsDue24h = await prisma.assignment.findMany({
        where: {
          dueDate: {
            gte: now,
            lte: addHours(now, 24)
          }
        },
        include: {
          course: {
            include: {
              enrollments: {
                where: { role: 'STUDENT' },
                include: { user: true }
              }
            }
          },
          submissions: true
        }
      });

      // Obtener tareas que vencen en 2 horas
      const assignmentsDue2h = await prisma.assignment.findMany({
        where: {
          dueDate: {
            gte: now,
            lte: addHours(now, 2)
          }
        },
        include: {
          course: {
            include: {
              enrollments: {
                where: { role: 'STUDENT' },
                include: { user: true }
              }
            }
          },
          submissions: true
        }
      });

      // Procesar recordatorios de 24 horas
      for (const assignment of assignmentsDue24h) {
        for (const enrollment of assignment.course.enrollments) {
          // Verificar si el estudiante ya entregó
          const hasSubmission = assignment.submissions.some(
            sub => sub.studentId === enrollment.user.id &&
                   sub.state === 'TURNED_IN'
          );

          if (hasSubmission) continue;

          // Verificar si ya se envió recordatorio de 24h
          const existingNotification = await prisma.notification.findFirst({
            where: {
              userId: enrollment.user.id,
              type: NotificationType.ASSIGNMENT_DUE_SOON,
              metadata: {
                path: ['assignmentId'],
                equals: assignment.id
              },
              createdAt: {
                gte: new Date(Date.now() - 25 * 60 * 60 * 1000) // Últimas 25 horas
              }
            }
          });

          if (!existingNotification) {
            const hoursRemaining = differenceInHours(assignment.dueDate!, now);

            await notificationTriggers.onDueDateApproaching(enrollment.user.id, {
              id: assignment.id,
              title: assignment.title,
              courseId: assignment.courseId,
              courseName: assignment.course.name,
              dueDate: assignment.dueDate!.toISOString()
            }, hoursRemaining);
          }
        }
      }

      // Procesar recordatorios urgentes de 2 horas
      for (const assignment of assignmentsDue2h) {
        for (const enrollment of assignment.course.enrollments) {
          // Verificar si el estudiante ya entregó
          const hasSubmission = assignment.submissions.some(
            sub => sub.studentId === enrollment.user.id &&
                   sub.state === 'TURNED_IN'
          );

          if (hasSubmission) continue;

          // Verificar si ya se envió recordatorio urgente
          const existingNotification = await prisma.notification.findFirst({
            where: {
              userId: enrollment.user.id,
              type: NotificationType.ASSIGNMENT_DUE_URGENT,
              metadata: {
                path: ['assignmentId'],
                equals: assignment.id
              },
              createdAt: {
                gte: new Date(Date.now() - 3 * 60 * 60 * 1000) // Últimas 3 horas
              }
            }
          });

          if (!existingNotification) {
            const hoursRemaining = differenceInHours(assignment.dueDate!, now);

            await notificationTriggers.onDueDateApproaching(enrollment.user.id, {
              id: assignment.id,
              title: assignment.title,
              courseId: assignment.courseId,
              courseName: assignment.course.name,
              dueDate: assignment.dueDate!.toISOString()
            }, hoursRemaining);
          }
        }
      }

      console.log(`Processed due date reminders: ${assignmentsDue24h.length} assignments (24h), ${assignmentsDue2h.length} assignments (2h)`);

    } catch (error: any) {
      console.error('Error processing due date reminders:', error);
    }
  }

  /**
   * Procesa notificaciones para nuevas calificaciones
   */
  async processNewGrades(courseId?: string): Promise<void> {
    try {
      const where: any = {
        grade: { not: null },
        updatedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Últimas 24 horas
        }
      };

      if (courseId) {
        where.assignment = { courseId };
      }

      const recentlyGradedSubmissions = await prisma.submission.findMany({
        where,
        include: {
          assignment: {
            include: {
              course: true
            }
          },
          student: true
        }
      });

      for (const submission of recentlyGradedSubmissions) {
        // Verificar si ya se envió notificación para esta calificación
        const existingNotification = await prisma.notification.findFirst({
          where: {
            userId: submission.studentId,
            type: NotificationType.GRADE_PUBLISHED,
            metadata: {
              path: ['assignmentId'],
              equals: submission.assignmentId
            }
          }
        });

        if (!existingNotification) {
          await notificationTriggers.onGradePublished(submission.studentId, {
            assignmentId: submission.assignmentId,
            assignmentTitle: submission.assignment.title,
            grade: submission.grade,
            maxPoints: submission.assignment.maxPoints,
            courseName: submission.assignment.course.name
          });
        }
      }

      console.log(`Processed ${recentlyGradedSubmissions.length} new grades`);

    } catch (error: any) {
      console.error('Error processing new grades:', error);
    }
  }

  /**
   * Detecta y notifica estudiantes en riesgo
   */
  async processStudentsAtRisk(): Promise<void> {
    try {
      // Obtener cursos activos
      const activeCourses = await prisma.course.findMany({
        include: {
          enrollments: {
            where: { role: 'STUDENT' },
            include: { user: true }
          },
          assignments: {
            include: {
              submissions: true
            }
          },
          teacher: true
        }
      });

      for (const course of activeCourses) {
        for (const enrollment of course.enrollments) {
          const riskFactors = await this.analyzeStudentRisk(enrollment.user.id, course.id);

          if (riskFactors.length > 0) {
            // Verificar si ya se envió alerta reciente
            const existingAlert = await prisma.notification.findFirst({
              where: {
                userId: course.teacherId,
                type: NotificationType.STUDENT_AT_RISK,
                metadata: {
                  path: ['studentId'],
                  equals: enrollment.user.id
                },
                createdAt: {
                  gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Última semana
                }
              }
            });

            if (!existingAlert) {
              await notificationTriggers.onStudentAtRisk(course.teacherId, {
                id: enrollment.user.id,
                name: enrollment.user.name || enrollment.user.email,
                courseId: course.id,
                reason: this.formatRiskReason(riskFactors),
                riskFactors
              });
            }
          }
        }
      }

      console.log('Completed student risk analysis');

    } catch (error: any) {
      console.error('Error processing students at risk:', error);
    }
  }

  /**
   * Hook para sincronización completada
   */
  async onSyncCompleted(userId: string, syncResult: any): Promise<void> {
    try {
      // Solo notificar si es sincronización manual y hubo cambios significativos
      if (syncResult.triggeredBy === 'manual' &&
          (syncResult.newAssignments > 0 || syncResult.newGrades > 0)) {

        await notificationService.createNotification({
          userId,
          type: NotificationType.SYNC_COMPLETED,
          title: 'Sincronización Completada',
          message: `Se sincronizaron ${syncResult.newAssignments || 0} nuevas tareas y ${syncResult.newGrades || 0} calificaciones.`,
          metadata: syncResult
        });
      }
    } catch (error: any) {
      console.error('Error in onSyncCompleted hook:', error);
    }
  }

  /**
   * Hook para errores de sincronización
   */
  async onSyncFailed(userId: string, error: any): Promise<void> {
    try {
      await notificationService.createNotification({
        userId,
        type: NotificationType.SYNC_FAILED,
        title: 'Error en Sincronización',
        message: `La sincronización con Google Classroom falló: ${error.message}`,
        metadata: {
          error: error.message,
          timestamp: new Date().toISOString()
        }
      });
    } catch (notifError: any) {
      console.error('Error in onSyncFailed hook:', notifError);
    }
  }

  // ============================================================================
  // MÉTODOS PRIVADOS
  // ============================================================================

  /**
   * Analiza factores de riesgo de un estudiante
   */
  private async analyzeStudentRisk(studentId: string, courseId: string): Promise<string[]> {
    const riskFactors: string[] = [];

    try {
      // Obtener datos del estudiante en el curso
      const [assignments, submissions, attendanceRecords] = await Promise.all([
        prisma.assignment.findMany({
          where: { courseId },
          include: { submissions: { where: { studentId } } }
        }),
        prisma.submission.findMany({
          where: {
            studentId,
            assignment: { courseId }
          },
          include: { assignment: true }
        }),
        prisma.attendanceRecord.findMany({
          where: { studentId, courseId }
        })
      ]);

      // Factor 1: Tareas sin entregar
      const totalAssignments = assignments.length;
      const submittedAssignments = submissions.filter(s => s.state === 'TURNED_IN').length;
      const completionRate = totalAssignments > 0 ? submittedAssignments / totalAssignments : 1;

      if (completionRate < 0.7) {
        riskFactors.push('Baja tasa de entrega de tareas');
      }

      // Factor 2: Entregas tardías
      const lateSubmissions = submissions.filter(s => s.late).length;
      const lateRate = submittedAssignments > 0 ? lateSubmissions / submittedAssignments : 0;

      if (lateRate > 0.3) {
        riskFactors.push('Muchas entregas tardías');
      }

      // Factor 3: Calificaciones bajas
      const gradedSubmissions = submissions.filter(s => s.grade !== null);
      if (gradedSubmissions.length > 0) {
        const avgGrade = gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length;
        const maxPossible = gradedSubmissions.reduce((sum, s) => sum + (s.assignment.maxPoints || 100), 0) / gradedSubmissions.length;
        const gradePercentage = avgGrade / maxPossible;

        if (gradePercentage < 0.6) {
          riskFactors.push('Calificaciones por debajo del promedio');
        }
      }

      // Factor 4: Asistencia (si hay datos)
      if (attendanceRecords.length > 0) {
        const presentCount = attendanceRecords.filter(a => a.present).length;
        const attendanceRate = presentCount / attendanceRecords.length;

        if (attendanceRate < 0.8) {
          riskFactors.push('Baja asistencia a clases');
        }
      }

      // Factor 5: Inactividad reciente
      const lastActivity = submissions
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];

      if (lastActivity) {
        const daysSinceLastActivity = differenceInHours(new Date(), lastActivity.updatedAt) / 24;
        if (daysSinceLastActivity > 14) {
          riskFactors.push('Sin actividad reciente');
        }
      }

    } catch (error: any) {
      console.error(`Error analyzing student risk for ${studentId}:`, error);
    }

    return riskFactors;
  }

  /**
   * Formatea los factores de riesgo en un mensaje legible
   */
  private formatRiskReason(riskFactors: string[]): string {
    if (riskFactors.length === 0) return 'Sin factores de riesgo específicos';

    if (riskFactors.length === 1) {
      return riskFactors[0];
    }

    return `Múltiples factores: ${riskFactors.slice(0, 2).join(' y ')}${riskFactors.length > 2 ? ` y ${riskFactors.length - 2} más` : ''}`;
  }
}

// ============================================================================
// INSTANCIA SINGLETON
// ============================================================================

export const classroomNotificationTriggers = new ClassroomNotificationTriggers();