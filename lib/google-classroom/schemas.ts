/**
 * Schemas de validación para la API de Google Classroom
 * Usando Zod para validación de tipos y transformación de datos
 */

import { z } from 'zod';

// ============================================================================
// SCHEMAS PARA DATOS DE GOOGLE CLASSROOM
// ============================================================================

export const GoogleCourseSchema = z.object({
  id: z.string(),
  name: z.string(),
  section: z.string().optional(),
  description: z.string().optional(),
  room: z.string().optional(),
  ownerId: z.string(),
  creationTime: z.string().optional(),
  updateTime: z.string().optional(),
  enrollmentCode: z.string().optional(),
  courseState: z.enum(['ACTIVE', 'ARCHIVED', 'PROVISIONED', 'DECLINED']).optional(),
});

export const GoogleTeacherSchema = z.object({
  courseId: z.string(),
  userId: z.string(),
  profile: z.object({
    id: z.string(),
    name: z.object({
      givenName: z.string().optional(),
      familyName: z.string().optional(),
      fullName: z.string().optional(),
    }).optional(),
    emailAddress: z.string().optional(),
    photoUrl: z.string().optional(),
  }).optional(),
});

export const GoogleStudentSchema = z.object({
  courseId: z.string(),
  userId: z.string(),
  profile: z.object({
    id: z.string(),
    name: z.object({
      givenName: z.string().optional(),
      familyName: z.string().optional(),
      fullName: z.string().optional(),
    }).optional(),
    emailAddress: z.string().optional(),
    photoUrl: z.string().optional(),
  }).optional(),
});

export const GoogleCourseWorkSchema = z.object({
  courseId: z.string(),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  materials: z.array(z.any()).optional(),
  state: z.enum(['PUBLISHED', 'DRAFT', 'DELETED']).optional(),
  alternateLink: z.string().optional(),
  creationTime: z.string().optional(),
  updateTime: z.string().optional(),
  dueDate: z.object({
    year: z.number().optional(),
    month: z.number().optional(),
    day: z.number().optional(),
  }).optional(),
  dueTime: z.object({
    hours: z.number().optional(),
    minutes: z.number().optional(),
    seconds: z.number().optional(),
    nanos: z.number().optional(),
  }).optional(),
  maxPoints: z.number().optional(),
  workType: z.enum(['ASSIGNMENT', 'SHORT_ANSWER_QUESTION', 'MULTIPLE_CHOICE_QUESTION']).optional(),
});

export const GoogleSubmissionSchema = z.object({
  courseId: z.string(),
  courseWorkId: z.string(),
  id: z.string(),
  userId: z.string(),
  creationTime: z.string().optional(),
  updateTime: z.string().optional(),
  state: z.enum(['NEW', 'CREATED', 'TURNED_IN', 'RETURNED', 'RECLAIMED_BY_STUDENT']).optional(),
  late: z.boolean().optional(),
  draftGrade: z.number().optional(),
  assignedGrade: z.number().optional(),
  alternateLink: z.string().optional(),
  courseWorkType: z.enum(['ASSIGNMENT', 'SHORT_ANSWER_QUESTION', 'MULTIPLE_CHOICE_QUESTION']).optional(),
});

// ============================================================================
// SCHEMAS PARA TRANSFORMACIÓN A PRISMA
// ============================================================================

export const PrismaCourseSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  section: z.string().optional(),
  description: z.string().optional(),
  teacherId: z.string(),
  classroomId: z.string(),
  enrollmentCode: z.string().optional(),
});

export const PrismaEnrollmentSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  courseId: z.string(),
  role: z.enum(['STUDENT', 'TEACHER', 'OWNER']),
});

export const PrismaAssignmentSchema = z.object({
  id: z.string().optional(),
  courseId: z.string(),
  title: z.string(),
  description: z.string().optional(),
  dueDate: z.date().optional(),
  maxPoints: z.number().optional(),
  classroomId: z.string(),
});

export const PrismaSubmissionSchema = z.object({
  id: z.string().optional(),
  assignmentId: z.string(),
  studentId: z.string(),
  state: z.enum(['NEW', 'CREATED', 'TURNED_IN', 'RETURNED', 'RECLAIMED_BY_STUDENT']),
  grade: z.number().optional(),
  late: z.boolean(),
  classroomId: z.string(),
});

// ============================================================================
// SCHEMAS PARA API RESPONSES
// ============================================================================

export const SyncCoursesResponseSchema = z.object({
  success: z.boolean(),
  coursesProcessed: z.number(),
  errors: z.array(z.string()).optional(),
  timestamp: z.string(),
});

export const SyncEnrollmentsResponseSchema = z.object({
  success: z.boolean(),
  enrollmentsProcessed: z.number(),
  errors: z.array(z.string()).optional(),
  timestamp: z.string(),
});

export const SyncAssignmentsResponseSchema = z.object({
  success: z.boolean(),
  assignmentsProcessed: z.number(),
  errors: z.array(z.string()).optional(),
  timestamp: z.string(),
});

export const SyncSubmissionsResponseSchema = z.object({
  success: z.boolean(),
  submissionsProcessed: z.number(),
  errors: z.array(z.string()).optional(),
  timestamp: z.string(),
});

export const SyncAllResponseSchema = z.object({
  success: z.boolean(),
  courses: SyncCoursesResponseSchema,
  enrollments: SyncEnrollmentsResponseSchema,
  assignments: SyncAssignmentsResponseSchema,
  submissions: SyncSubmissionsResponseSchema,
  totalTime: z.number(),
  timestamp: z.string(),
});

// ============================================================================
// TIPOS INFERIDOS
// ============================================================================

export type GoogleCourse = z.infer<typeof GoogleCourseSchema>;
export type GoogleTeacher = z.infer<typeof GoogleTeacherSchema>;
export type GoogleStudent = z.infer<typeof GoogleStudentSchema>;
export type GoogleCourseWork = z.infer<typeof GoogleCourseWorkSchema>;
export type GoogleSubmission = z.infer<typeof GoogleSubmissionSchema>;

export type PrismaCourse = z.infer<typeof PrismaCourseSchema>;
export type PrismaEnrollment = z.infer<typeof PrismaEnrollmentSchema>;
export type PrismaAssignment = z.infer<typeof PrismaAssignmentSchema>;
export type PrismaSubmission = z.infer<typeof PrismaSubmissionSchema>;

export type SyncCoursesResponse = z.infer<typeof SyncCoursesResponseSchema>;
export type SyncEnrollmentsResponse = z.infer<typeof SyncEnrollmentsResponseSchema>;
export type SyncAssignmentsResponse = z.infer<typeof SyncAssignmentsResponseSchema>;
export type SyncSubmissionsResponse = z.infer<typeof SyncSubmissionsResponseSchema>;
export type SyncAllResponse = z.infer<typeof SyncAllResponseSchema>;

// ============================================================================
// VALIDADORES DE ENTRADA
// ============================================================================

export const CourseIdParamSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
});

export const SyncOptionsSchema = z.object({
  force: z.boolean().optional().default(false),
  includeArchived: z.boolean().optional().default(false),
  batchSize: z.number().min(1).max(100).optional().default(50),
});

export const CacheOptionsSchema = z.object({
  ttl: z.number().min(60).max(86400).optional().default(900), // 15 minutes default
  invalidateExisting: z.boolean().optional().default(false),
});

// ============================================================================
// UTILIDADES DE VALIDACIÓN
// ============================================================================

/**
 * Valida y transforma datos de Google Classroom
 */
export function validateGoogleCourse(data: unknown): GoogleCourse {
  return GoogleCourseSchema.parse(data);
}

export function validateGoogleTeacher(data: unknown): GoogleTeacher {
  return GoogleTeacherSchema.parse(data);
}

export function validateGoogleStudent(data: unknown): GoogleStudent {
  return GoogleStudentSchema.parse(data);
}

export function validateGoogleCourseWork(data: unknown): GoogleCourseWork {
  return GoogleCourseWorkSchema.parse(data);
}

export function validateGoogleSubmission(data: unknown): GoogleSubmission {
  return GoogleSubmissionSchema.parse(data);
}

/**
 * Valida arrays de datos de Google Classroom
 */
export function validateGoogleCourses(data: unknown[]): GoogleCourse[] {
  return data.map(validateGoogleCourse);
}

export function validateGoogleTeachers(data: unknown[]): GoogleTeacher[] {
  return data.map(validateGoogleTeacher);
}

export function validateGoogleStudents(data: unknown[]): GoogleStudent[] {
  return data.map(validateGoogleStudent);
}

export function validateGoogleCourseWorks(data: unknown[]): GoogleCourseWork[] {
  return data.map(validateGoogleCourseWork);
}

export function validateGoogleSubmissions(data: unknown[]): GoogleSubmission[] {
  return data.map(validateGoogleSubmission);
}

/**
 * Valida parámetros de entrada de APIs
 */
export function validateCourseIdParam(params: unknown) {
  return CourseIdParamSchema.parse(params);
}

export function validateSyncOptions(options: unknown) {
  return SyncOptionsSchema.parse(options);
}

export function validateCacheOptions(options: unknown) {
  return CacheOptionsSchema.parse(options);
}