/**
 * Transformadores de datos entre Google Classroom y Prisma
 * Convierte datos de la API de Google Classroom al formato esperado por Prisma
 */

import { prisma } from '@/lib/prisma';
import {
  GoogleCourse,
  GoogleTeacher,
  GoogleStudent,
  GoogleCourseWork,
  GoogleSubmission,
  PrismaCourse,
  PrismaEnrollment,
  PrismaAssignment,
  PrismaSubmission
} from './schemas';

// ============================================================================
// TRANSFORMADORES PRINCIPALES
// ============================================================================

/**
 * Convierte un curso de Google Classroom a formato Prisma
 */
export async function transformGoogleCourseToPrisma(
  googleCourse: GoogleCourse,
  ownerId: string
): Promise<PrismaCourse> {
  // Buscar o crear el profesor en la base de datos
  const teacher = await prisma.user.upsert({
    where: { googleId: ownerId },
    update: {
      role: 'TEACHER'
    },
    create: {
      googleId: ownerId,
      email: `${ownerId}@temp.edu`, // Email temporal, se actualizará con datos reales
      role: 'TEACHER',
      name: 'Teacher' // Nombre temporal
    }
  });

  return {
    name: googleCourse.name,
    section: googleCourse.section || null,
    description: googleCourse.description || null,
    teacherId: teacher.id,
    classroomId: googleCourse.id,
    enrollmentCode: googleCourse.enrollmentCode || null,
  };
}

/**
 * Convierte datos de profesor de Google Classroom a formato Prisma
 */
export async function transformGoogleTeacherToPrisma(
  googleTeacher: GoogleTeacher,
  courseId: string
): Promise<PrismaEnrollment> {
  // Buscar o crear el usuario profesor
  const profile = googleTeacher.profile;
  const email = profile?.emailAddress || `${googleTeacher.userId}@temp.edu`;
  const fullName = profile?.name?.fullName ||
                  `${profile?.name?.givenName || ''} ${profile?.name?.familyName || ''}`.trim() ||
                  'Teacher';

  const teacher = await prisma.user.upsert({
    where: { googleId: googleTeacher.userId },
    update: {
      name: fullName,
      email: email,
      role: 'TEACHER',
      image: profile?.photoUrl || null
    },
    create: {
      googleId: googleTeacher.userId,
      email: email,
      name: fullName,
      role: 'TEACHER',
      image: profile?.photoUrl || null,
      emailVerified: new Date()
    }
  });

  return {
    userId: teacher.id,
    courseId: courseId,
    role: 'TEACHER'
  };
}

/**
 * Convierte datos de estudiante de Google Classroom a formato Prisma
 */
export async function transformGoogleStudentToPrisma(
  googleStudent: GoogleStudent,
  courseId: string
): Promise<PrismaEnrollment> {
  // Buscar o crear el usuario estudiante
  const profile = googleStudent.profile;
  const email = profile?.emailAddress || `${googleStudent.userId}@temp.edu`;
  const fullName = profile?.name?.fullName ||
                  `${profile?.name?.givenName || ''} ${profile?.name?.familyName || ''}`.trim() ||
                  'Student';

  const student = await prisma.user.upsert({
    where: { googleId: googleStudent.userId },
    update: {
      name: fullName,
      email: email,
      image: profile?.photoUrl || null
    },
    create: {
      googleId: googleStudent.userId,
      email: email,
      name: fullName,
      role: 'STUDENT',
      image: profile?.photoUrl || null,
      emailVerified: new Date()
    }
  });

  return {
    userId: student.id,
    courseId: courseId,
    role: 'STUDENT'
  };
}

/**
 * Convierte una tarea de Google Classroom a formato Prisma
 */
export function transformGoogleCourseWorkToPrisma(
  googleCourseWork: GoogleCourseWork,
  courseId: string
): PrismaAssignment {
  // Convertir fecha de entrega de Google Classroom a Date
  let dueDate: Date | undefined;
  if (googleCourseWork.dueDate && googleCourseWork.dueTime) {
    const { year, month, day } = googleCourseWork.dueDate;
    const { hours = 0, minutes = 0 } = googleCourseWork.dueTime;

    if (year && month && day) {
      dueDate = new Date(year, month - 1, day, hours, minutes);
    }
  } else if (googleCourseWork.dueDate) {
    const { year, month, day } = googleCourseWork.dueDate;
    if (year && month && day) {
      dueDate = new Date(year, month - 1, day, 23, 59);
    }
  }

  return {
    courseId: courseId,
    title: googleCourseWork.title,
    description: googleCourseWork.description || null,
    dueDate: dueDate,
    maxPoints: googleCourseWork.maxPoints || null,
    classroomId: googleCourseWork.id,
  };
}

/**
 * Convierte una entrega de Google Classroom a formato Prisma
 */
export async function transformGoogleSubmissionToPrisma(
  googleSubmission: GoogleSubmission,
  assignmentId: string
): Promise<PrismaSubmission | null> {
  // Buscar el estudiante por Google ID
  const student = await prisma.user.findUnique({
    where: { googleId: googleSubmission.userId }
  });

  if (!student) {
    console.warn(`Student with Google ID ${googleSubmission.userId} not found`);
    return null;
  }

  // Mapear el estado de Google Classroom a Prisma
  const stateMap = {
    'NEW': 'NEW' as const,
    'CREATED': 'CREATED' as const,
    'TURNED_IN': 'TURNED_IN' as const,
    'RETURNED': 'RETURNED' as const,
    'RECLAIMED_BY_STUDENT': 'RECLAIMED_BY_STUDENT' as const,
  };

  const prismaState = stateMap[googleSubmission.state || 'NEW'];

  return {
    assignmentId: assignmentId,
    studentId: student.id,
    state: prismaState,
    grade: googleSubmission.assignedGrade || googleSubmission.draftGrade || null,
    late: googleSubmission.late || false,
    classroomId: googleSubmission.id,
  };
}

// ============================================================================
// TRANSFORMADORES DE LOTES
// ============================================================================

/**
 * Transforma múltiples cursos de Google Classroom
 */
export async function transformGoogleCoursesToPrisma(
  googleCourses: GoogleCourse[]
): Promise<PrismaCourse[]> {
  const transformedCourses: PrismaCourse[] = [];

  for (const course of googleCourses) {
    try {
      const transformed = await transformGoogleCourseToPrisma(course, course.ownerId);
      transformedCourses.push(transformed);
    } catch (error) {
      console.error(`Error transforming course ${course.id}:`, error);
    }
  }

  return transformedCourses;
}

/**
 * Transforma múltiples profesores de Google Classroom
 */
export async function transformGoogleTeachersToPrisma(
  googleTeachers: GoogleTeacher[],
  courseId: string
): Promise<PrismaEnrollment[]> {
  const transformedEnrollments: PrismaEnrollment[] = [];

  for (const teacher of googleTeachers) {
    try {
      const transformed = await transformGoogleTeacherToPrisma(teacher, courseId);
      transformedEnrollments.push(transformed);
    } catch (error) {
      console.error(`Error transforming teacher ${teacher.userId}:`, error);
    }
  }

  return transformedEnrollments;
}

/**
 * Transforma múltiples estudiantes de Google Classroom
 */
export async function transformGoogleStudentsToPrisma(
  googleStudents: GoogleStudent[],
  courseId: string
): Promise<PrismaEnrollment[]> {
  const transformedEnrollments: PrismaEnrollment[] = [];

  for (const student of googleStudents) {
    try {
      const transformed = await transformGoogleStudentToPrisma(student, courseId);
      transformedEnrollments.push(transformed);
    } catch (error) {
      console.error(`Error transforming student ${student.userId}:`, error);
    }
  }

  return transformedEnrollments;
}

/**
 * Transforma múltiples tareas de Google Classroom
 */
export function transformGoogleCourseWorksToPrisma(
  googleCourseWorks: GoogleCourseWork[],
  courseId: string
): PrismaAssignment[] {
  const transformedAssignments: PrismaAssignment[] = [];

  for (const courseWork of googleCourseWorks) {
    try {
      const transformed = transformGoogleCourseWorkToPrisma(courseWork, courseId);
      transformedAssignments.push(transformed);
    } catch (error) {
      console.error(`Error transforming coursework ${courseWork.id}:`, error);
    }
  }

  return transformedAssignments;
}

/**
 * Transforma múltiples entregas de Google Classroom
 */
export async function transformGoogleSubmissionsToPrisma(
  googleSubmissions: GoogleSubmission[],
  assignmentId: string
): Promise<PrismaSubmission[]> {
  const transformedSubmissions: PrismaSubmission[] = [];

  for (const submission of googleSubmissions) {
    try {
      const transformed = await transformGoogleSubmissionToPrisma(submission, assignmentId);
      if (transformed) {
        transformedSubmissions.push(transformed);
      }
    } catch (error) {
      console.error(`Error transforming submission ${submission.id}:`, error);
    }
  }

  return transformedSubmissions;
}

// ============================================================================
// UTILIDADES DE TRANSFORMACIÓN
// ============================================================================

/**
 * Convierte fecha de Google Classroom a Date de JavaScript
 */
export function transformGoogleDateToPrisma(
  googleDate?: { year?: number; month?: number; day?: number },
  googleTime?: { hours?: number; minutes?: number; seconds?: number }
): Date | undefined {
  if (!googleDate || !googleDate.year || !googleDate.month || !googleDate.day) {
    return undefined;
  }

  const hours = googleTime?.hours || 0;
  const minutes = googleTime?.minutes || 0;
  const seconds = googleTime?.seconds || 0;

  return new Date(
    googleDate.year,
    googleDate.month - 1, // Google usa 1-12, JavaScript usa 0-11
    googleDate.day,
    hours,
    minutes,
    seconds
  );
}

/**
 * Extrae el email de un perfil de Google Classroom
 */
export function extractEmailFromProfile(profile?: any): string {
  if (profile?.emailAddress) {
    return profile.emailAddress;
  }

  // Email temporal si no está disponible
  return `user_${Date.now()}@temp.edu`;
}

/**
 * Extrae el nombre completo de un perfil de Google Classroom
 */
export function extractNameFromProfile(profile?: any): string {
  if (profile?.name?.fullName) {
    return profile.name.fullName;
  }

  const givenName = profile?.name?.givenName || '';
  const familyName = profile?.name?.familyName || '';

  const fullName = `${givenName} ${familyName}`.trim();

  return fullName || 'User';
}

/**
 * Verifica si un curso está activo (no archivado)
 */
export function isCourseActive(course: GoogleCourse): boolean {
  return course.courseState === 'ACTIVE' || !course.courseState;
}

/**
 * Verifica si una tarea está publicada
 */
export function isCourseWorkPublished(courseWork: GoogleCourseWork): boolean {
  return courseWork.state === 'PUBLISHED' || !courseWork.state;
}