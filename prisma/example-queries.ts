// Ejemplos de Queries Básicos para Cultivar Dashboard
// Importar en tu aplicación: import { PrismaClient } from '@prisma/client'

import { PrismaClient, UserRole, SubmissionState, EnrollmentRole } from '@prisma/client'

const prisma = new PrismaClient()

// ================================
// USUARIOS Y AUTENTICACIÓN
// ================================

// Crear usuario
export async function createUser(data: {
  email: string
  name?: string
  image?: string
  googleId?: string
  role?: UserRole
}) {
  return await prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
      image: data.image,
      googleId: data.googleId,
      role: data.role || UserRole.STUDENT,
      notificationPreferences: {
        create: {
          emailEnabled: true,
          inAppEnabled: true
        }
      }
    },
    include: {
      notificationPreferences: true
    }
  })
}

// Buscar usuario por email
export async function findUserByEmail(email: string) {
  return await prisma.user.findUnique({
    where: { email },
    include: {
      accounts: true,
      sessions: true,
      teachingCourses: true,
      enrollments: {
        include: {
          course: true
        }
      }
    }
  })
}

// Buscar usuario por Google ID
export async function findUserByGoogleId(googleId: string) {
  return await prisma.user.findUnique({
    where: { googleId },
    include: {
      notificationPreferences: true
    }
  })
}

// ================================
// CURSOS Y INSCRIPCIONES
// ================================

// Crear curso
export async function createCourse(data: {
  name: string
  section?: string
  description?: string
  teacherId: string
  classroomId: string
  enrollmentCode?: string
}) {
  return await prisma.course.create({
    data,
    include: {
      teacher: true,
      enrollments: {
        include: {
          user: true
        }
      }
    }
  })
}

// Inscribir estudiante en curso
export async function enrollStudent(userId: string, courseId: string, role: EnrollmentRole = EnrollmentRole.STUDENT) {
  return await prisma.enrollment.create({
    data: {
      userId,
      courseId,
      role
    },
    include: {
      user: true,
      course: true
    }
  })
}

// Obtener cursos de un usuario
export async function getUserCourses(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      teachingCourses: {
        include: {
          enrollments: {
            include: {
              user: true
            }
          },
          assignments: {
            include: {
              submissions: true
            }
          }
        }
      },
      enrollments: {
        include: {
          course: {
            include: {
              teacher: true,
              assignments: {
                include: {
                  submissions: {
                    where: {
                      studentId: userId
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  })

  return {
    teachingCourses: user?.teachingCourses || [],
    enrolledCourses: user?.enrollments.map(e => e.course) || []
  }
}

// ================================
// TAREAS Y ENTREGAS
// ================================

// Crear tarea
export async function createAssignment(data: {
  courseId: string
  title: string
  description?: string
  dueDate?: Date
  maxPoints?: number
  classroomId: string
}) {
  return await prisma.assignment.create({
    data,
    include: {
      course: true,
      submissions: true
    }
  })
}

// Crear entrega
export async function createSubmission(data: {
  assignmentId: string
  studentId: string
  state?: SubmissionState
  grade?: number
  late?: boolean
  classroomId: string
}) {
  return await prisma.submission.create({
    data: {
      assignmentId: data.assignmentId,
      studentId: data.studentId,
      state: data.state || SubmissionState.NEW,
      grade: data.grade,
      late: data.late || false,
      classroomId: data.classroomId
    },
    include: {
      assignment: true,
      student: true
    }
  })
}

// Obtener tareas de un curso con entregas
export async function getCourseAssignments(courseId: string) {
  return await prisma.assignment.findMany({
    where: { courseId },
    include: {
      submissions: {
        include: {
          student: true
        }
      }
    },
    orderBy: {
      dueDate: 'asc'
    }
  })
}

// Obtener entregas de un estudiante
export async function getStudentSubmissions(studentId: string) {
  return await prisma.submission.findMany({
    where: { studentId },
    include: {
      assignment: {
        include: {
          course: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  })
}

// ================================
// ASISTENCIA
// ================================

// Registrar asistencia
export async function recordAttendance(data: {
  studentId: string
  courseId: string
  date: Date
  present: boolean
}) {
  return await prisma.attendanceRecord.upsert({
    where: {
      studentId_courseId_date: {
        studentId: data.studentId,
        courseId: data.courseId,
        date: data.date
      }
    },
    update: {
      present: data.present
    },
    create: data,
    include: {
      student: true,
      course: true
    }
  })
}

// Obtener asistencia de un curso por rango de fechas
export async function getCourseAttendance(courseId: string, startDate: Date, endDate: Date) {
  return await prisma.attendanceRecord.findMany({
    where: {
      courseId,
      date: {
        gte: startDate,
        lte: endDate
      }
    },
    include: {
      student: true
    },
    orderBy: [
      { date: 'desc' },
      { student: { name: 'asc' } }
    ]
  })
}

// ================================
// MÉTRICAS Y REPORTES
// ================================

// Obtener estadísticas de un curso
export async function getCourseStats(courseId: string) {
  const [
    totalStudents,
    totalAssignments,
    averageGrade,
    attendanceRate
  ] = await Promise.all([
    // Total de estudiantes
    prisma.enrollment.count({
      where: { courseId, role: EnrollmentRole.STUDENT }
    }),

    // Total de tareas
    prisma.assignment.count({
      where: { courseId }
    }),

    // Promedio de calificaciones
    prisma.submission.aggregate({
      where: {
        assignment: { courseId },
        grade: { not: null }
      },
      _avg: { grade: true }
    }),

    // Tasa de asistencia (últimos 30 días)
    prisma.attendanceRecord.aggregate({
      where: {
        courseId,
        date: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      },
      _avg: { present: true }
    })
  ])

  return {
    totalStudents,
    totalAssignments,
    averageGrade: averageGrade._avg.grade,
    attendanceRate: attendanceRate._avg.present
  }
}

// Obtener estudiantes con bajo rendimiento
export async function getLowPerformingStudents(courseId: string, threshold: number = 0.7) {
  const submissions = await prisma.submission.groupBy({
    by: ['studentId'],
    where: {
      assignment: { courseId },
      grade: { not: null }
    },
    _avg: { grade: true },
    _count: { _all: true },
    having: {
      grade: {
        _avg: {
          lt: threshold
        }
      }
    }
  })

  const studentIds = submissions.map(s => s.studentId)

  return await prisma.user.findMany({
    where: { id: { in: studentIds } },
    include: {
      submissions: {
        where: {
          assignment: { courseId }
        },
        include: {
          assignment: true
        }
      }
    }
  })
}

// ================================
// LOGS DE ACTIVIDAD
// ================================

// Registrar actividad
export async function logActivity(data: {
  userId: string
  action: string
  description?: string
  metadata?: any
}) {
  return await prisma.activityLog.create({
    data: {
      userId: data.userId,
      action: data.action as any,
      description: data.description,
      metadata: data.metadata
    }
  })
}

// Obtener actividades recientes
export async function getRecentActivities(userId?: string, limit: number = 50) {
  return await prisma.activityLog.findMany({
    where: userId ? { userId } : undefined,
    include: {
      user: true
    },
    orderBy: {
      timestamp: 'desc'
    },
    take: limit
  })
}

// ================================
// SINCRONIZACIÓN CON GOOGLE CLASSROOM
// ================================

// Buscar curso por Classroom ID
export async function findCourseByClassroomId(classroomId: string) {
  return await prisma.course.findUnique({
    where: { classroomId },
    include: {
      teacher: true,
      enrollments: {
        include: {
          user: true
        }
      },
      assignments: {
        include: {
          submissions: true
        }
      }
    }
  })
}

// Sincronizar datos de Google Classroom (ejemplo de estructura)
export async function syncGoogleClassroomData(classroomData: any) {
  // Este es un ejemplo de cómo podrías estructurar la sincronización
  const { courses, assignments, submissions } = classroomData

  // Usar transacciones para operaciones atómicas
  return await prisma.$transaction(async (tx) => {
    // Sincronizar cursos
    for (const courseData of courses) {
      await tx.course.upsert({
        where: { classroomId: courseData.id },
        update: {
          name: courseData.name,
          section: courseData.section,
          description: courseData.description
        },
        create: {
          name: courseData.name,
          section: courseData.section,
          description: courseData.description,
          classroomId: courseData.id,
          teacherId: courseData.teacherId // Asume que ya tienes el teacher ID
        }
      })
    }

    // Sincronizar tareas
    for (const assignmentData of assignments) {
      await tx.assignment.upsert({
        where: { classroomId: assignmentData.id },
        update: {
          title: assignmentData.title,
          description: assignmentData.description,
          dueDate: assignmentData.dueDate,
          maxPoints: assignmentData.maxPoints
        },
        create: {
          title: assignmentData.title,
          description: assignmentData.description,
          dueDate: assignmentData.dueDate,
          maxPoints: assignmentData.maxPoints,
          classroomId: assignmentData.id,
          courseId: assignmentData.courseId // Asume que tienes el course ID
        }
      })
    }

    // Sincronizar entregas
    for (const submissionData of submissions) {
      await tx.submission.upsert({
        where: {
          assignmentId_studentId: {
            assignmentId: submissionData.assignmentId,
            studentId: submissionData.studentId
          }
        },
        update: {
          state: submissionData.state,
          grade: submissionData.grade,
          late: submissionData.late
        },
        create: {
          assignmentId: submissionData.assignmentId,
          studentId: submissionData.studentId,
          state: submissionData.state,
          grade: submissionData.grade,
          late: submissionData.late,
          classroomId: submissionData.classroomId
        }
      })
    }

    return { success: true }
  })
}

// No olvides cerrar la conexión cuando termines
// await prisma.$disconnect()