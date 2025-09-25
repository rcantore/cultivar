/**
 * API Route: /api/classroom/[courseId]
 * Endpoint para obtener detalles de un curso específico de Google Classroom
 */

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { prisma } from '@/lib/prisma';
import { validateCourseIdParam } from '@/lib/google-classroom/schemas';
import { getCachedCourses, getCachedAssignments } from '@/lib/redis/cache';

interface RouteParams {
  params: {
    courseId: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    // Verificar autenticación
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET
    });

    if (!token || !token.sub) {
      return NextResponse.json(
        { error: 'Unauthorized - No valid session' },
        { status: 401 }
      );
    }

    // Validar parámetros
    const { courseId } = params;

    try {
      validateCourseIdParam({ courseId });
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid courseId parameter' },
        { status: 400 }
      );
    }

    // Buscar el curso en la base de datos
    const course = await prisma.course.findFirst({
      where: {
        OR: [
          { id: courseId },
          { classroomId: courseId }
        ]
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true
          }
        },
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                role: true
              }
            }
          }
        },
        assignments: {
          include: {
            submissions: {
              include: {
                student: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true
                  }
                }
              }
            }
          }
        },
        attendanceRecords: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            }
          }
        }
      }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      );
    }

    // Verificar que el usuario tiene acceso al curso
    const hasAccess = course.teacherId === token.sub ||
      course.enrollments.some(enrollment => enrollment.userId === token.sub);

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied - You are not enrolled in this course' },
        { status: 403 }
      );
    }

    // Calcular estadísticas del curso
    const stats = calculateCourseStats(course);

    // Preparar respuesta
    const courseDetails = {
      id: course.id,
      name: course.name,
      section: course.section,
      description: course.description,
      classroomId: course.classroomId,
      enrollmentCode: course.enrollmentCode,
      teacher: course.teacher,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
      stats,
      enrollments: course.enrollments.map(enrollment => ({
        id: enrollment.id,
        role: enrollment.role,
        user: enrollment.user,
        enrolledAt: enrollment.createdAt
      })),
      assignments: course.assignments.map(assignment => ({
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        dueDate: assignment.dueDate,
        maxPoints: assignment.maxPoints,
        classroomId: assignment.classroomId,
        createdAt: assignment.createdAt,
        submissionStats: {
          total: assignment.submissions.length,
          turnedIn: assignment.submissions.filter(s => s.state === 'TURNED_IN').length,
          late: assignment.submissions.filter(s => s.late).length,
          graded: assignment.submissions.filter(s => s.grade !== null).length
        },
        submissions: assignment.submissions.map(submission => ({
          id: submission.id,
          state: submission.state,
          grade: submission.grade,
          late: submission.late,
          student: submission.student,
          createdAt: submission.createdAt,
          updatedAt: submission.updatedAt
        }))
      })),
      attendanceRecords: course.attendanceRecords.length > 0 ? {
        total: course.attendanceRecords.length,
        present: course.attendanceRecords.filter(r => r.present).length,
        absent: course.attendanceRecords.filter(r => !r.present).length,
        records: course.attendanceRecords.map(record => ({
          id: record.id,
          date: record.date,
          present: record.present,
          student: record.student
        }))
      } : null
    };

    return NextResponse.json(courseDetails);

  } catch (error: any) {
    console.error('Error getting course details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    // Verificar autenticación
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET
    });

    if (!token || !token.sub) {
      return NextResponse.json(
        { error: 'Unauthorized - No valid session' },
        { status: 401 }
      );
    }

    const { courseId } = params;

    // Validar parámetros
    try {
      validateCourseIdParam({ courseId });
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid courseId parameter' },
        { status: 400 }
      );
    }

    // Obtener datos del cuerpo de la petición
    const body = await request.json();
    const { name, section, description } = body;

    // Buscar el curso y verificar permisos
    const course = await prisma.course.findFirst({
      where: {
        OR: [
          { id: courseId },
          { classroomId: courseId }
        ]
      }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      );
    }

    // Solo el profesor puede editar el curso
    if (course.teacherId !== token.sub) {
      return NextResponse.json(
        { error: 'Access denied - Only the course teacher can edit' },
        { status: 403 }
      );
    }

    // Actualizar el curso
    const updatedCourse = await prisma.course.update({
      where: { id: course.id },
      data: {
        ...(name && { name }),
        ...(section && { section }),
        ...(description !== undefined && { description }),
        updatedAt: new Date()
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Course updated successfully',
      course: updatedCourse
    });

  } catch (error: any) {
    console.error('Error updating course:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Función auxiliar para calcular estadísticas del curso
function calculateCourseStats(course: any) {
  const totalStudents = course.enrollments.filter(
    (e: any) => e.role === 'STUDENT'
  ).length;

  const totalTeachers = course.enrollments.filter(
    (e: any) => e.role === 'TEACHER'
  ).length;

  const totalAssignments = course.assignments.length;

  const totalSubmissions = course.assignments.reduce(
    (total: number, assignment: any) => total + assignment.submissions.length,
    0
  );

  const completedSubmissions = course.assignments.reduce(
    (total: number, assignment: any) =>
      total + assignment.submissions.filter((s: any) => s.state === 'TURNED_IN').length,
    0
  );

  const lateSubmissions = course.assignments.reduce(
    (total: number, assignment: any) =>
      total + assignment.submissions.filter((s: any) => s.late).length,
    0
  );

  const gradedSubmissions = course.assignments.reduce(
    (total: number, assignment: any) =>
      total + assignment.submissions.filter((s: any) => s.grade !== null).length,
    0
  );

  const averageGrade = course.assignments.reduce((acc: number, assignment: any) => {
    const gradedSubmissionsForAssignment = assignment.submissions.filter(
      (s: any) => s.grade !== null
    );

    if (gradedSubmissionsForAssignment.length === 0) return acc;

    const assignmentAverage = gradedSubmissionsForAssignment.reduce(
      (sum: number, s: any) => sum + s.grade,
      0
    ) / gradedSubmissionsForAssignment.length;

    return acc + assignmentAverage;
  }, 0) / (totalAssignments || 1);

  return {
    totalStudents,
    totalTeachers,
    totalAssignments,
    totalSubmissions,
    completedSubmissions,
    lateSubmissions,
    gradedSubmissions,
    completionRate: totalSubmissions > 0 ? (completedSubmissions / totalSubmissions) * 100 : 0,
    lateSubmissionRate: totalSubmissions > 0 ? (lateSubmissions / totalSubmissions) * 100 : 0,
    gradingProgress: totalSubmissions > 0 ? (gradedSubmissions / totalSubmissions) * 100 : 0,
    averageGrade: isNaN(averageGrade) ? null : Math.round(averageGrade * 100) / 100
  };
}