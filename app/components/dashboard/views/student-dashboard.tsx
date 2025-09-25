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
  BadgeGroup
} from '../metrics';
import {
  ProgressChart,
  TrendChart,
  CompletionPieChart,
  AssignmentCalendar
} from '../charts';
import {
  BookOpen,
  Target,
  Calendar,
  Clock,
  Award,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  User,
  FileText,
  BarChart3,
  PieChart,
  CalendarDays
} from 'lucide-react';

interface StudentData {
  student: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    course: string;
    semester: string;
  };
  progress: {
    overall: number;
    bySubject: Array<{
      subject: string;
      progress: number;
      completed: number;
      total: number;
      grade?: number;
    }>;
  };
  assignments: Array<{
    id: string;
    title: string;
    subject: string;
    dueDate: string;
    status: 'pending' | 'completed' | 'late' | 'submitted';
    priority?: 'low' | 'medium' | 'high';
    type?: 'assignment' | 'exam' | 'project' | 'quiz';
    grade?: number;
  }>;
  performance: Array<{
    date: string;
    value: number;
    subject?: string;
  }>;
  stats: {
    completedAssignments: number;
    totalAssignments: number;
    averageGrade: number;
    currentStreak: number;
    upcomingDeadlines: number;
  };
}

interface StudentDashboardProps {
  data: StudentData;
  className?: string;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  data,
  className
}) => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [activeView, setActiveView] = useState<'overview' | 'progress' | 'assignments' | 'performance'>('overview');

  const completionRate = (data.stats.completedAssignments / data.stats.totalAssignments) * 100;

  const assignmentsByStatus = {
    completed: data.assignments.filter(a => a.status === 'completed').length,
    pending: data.assignments.filter(a => a.status === 'pending').length,
    late: data.assignments.filter(a => a.status === 'late').length,
    submitted: data.assignments.filter(a => a.status === 'submitted').length,
  };

  const pieChartData = [
    { name: 'Completado', value: assignmentsByStatus.completed },
    { name: 'Pendiente', value: assignmentsByStatus.pending },
    { name: 'Atrasado', value: assignmentsByStatus.late },
    { name: 'Entregado', value: assignmentsByStatus.submitted },
  ].filter(item => item.value > 0);

  const viewButtons = [
    { key: 'overview', label: 'Resumen', icon: BarChart3 },
    { key: 'progress', label: 'Progreso', icon: TrendingUp },
    { key: 'assignments', label: 'Tareas', icon: FileText },
    { key: 'performance', label: 'Rendimiento', icon: PieChart },
  ];

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header with Student Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-cultivar-100 rounded-full flex items-center justify-center">
                {data.student.avatar ? (
                  <img
                    src={data.student.avatar}
                    alt={data.student.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-cultivar-600" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {data.student.name}
                </h1>
                <p className="text-gray-600">
                  {data.student.course} • {data.student.semester}
                </p>
                <p className="text-sm text-gray-500">
                  {data.student.email}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-3xl font-bold text-cultivar-600">
                {data.progress.overall}%
              </div>
              <p className="text-sm text-gray-600">Progreso General</p>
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
              title="Tareas Completadas"
              value={data.stats.completedAssignments}
              icon={CheckCircle}
              color="green"
              change={{
                value: 12,
                type: 'increase',
                period: 'último mes'
              }}
              description={`de ${data.stats.totalAssignments} totales`}
            />

            <StatCard
              title="Promedio General"
              value={data.stats.averageGrade.toFixed(1)}
              icon={Award}
              color="blue"
              change={{
                value: 5,
                type: 'increase',
                period: 'último mes'
              }}
              description="sobre 10.0"
            />

            <StatCard
              title="Racha Actual"
              value={`${data.stats.currentStreak} días`}
              icon={Target}
              color="purple"
              change={{
                value: 2,
                type: 'increase',
                period: 'esta semana'
              }}
              description="días consecutivos"
            />

            <StatCard
              title="Próximas Entregas"
              value={data.stats.upcomingDeadlines}
              icon={AlertTriangle}
              color="orange"
              description="próximos 7 días"
            />
          </div>

          {/* Progress Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ProgressCard
                title="Progreso General"
                value={data.stats.completedAssignments}
                maxValue={data.stats.totalAssignments}
                percentage={completionRate}
                trend="up"
                trendValue={8}
                description={`Has completado ${data.stats.completedAssignments} de ${data.stats.totalAssignments} tareas asignadas`}
                color="green"
                size="lg"
              />
            </div>

            <div className="flex justify-center">
              <ProgressRing
                percentage={data.progress.overall}
                size="lg"
                color="green"
                label="Progreso Total"
                animated
              />
            </div>
          </div>

          {/* Assignment Status */}
          <Card>
            <CardHeader>
              <CardTitle>Estado de Tareas</CardTitle>
            </CardHeader>
            <CardContent>
              <BadgeGroup
                badges={[
                  { status: 'completed', count: assignmentsByStatus.completed },
                  { status: 'pending', count: assignmentsByStatus.pending },
                  { status: 'late', count: assignmentsByStatus.late },
                  { status: 'submitted', count: assignmentsByStatus.submitted },
                ]}
                size="md"
                variant="default"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Progress View */}
      {activeView === 'progress' && (
        <div className="space-y-6">
          <ProgressChart
            data={data.progress.bySubject}
            title="Progreso por Materia"
            showTarget={false}
            showValues
            colorScheme="mixed"
            height={400}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.progress.bySubject.map((subject, index) => (
              <ProgressCard
                key={subject.subject}
                title={subject.subject}
                value={subject.completed}
                maxValue={subject.total}
                percentage={subject.progress}
                description={subject.grade ? `Calificación: ${subject.grade}/10` : undefined}
                color={index % 2 === 0 ? 'green' : 'blue'}
                size="md"
              />
            ))}
          </div>
        </div>
      )}

      {/* Assignments View */}
      {activeView === 'assignments' && (
        <div className="space-y-6">
          <AssignmentCalendar
            assignments={data.assignments}
            title="Calendario de Entregas"
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
            onAssignmentClick={(assignment) => {
              console.log('Assignment clicked:', assignment);
            }}
            showFilters
          />
        </div>
      )}

      {/* Performance View */}
      {activeView === 'performance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TrendChart
              data={data.performance}
              title="Evolución del Rendimiento"
              type="area"
              color="green"
              height={300}
              valueFormatter={(value) => `${value}/10`}
            />

            <CompletionPieChart
              data={pieChartData}
              title="Distribución de Tareas"
              size="md"
              variant="donut"
              showCenter
              centerText="Total"
            />
          </div>

          {/* Recent Assignments */}
          <Card>
            <CardHeader>
              <CardTitle>Tareas Recientes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.assignments
                  .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
                  .slice(0, 5)
                  .map((assignment) => (
                    <div
                      key={assignment.id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0">
                          <MetricBadge
                            status={assignment.status}
                            size="sm"
                          />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {assignment.title}
                          </div>
                          <div className="text-sm text-gray-600">
                            {assignment.subject}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-sm text-gray-600">
                          {new Date(assignment.dueDate).toLocaleDateString('es-ES')}
                        </div>
                        {assignment.grade && (
                          <div className="font-semibold text-cultivar-600">
                            {assignment.grade}/10
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;