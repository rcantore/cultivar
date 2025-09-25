"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import {
  ProgressCard,
  StatCard,
  ProgressRing,
  MetricBadge,
  BadgeGroup,
  StatusSummary
} from '../metrics';
import {
  ProgressChart,
  TrendChart,
  CompletionPieChart,
  AssignmentCalendar
} from '../charts';
import {
  Users,
  BookOpen,
  Calendar,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Award,
  Clock,
  FileText,
  BarChart3,
  PieChart,
  GraduationCap,
  Target,
  MessageSquare
} from 'lucide-react';

interface ClassData {
  id: string;
  name: string;
  subject: string;
  students: number;
  averageProgress: number;
  averageGrade: number;
}

interface StudentProgress {
  id: string;
  name: string;
  avatar?: string;
  progress: number;
  grade: number;
  status: 'excellent' | 'good' | 'needs-attention' | 'at-risk';
  completedAssignments: number;
  totalAssignments: number;
  lastActivity: string;
}

interface TeacherData {
  teacher: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    subjects: string[];
  };
  classes: ClassData[];
  students: StudentProgress[];
  assignments: Array<{
    id: string;
    title: string;
    class: string;
    dueDate: string;
    submitted: number;
    total: number;
    status: 'active' | 'grading' | 'completed';
    averageGrade?: number;
  }>;
  performance: Array<{
    date: string;
    value: number;
    class?: string;
  }>;
  stats: {
    totalStudents: number;
    totalClasses: number;
    activeAssignments: number;
    pendingGrades: number;
    averageClassProgress: number;
  };
}

interface TeacherDashboardProps {
  data: TeacherData;
  className?: string;
}

const getStudentStatusColor = (status: string) => {
  switch (status) {
    case 'excellent': return 'text-cultivar-600 bg-cultivar-50';
    case 'good': return 'text-blue-600 bg-blue-50';
    case 'needs-attention': return 'text-orange-600 bg-orange-50';
    case 'at-risk': return 'text-red-600 bg-red-50';
    default: return 'text-gray-600 bg-gray-50';
  }
};

const getStudentStatusLabel = (status: string) => {
  switch (status) {
    case 'excellent': return 'Excelente';
    case 'good': return 'Bien';
    case 'needs-attention': return 'Necesita Atención';
    case 'at-risk': return 'En Riesgo';
    default: return status;
  }
};

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  data,
  className
}) => {
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'overview' | 'classes' | 'students' | 'assignments'>('overview');

  const studentsByStatus = {
    excellent: data.students.filter(s => s.status === 'excellent').length,
    good: data.students.filter(s => s.status === 'good').length,
    'needs-attention': data.students.filter(s => s.status === 'needs-attention').length,
    'at-risk': data.students.filter(s => s.status === 'at-risk').length,
  };

  const pieChartData = [
    { name: 'Excelente', value: studentsByStatus.excellent, color: '#22c55e' },
    { name: 'Bien', value: studentsByStatus.good, color: '#3b82f6' },
    { name: 'Necesita Atención', value: studentsByStatus['needs-attention'], color: '#f97316' },
    { name: 'En Riesgo', value: studentsByStatus['at-risk'], color: '#ef4444' },
  ].filter(item => item.value > 0);

  const viewButtons = [
    { key: 'overview', label: 'Resumen', icon: BarChart3 },
    { key: 'classes', label: 'Clases', icon: BookOpen },
    { key: 'students', label: 'Estudiantes', icon: Users },
    { key: 'assignments', label: 'Tareas', icon: FileText },
  ];

  const filteredStudents = selectedClass
    ? data.students // In a real app, filter by class
    : data.students;

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header with Teacher Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-cultivar-100 rounded-full flex items-center justify-center">
                {data.teacher.avatar ? (
                  <img
                    src={data.teacher.avatar}
                    alt={data.teacher.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <GraduationCap className="w-8 h-8 text-cultivar-600" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {data.teacher.name}
                </h1>
                <p className="text-gray-600">
                  Profesor • {data.teacher.subjects.join(', ')}
                </p>
                <p className="text-sm text-gray-500">
                  {data.teacher.email}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-3xl font-bold text-cultivar-600">
                {data.stats.totalStudents}
              </div>
              <p className="text-sm text-gray-600">Estudiantes</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {viewButtons.map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={activeView === key ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveView(key as any)}
            className="flex-1 flex items-center gap-2"
          >
            <Icon className="w-4 h-4" />
            {label}
          </Button>
        ))}
      </div>

      {/* Overview View */}
      {activeView === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Estudiantes"
              value={data.stats.totalStudents}
              icon={Users}
              color="green"
              change={{
                value: 5,
                type: 'increase',
                period: 'este semestre'
              }}
              description={`en ${data.stats.totalClasses} clases`}
            />

            <StatCard
              title="Progreso Promedio"
              value={`${data.stats.averageClassProgress}%`}
              icon={TrendingUp}
              color="blue"
              change={{
                value: 8,
                type: 'increase',
                period: 'último mes'
              }}
              description="de todas las clases"
            />

            <StatCard
              title="Tareas Activas"
              value={data.stats.activeAssignments}
              icon={FileText}
              color="purple"
              description="en progreso"
            />

            <StatCard
              title="Calificaciones Pendientes"
              value={data.stats.pendingGrades}
              icon={AlertTriangle}
              color="orange"
              description="por revisar"
            />
          </div>

          {/* Class Performance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProgressChart
              data={data.classes.map(c => ({
                subject: c.name,
                progress: c.averageProgress,
                completed: Math.round((c.averageProgress / 100) * c.students),
                total: c.students
              }))}
              title="Progreso por Clase"
              colorScheme="mixed"
              height={300}
              showValues
            />

            <CompletionPieChart
              data={pieChartData}
              title="Estado de Estudiantes"
              size="md"
              variant="donut"
              showCenter
              centerText="Total"
            />
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-cultivar-100 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-cultivar-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Crear Tarea</h3>
                  <p className="text-sm text-gray-600">Nueva asignación</p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Award className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Calificar</h3>
                  <p className="text-sm text-gray-600">Revisar entregas</p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <MessageSquare className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Comunicar</h3>
                  <p className="text-sm text-gray-600">Enviar mensaje</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Classes View */}
      {activeView === 'classes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.classes.map((classItem) => (
              <Card
                key={classItem.id}
                className={cn(
                  'cursor-pointer transition-all duration-200 hover:shadow-lg',
                  selectedClass === classItem.id && 'ring-2 ring-cultivar-500'
                )}
                onClick={() => setSelectedClass(
                  selectedClass === classItem.id ? null : classItem.id
                )}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{classItem.name}</CardTitle>
                    <MetricBadge
                      status={classItem.averageProgress > 80 ? 'completed' : 'pending'}
                      size="sm"
                    />
                  </div>
                  <p className="text-sm text-gray-600">{classItem.subject}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Estudiantes:</span>
                      <span className="font-semibold">{classItem.students}</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Progreso:</span>
                        <span className="font-semibold">{classItem.averageProgress}%</span>
                      </div>
                      <ProgressRing
                        percentage={classItem.averageProgress}
                        size="sm"
                        color="green"
                        showPercentage={false}
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Promedio:</span>
                      <span className="font-semibold text-cultivar-600">
                        {classItem.averageGrade.toFixed(1)}/10
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Class Details */}
          {selectedClass && (
            <Card>
              <CardHeader>
                <CardTitle>Detalles de la Clase</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <TrendChart
                    data={data.performance.filter(p => p.class === selectedClass)}
                    title="Evolución del Rendimiento"
                    type="line"
                    color="blue"
                    height={250}
                  />

                  <div className="space-y-4">
                    <h4 className="font-semibold">Estudiantes Destacados</h4>
                    <div className="space-y-2">
                      {filteredStudents
                        .sort((a, b) => b.progress - a.progress)
                        .slice(0, 5)
                        .map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between p-2 border border-gray-200 rounded-lg"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-cultivar-100 rounded-full flex items-center justify-center">
                                {student.avatar ? (
                                  <img
                                    src={student.avatar}
                                    alt={student.name}
                                    className="w-8 h-8 rounded-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-semibold text-cultivar-600">
                                    {student.name.split(' ').map(n => n[0]).join('')}
                                  </span>
                                )}
                              </div>
                              <span className="font-medium text-sm">{student.name}</span>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold text-cultivar-600 text-sm">
                                {student.progress}%
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Students View */}
      {activeView === 'students' && (
        <div className="space-y-6">
          {/* Student Status Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Resumen de Estudiantes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(studentsByStatus).map(([status, count]) => (
                  <div key={status} className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-gray-900">{count}</div>
                    <div className="text-sm text-gray-600">
                      {getStudentStatusLabel(status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Student List */}
          <Card>
            <CardHeader>
              <CardTitle>Lista de Estudiantes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.students.map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-cultivar-100 rounded-full flex items-center justify-center">
                        {student.avatar ? (
                          <img
                            src={student.avatar}
                            alt={student.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <span className="font-semibold text-cultivar-600">
                            {student.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="font-semibold text-gray-900">
                          {student.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          {student.completedAssignments}/{student.totalAssignments} tareas completadas
                        </div>
                        <div className="text-xs text-gray-500">
                          Última actividad: {new Date(student.lastActivity).toLocaleDateString('es-ES')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-semibold text-cultivar-600">
                          {student.progress}%
                        </div>
                        <div className="text-sm text-gray-600">
                          Nota: {student.grade.toFixed(1)}
                        </div>
                      </div>

                      <div className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium',
                        getStudentStatusColor(student.status)
                      )}>
                        {getStudentStatusLabel(student.status)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Assignments View */}
      {activeView === 'assignments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Assignments */}
            <Card>
              <CardHeader>
                <CardTitle>Tareas Activas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.assignments
                    .filter(a => a.status === 'active')
                    .map((assignment) => (
                      <div
                        key={assignment.id}
                        className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{assignment.title}</div>
                            <div className="text-sm text-gray-600">{assignment.class}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold">
                              {assignment.submitted}/{assignment.total}
                            </div>
                            <div className="text-xs text-gray-600">entregadas</div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* Pending Grades */}
            <Card>
              <CardHeader>
                <CardTitle>Calificaciones Pendientes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.assignments
                    .filter(a => a.status === 'grading')
                    .map((assignment) => (
                      <div
                        key={assignment.id}
                        className="p-3 border border-orange-200 bg-orange-50 rounded-lg hover:bg-orange-100"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{assignment.title}</div>
                            <div className="text-sm text-gray-600">{assignment.class}</div>
                          </div>
                          <MetricBadge
                            status="pending"
                            count={assignment.total - assignment.submitted}
                            size="sm"
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;