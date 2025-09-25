import { PrismaClient, UserRole, EnrollmentRole, SubmissionState } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Crear usuarios de prueba
  const coordinator = await prisma.user.upsert({
    where: { email: 'coordinator@cultivar.com' },
    update: {},
    create: {
      email: 'coordinator@cultivar.com',
      name: 'María González',
      role: UserRole.COORDINATOR,
      image: 'https://images.unsplash.com/photo-1494790108755-2616b612b8c5?w=400',
      notificationPreferences: {
        create: {
          emailEnabled: true,
          inAppEnabled: true
        }
      }
    }
  })

  const teacher1 = await prisma.user.upsert({
    where: { email: 'teacher1@cultivar.com' },
    update: {},
    create: {
      email: 'teacher1@cultivar.com',
      name: 'Carlos Rodríguez',
      role: UserRole.TEACHER,
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
      notificationPreferences: {
        create: {
          emailEnabled: true,
          inAppEnabled: true
        }
      }
    }
  })

  const teacher2 = await prisma.user.upsert({
    where: { email: 'teacher2@cultivar.com' },
    update: {},
    create: {
      email: 'teacher2@cultivar.com',
      name: 'Ana Martínez',
      role: UserRole.TEACHER,
      image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400',
      notificationPreferences: {
        create: {
          emailEnabled: true,
          inAppEnabled: false
        }
      }
    }
  })

  // Crear estudiantes de prueba
  const students = []
  const studentNames = [
    'Juan Pérez', 'Sofía López', 'Miguel Torres', 'Valentina Silva',
    'Sebastián Morales', 'Isabella García', 'Mateo Vargas', 'Camila Ruiz'
  ]

  for (let i = 0; i < studentNames.length; i++) {
    const student = await prisma.user.upsert({
      where: { email: `estudiante${i + 1}@cultivar.com` },
      update: {},
      create: {
        email: `estudiante${i + 1}@cultivar.com`,
        name: studentNames[i],
        role: UserRole.STUDENT,
        image: `https://images.unsplash.com/photo-${1500000000000 + i}?w=400`,
        notificationPreferences: {
          create: {
            emailEnabled: true,
            inAppEnabled: true
          }
        }
      }
    })
    students.push(student)
  }

  // Crear cursos de prueba
  const course1 = await prisma.course.upsert({
    where: { classroomId: 'classroom-001' },
    update: {},
    create: {
      name: 'Programación Web Avanzada',
      section: 'Sección A',
      description: 'Curso avanzado de desarrollo web con React, Next.js y TypeScript',
      teacherId: teacher1.id,
      classroomId: 'classroom-001',
      enrollmentCode: 'PROG2024A'
    }
  })

  const course2 = await prisma.course.upsert({
    where: { classroomId: 'classroom-002' },
    update: {},
    create: {
      name: 'Bases de Datos',
      section: 'Sección B',
      description: 'Fundamentos de bases de datos relacionales y NoSQL',
      teacherId: teacher2.id,
      classroomId: 'classroom-002',
      enrollmentCode: 'BD2024B'
    }
  })

  // Inscribir estudiantes en cursos
  const enrollments = []

  // Inscribir primeros 5 estudiantes en curso 1
  for (let i = 0; i < 5; i++) {
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: students[i].id,
          courseId: course1.id
        }
      },
      update: {},
      create: {
        userId: students[i].id,
        courseId: course1.id,
        role: EnrollmentRole.STUDENT
      }
    })
    enrollments.push(enrollment)
  }

  // Inscribir últimos 5 estudiantes en curso 2
  for (let i = 3; i < 8; i++) {
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: students[i].id,
          courseId: course2.id
        }
      },
      update: {},
      create: {
        userId: students[i].id,
        courseId: course2.id,
        role: EnrollmentRole.STUDENT
      }
    })
    enrollments.push(enrollment)
  }

  // Crear tareas de prueba
  const assignment1 = await prisma.assignment.upsert({
    where: { classroomId: 'assignment-001' },
    update: {},
    create: {
      title: 'Proyecto Final - Aplicación Web',
      description: 'Desarrollar una aplicación web completa usando React y Next.js',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 días desde ahora
      maxPoints: 100,
      courseId: course1.id,
      classroomId: 'assignment-001'
    }
  })

  const assignment2 = await prisma.assignment.upsert({
    where: { classroomId: 'assignment-002' },
    update: {},
    create: {
      title: 'Taller de JavaScript',
      description: 'Ejercicios prácticos de JavaScript ES6+',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 días desde ahora
      maxPoints: 50,
      courseId: course1.id,
      classroomId: 'assignment-002'
    }
  })

  const assignment3 = await prisma.assignment.upsert({
    where: { classroomId: 'assignment-003' },
    update: {},
    create: {
      title: 'Diseño de Base de Datos',
      description: 'Crear el diagrama ER para un sistema de biblioteca',
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 días desde ahora
      maxPoints: 75,
      courseId: course2.id,
      classroomId: 'assignment-003'
    }
  })

  // Crear entregas de prueba
  const submissions = []

  // Entregas para assignment1 (primeros 3 estudiantes del curso 1)
  for (let i = 0; i < 3; i++) {
    const submission = await prisma.submission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: assignment1.id,
          studentId: students[i].id
        }
      },
      update: {},
      create: {
        assignmentId: assignment1.id,
        studentId: students[i].id,
        state: i === 0 ? SubmissionState.TURNED_IN : SubmissionState.NEW,
        grade: i === 0 ? 85 : null,
        late: false,
        classroomId: 'assignment-001'
      }
    })
    submissions.push(submission)
  }

  // Crear registros de asistencia de prueba
  const attendanceRecords = []
  const today = new Date()

  // Crear asistencia para los últimos 7 días
  for (let day = 0; day < 7; day++) {
    const date = new Date(today)
    date.setDate(today.getDate() - day)
    date.setHours(0, 0, 0, 0)

    // Asistencia para curso 1
    for (let i = 0; i < 5; i++) {
      const attendance = await prisma.attendanceRecord.upsert({
        where: {
          studentId_courseId_date: {
            studentId: students[i].id,
            courseId: course1.id,
            date: date
          }
        },
        update: {},
        create: {
          studentId: students[i].id,
          courseId: course1.id,
          date: date,
          present: Math.random() > 0.2 // 80% de probabilidad de estar presente
        }
      })
      attendanceRecords.push(attendance)
    }
  }

  // Crear métricas personalizadas de prueba
  await prisma.customMetric.createMany({
    data: [
      {
        type: 'ASSIGNMENT_COMPLETION_RATE',
        value: 0.75,
        calculatedAt: new Date(),
        metadata: {
          courseId: course1.id,
          period: 'monthly'
        }
      },
      {
        type: 'ATTENDANCE_RATE',
        value: 0.85,
        calculatedAt: new Date(),
        metadata: {
          courseId: course1.id,
          period: 'weekly'
        }
      },
      {
        type: 'AVERAGE_GRADE',
        value: 82.5,
        calculatedAt: new Date(),
        metadata: {
          courseId: course1.id,
          period: 'monthly'
        }
      }
    ]
  })

  // Crear logs de actividad de prueba
  await prisma.activityLog.createMany({
    data: [
      {
        userId: teacher1.id,
        action: 'CREATE_COURSE',
        description: 'Creó el curso de Programación Web Avanzada',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        metadata: {
          courseId: course1.id
        }
      },
      {
        userId: students[0].id,
        action: 'SUBMIT_ASSIGNMENT',
        description: 'Entregó el proyecto final',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        metadata: {
          assignmentId: assignment1.id
        }
      },
      {
        userId: coordinator.id,
        action: 'SYNC_CLASSROOM',
        description: 'Sincronizó datos con Google Classroom',
        timestamp: new Date(),
        metadata: {
          courses: 2,
          assignments: 3,
          submissions: 3
        }
      }
    ]
  })

  console.log('✅ Seeding completed!')
  console.log(`👥 Created users:`)
  console.log(`   - 1 Coordinator (${coordinator.email})`)
  console.log(`   - 2 Teachers (${teacher1.email}, ${teacher2.email})`)
  console.log(`   - ${students.length} Students`)
  console.log(`📚 Created courses:`)
  console.log(`   - ${course1.name} (${enrollments.filter(e => e.courseId === course1.id).length} students)`)
  console.log(`   - ${course2.name} (${enrollments.filter(e => e.courseId === course2.id).length} students)`)
  console.log(`📝 Created ${submissions.length} assignments with ${submissions.length} submissions`)
  console.log(`📊 Created ${attendanceRecords.length} attendance records`)
  console.log(`📈 Created 3 custom metrics`)
  console.log(`📋 Created 3 activity logs`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })