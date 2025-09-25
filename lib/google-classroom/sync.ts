/**
 * Funciones de sincronización con Google Classroom API
 * Sincroniza datos entre Google Classroom y la base de datos local
 */

import { prisma } from '@/lib/prisma';
import { createClassroomClient, makeClassroomRequest } from './client';
import {
  transformGoogleCoursesToPrisma,
  transformGoogleTeachersToPrisma,
  transformGoogleStudentsToPrisma,
  transformGoogleCourseWorksToPrisma,
  transformGoogleSubmissionsToPrisma,
  isCourseActive,
  isCourseWorkPublished
} from './transformers';
import {
  validateGoogleCourses,
  validateGoogleTeachers,
  validateGoogleStudents,
  validateGoogleCourseWorks,
  validateGoogleSubmissions,
  SyncCoursesResponse,
  SyncEnrollmentsResponse,
  SyncAssignmentsResponse,
  SyncSubmissionsResponse,
  SyncAllResponse
} from './schemas';
import { ClassroomClientConfig } from './client';

// ============================================================================
// CONFIGURACIÓN Y CONSTANTES
// ============================================================================

interface SyncOptions {
  force?: boolean;
  includeArchived?: boolean;
  batchSize?: number;
}

const DEFAULT_SYNC_OPTIONS: Required<SyncOptions> = {
  force: false,
  includeArchived: false,
  batchSize: 50
};

// ============================================================================
// FUNCIÓN PRINCIPAL: SINCRONIZAR CURSOS
// ============================================================================

/**
 * Sincroniza cursos de Google Classroom con la base de datos
 */
export async function syncCourses(
  config: ClassroomClientConfig,
  options: SyncOptions = {}
): Promise<SyncCoursesResponse> {
  const startTime = Date.now();
  const syncOptions = { ...DEFAULT_SYNC_OPTIONS, ...options };
  const errors: string[] = [];
  let coursesProcessed = 0;

  try {
    console.log('Starting courses synchronization...');

    // Crear cliente de Google Classroom
    const { classroom } = await createClassroomClient(config);

    // Obtener cursos desde Google Classroom
    const coursesResponse = await makeClassroomRequest(() =>
      classroom.courses.list({
        pageSize: syncOptions.batchSize,
        courseStates: syncOptions.includeArchived ? ['ACTIVE', 'ARCHIVED'] : ['ACTIVE']
      })
    );

    const googleCourses = coursesResponse.data.courses || [];
    console.log(`Fetched ${googleCourses.length} courses from Google Classroom`);

    // Validar datos
    const validatedCourses = validateGoogleCourses(googleCourses);

    // Filtrar cursos activos si no se incluyen archivados
    const coursesToSync = syncOptions.includeArchived
      ? validatedCourses
      : validatedCourses.filter(isCourseActive);

    // Transformar a formato Prisma
    const prismaCourses = await transformGoogleCoursesToPrisma(coursesToSync);

    // Sincronizar con la base de datos
    for (const course of prismaCourses) {
      try {
        await prisma.course.upsert({
          where: {
            classroomId: course.classroomId
          },
          update: {
            name: course.name,
            section: course.section,
            description: course.description,
            enrollmentCode: course.enrollmentCode,
            updatedAt: new Date()
          },
          create: course
        });

        coursesProcessed++;
        console.log(`Synchronized course: ${course.name}`);

      } catch (error: any) {
        const errorMsg = `Error syncing course ${course.name}: ${error.message}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    const response: SyncCoursesResponse = {
      success: errors.length === 0,
      coursesProcessed,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString()
    };

    console.log(`Courses synchronization completed. Processed: ${coursesProcessed}, Errors: ${errors.length}`);
    return response;

  } catch (error: any) {
    const errorMsg = `Fatal error in courses synchronization: ${error.message}`;
    console.error(errorMsg);
    errors.push(errorMsg);

    return {
      success: false,
      coursesProcessed,
      errors,
      timestamp: new Date().toISOString()
    };
  }
}

// ============================================================================
// FUNCIÓN: SINCRONIZAR INSCRIPCIONES
// ============================================================================

/**
 * Sincroniza inscripciones (profesores y estudiantes) de Google Classroom
 */
export async function syncEnrollments(
  config: ClassroomClientConfig,
  courseId?: string,
  options: SyncOptions = {}
): Promise<SyncEnrollmentsResponse> {
  const startTime = Date.now();
  const syncOptions = { ...DEFAULT_SYNC_OPTIONS, ...options };
  const errors: string[] = [];
  let enrollmentsProcessed = 0;

  try {
    console.log('Starting enrollments synchronization...');

    // Crear cliente de Google Classroom
    const { classroom } = await createClassroomClient(config);

    // Obtener cursos a sincronizar
    let coursesToSync: any[];
    if (courseId) {
      coursesToSync = await prisma.course.findMany({
        where: { classroomId: courseId }
      });
    } else {
      coursesToSync = await prisma.course.findMany({
        select: { id: true, classroomId: true, name: true }
      });
    }

    console.log(`Syncing enrollments for ${coursesToSync.length} courses`);

    // Sincronizar inscripciones por curso
    for (const course of coursesToSync) {
      try {
        // Sincronizar profesores
        const teachersResponse = await makeClassroomRequest(() =>
          classroom.courses.teachers.list({
            courseId: course.classroomId,
            pageSize: syncOptions.batchSize
          })
        );

        const googleTeachers = teachersResponse.data.teachers || [];
        const validatedTeachers = validateGoogleTeachers(googleTeachers);
        const prismaTeacherEnrollments = await transformGoogleTeachersToPrisma(
          validatedTeachers,
          course.id
        );

        // Guardar profesores
        for (const enrollment of prismaTeacherEnrollments) {
          await prisma.enrollment.upsert({
            where: {
              userId_courseId: {
                userId: enrollment.userId,
                courseId: enrollment.courseId
              }
            },
            update: {
              role: enrollment.role,
              updatedAt: new Date()
            },
            create: enrollment
          });
          enrollmentsProcessed++;
        }

        // Sincronizar estudiantes
        const studentsResponse = await makeClassroomRequest(() =>
          classroom.courses.students.list({
            courseId: course.classroomId,
            pageSize: syncOptions.batchSize
          })
        );

        const googleStudents = studentsResponse.data.students || [];
        const validatedStudents = validateGoogleStudents(googleStudents);
        const prismaStudentEnrollments = await transformGoogleStudentsToPrisma(
          validatedStudents,
          course.id
        );

        // Guardar estudiantes
        for (const enrollment of prismaStudentEnrollments) {
          await prisma.enrollment.upsert({
            where: {
              userId_courseId: {
                userId: enrollment.userId,
                courseId: enrollment.courseId
              }
            },
            update: {
              role: enrollment.role,
              updatedAt: new Date()
            },
            create: enrollment
          });
          enrollmentsProcessed++;
        }

        console.log(`Synchronized enrollments for course: ${course.name} (${googleTeachers.length} teachers, ${googleStudents.length} students)`);

      } catch (error: any) {
        const errorMsg = `Error syncing enrollments for course ${course.name}: ${error.message}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    const response: SyncEnrollmentsResponse = {
      success: errors.length === 0,
      enrollmentsProcessed,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString()
    };

    console.log(`Enrollments synchronization completed. Processed: ${enrollmentsProcessed}, Errors: ${errors.length}`);
    return response;

  } catch (error: any) {
    const errorMsg = `Fatal error in enrollments synchronization: ${error.message}`;
    console.error(errorMsg);
    errors.push(errorMsg);

    return {
      success: false,
      enrollmentsProcessed,
      errors,
      timestamp: new Date().toISOString()
    };
  }
}

// ============================================================================
// FUNCIÓN: SINCRONIZAR TAREAS
// ============================================================================

/**
 * Sincroniza tareas/assignments de Google Classroom
 */
export async function syncAssignments(
  config: ClassroomClientConfig,
  courseId?: string,
  options: SyncOptions = {}
): Promise<SyncAssignmentsResponse> {
  const startTime = Date.now();
  const syncOptions = { ...DEFAULT_SYNC_OPTIONS, ...options };
  const errors: string[] = [];
  let assignmentsProcessed = 0;

  try {
    console.log('Starting assignments synchronization...');

    // Crear cliente de Google Classroom
    const { classroom } = await createClassroomClient(config);

    // Obtener cursos a sincronizar
    let coursesToSync: any[];
    if (courseId) {
      coursesToSync = await prisma.course.findMany({
        where: { classroomId: courseId }
      });
    } else {
      coursesToSync = await prisma.course.findMany({
        select: { id: true, classroomId: true, name: true }
      });
    }

    console.log(`Syncing assignments for ${coursesToSync.length} courses`);

    // Sincronizar tareas por curso
    for (const course of coursesToSync) {
      try {
        const courseWorkResponse = await makeClassroomRequest(() =>
          classroom.courses.courseWork.list({
            courseId: course.classroomId,
            pageSize: syncOptions.batchSize,
            courseWorkStates: ['PUBLISHED', 'DRAFT']
          })
        );

        const googleCourseWork = courseWorkResponse.data.courseWork || [];
        const validatedCourseWork = validateGoogleCourseWorks(googleCourseWork);

        // Filtrar solo tareas publicadas si no se fuerza la sincronización
        const courseWorkToSync = syncOptions.force
          ? validatedCourseWork
          : validatedCourseWork.filter(isCourseWorkPublished);

        const prismaAssignments = transformGoogleCourseWorksToPrisma(
          courseWorkToSync,
          course.id
        );

        // Guardar tareas
        for (const assignment of prismaAssignments) {
          await prisma.assignment.upsert({
            where: {
              classroomId: assignment.classroomId
            },
            update: {
              title: assignment.title,
              description: assignment.description,
              dueDate: assignment.dueDate,
              maxPoints: assignment.maxPoints,
              updatedAt: new Date()
            },
            create: assignment
          });
          assignmentsProcessed++;
        }

        console.log(`Synchronized ${prismaAssignments.length} assignments for course: ${course.name}`);

      } catch (error: any) {
        const errorMsg = `Error syncing assignments for course ${course.name}: ${error.message}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    const response: SyncAssignmentsResponse = {
      success: errors.length === 0,
      assignmentsProcessed,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString()
    };

    console.log(`Assignments synchronization completed. Processed: ${assignmentsProcessed}, Errors: ${errors.length}`);
    return response;

  } catch (error: any) {
    const errorMsg = `Fatal error in assignments synchronization: ${error.message}`;
    console.error(errorMsg);
    errors.push(errorMsg);

    return {
      success: false,
      assignmentsProcessed,
      errors,
      timestamp: new Date().toISOString()
    };
  }
}

// ============================================================================
// FUNCIÓN: SINCRONIZAR ENTREGAS
// ============================================================================

/**
 * Sincroniza entregas/submissions de Google Classroom
 */
export async function syncSubmissions(
  config: ClassroomClientConfig,
  courseId?: string,
  assignmentId?: string,
  options: SyncOptions = {}
): Promise<SyncSubmissionsResponse> {
  const startTime = Date.now();
  const syncOptions = { ...DEFAULT_SYNC_OPTIONS, ...options };
  const errors: string[] = [];
  let submissionsProcessed = 0;

  try {
    console.log('Starting submissions synchronization...');

    // Crear cliente de Google Classroom
    const { classroom } = await createClassroomClient(config);

    // Obtener asignaciones a sincronizar
    let assignmentsToSync: any[];

    if (assignmentId) {
      assignmentsToSync = await prisma.assignment.findMany({
        where: { classroomId: assignmentId },
        include: { course: true }
      });
    } else if (courseId) {
      assignmentsToSync = await prisma.assignment.findMany({
        where: { course: { classroomId: courseId } },
        include: { course: true }
      });
    } else {
      assignmentsToSync = await prisma.assignment.findMany({
        include: { course: true }
      });
    }

    console.log(`Syncing submissions for ${assignmentsToSync.length} assignments`);

    // Sincronizar entregas por asignación
    for (const assignment of assignmentsToSync) {
      try {
        const submissionsResponse = await makeClassroomRequest(() =>
          classroom.courses.courseWork.studentSubmissions.list({
            courseId: assignment.course.classroomId,
            courseWorkId: assignment.classroomId,
            pageSize: syncOptions.batchSize
          })
        );

        const googleSubmissions = submissionsResponse.data.studentSubmissions || [];
        const validatedSubmissions = validateGoogleSubmissions(googleSubmissions);
        const prismaSubmissions = await transformGoogleSubmissionsToPrisma(
          validatedSubmissions,
          assignment.id
        );

        // Guardar entregas
        for (const submission of prismaSubmissions) {
          await prisma.submission.upsert({
            where: {
              assignmentId_studentId: {
                assignmentId: submission.assignmentId,
                studentId: submission.studentId
              }
            },
            update: {
              state: submission.state,
              grade: submission.grade,
              late: submission.late,
              updatedAt: new Date()
            },
            create: submission
          });
          submissionsProcessed++;
        }

        console.log(`Synchronized ${prismaSubmissions.length} submissions for assignment: ${assignment.title}`);

      } catch (error: any) {
        const errorMsg = `Error syncing submissions for assignment ${assignment.title}: ${error.message}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    const response: SyncSubmissionsResponse = {
      success: errors.length === 0,
      submissionsProcessed,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString()
    };

    console.log(`Submissions synchronization completed. Processed: ${submissionsProcessed}, Errors: ${errors.length}`);
    return response;

  } catch (error: any) {
    const errorMsg = `Fatal error in submissions synchronization: ${error.message}`;
    console.error(errorMsg);
    errors.push(errorMsg);

    return {
      success: false,
      submissionsProcessed,
      errors,
      timestamp: new Date().toISOString()
    };
  }
}

// ============================================================================
// FUNCIÓN: SINCRONIZACIÓN COMPLETA
// ============================================================================

/**
 * Ejecuta una sincronización completa de todos los datos
 */
export async function syncAll(
  config: ClassroomClientConfig,
  options: SyncOptions = {}
): Promise<SyncAllResponse> {
  const startTime = Date.now();

  console.log('Starting complete synchronization...');

  try {
    // Sincronizar en orden: cursos, inscripciones, tareas, entregas
    const coursesResult = await syncCourses(config, options);
    const enrollmentsResult = await syncEnrollments(config, undefined, options);
    const assignmentsResult = await syncAssignments(config, undefined, options);
    const submissionsResult = await syncSubmissions(config, undefined, undefined, options);

    const endTime = Date.now();
    const totalTime = endTime - startTime;

    const response: SyncAllResponse = {
      success: coursesResult.success && enrollmentsResult.success &&
               assignmentsResult.success && submissionsResult.success,
      courses: coursesResult,
      enrollments: enrollmentsResult,
      assignments: assignmentsResult,
      submissions: submissionsResult,
      totalTime,
      timestamp: new Date().toISOString()
    };

    console.log(`Complete synchronization finished in ${totalTime}ms`);

    // Programar notificaciones basadas en el resultado de la sincronización
    try {
      await scheduleNotificationEvents(response, config);
    } catch (notifyError: any) {
      console.error('Error scheduling notification events:', notifyError);
      // No fallar la sincronización por errores de notificación
    }

    return response;

  } catch (error: any) {
    console.error('Fatal error in complete synchronization:', error);

    // Programar notificación de error
    try {
      await scheduleErrorNotification(error, config);
    } catch (notifyError: any) {
      console.error('Error scheduling error notification:', notifyError);
    }

    throw error;
  }
}

// ============================================================================
// UTILIDADES PARA NOTIFICACIONES
// ============================================================================

/**
 * Programa eventos de notificación basados en resultados de sincronización
 */
async function scheduleNotificationEvents(
  syncResult: SyncAllResponse,
  config: ClassroomClientConfig
): Promise<void> {
  try {
    const { notificationQueue } = await import('@/lib/jobs/queue');

    // Obtener usuario basado en la configuración
    const user = await prisma.user.findFirst({
      where: {
        accounts: {
          some: {
            access_token: config.accessToken
          }
        }
      }
    });

    if (!user) {
      console.warn('User not found for notification scheduling');
      return;
    }

    // Programar notificación de sincronización completada (si es manual)
    if (syncResult.success) {
      await notificationQueue.add('classroom-event', {
        userId: user.id,
        eventType: 'sync_completed',
        syncResult: {
          ...syncResult,
          newAssignments: syncResult.assignments.assignmentsProcessed || 0,
          newGrades: syncResult.submissions.submissionsProcessed || 0,
          triggeredBy: 'manual' // TODO: Pasar este parámetro desde el contexto
        }
      }, {
        delay: 2000 // 2 segundos de delay
      });
    }

    // Programar procesamiento de nuevas tareas si hay cursos actualizados
    if (syncResult.assignments.success && syncResult.assignments.assignmentsProcessed > 0) {
      // Obtener cursos que se sincronizaron
      const courses = await prisma.course.findMany({
        select: { id: true }
      });

      for (const course of courses) {
        await notificationQueue.add('classroom-event', {
          courseId: course.id,
          eventType: 'new_assignments'
        }, {
          delay: 5000 // 5 segundos de delay para dar tiempo a que se complete la sincronización
        });
      }
    }

    // Programar procesamiento de nuevas calificaciones
    if (syncResult.submissions.success && syncResult.submissions.submissionsProcessed > 0) {
      await notificationQueue.add('classroom-event', {
        eventType: 'new_grades'
      }, {
        delay: 7000 // 7 segundos de delay
      });
    }

  } catch (error: any) {
    console.error('Error in scheduleNotificationEvents:', error);
  }
}

/**
 * Programa notificación de error de sincronización
 */
async function scheduleErrorNotification(
  error: Error,
  config: ClassroomClientConfig
): Promise<void> {
  try {
    const { notificationQueue } = await import('@/lib/jobs/queue');

    // Obtener usuario basado en la configuración
    const user = await prisma.user.findFirst({
      where: {
        accounts: {
          some: {
            access_token: config.accessToken
          }
        }
      }
    });

    if (!user) {
      return;
    }

    await notificationQueue.add('classroom-event', {
      userId: user.id,
      eventType: 'sync_failed',
      error: {
        message: error.message,
        name: error.name
      }
    }, {
      delay: 1000
    });

  } catch (notifyError: any) {
    console.error('Error in scheduleErrorNotification:', notifyError);
  }
}