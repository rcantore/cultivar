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
  GraduationCap,
  TrendingUp,
  Award,
  AlertTriangle,
  Building,
  Calendar,
  Target,
  BarChart3,
  PieChart,
  FileText,
  Settings,
  UserCheck,
  Clock,
  CheckCircle
} from 'lucide-react';

interface ProgramData {
  id: string;
  name: string;
  students: number;
  teachers: number;
  averageProgress: number;
  averageGrade: number;
  status: 'active' | 'planning' | 'completed';
}

interface TeacherData {
  id: string;
  name: string;
  subjects: string[];
  students: number;
  classes: number;
  performance: number;
  status: 'active' | 'inactive';
}

interface CoordinatorData {
  coordinator: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    institution: string;
  };
  programs: ProgramData[];
  teachers: TeacherData[];
  performance: Array<{
    date: string;
    value: number;
    program?: string;
  }>;
  stats: {
    totalStudents: number;
    totalTeachers: number;
    totalPrograms: number;
    averageInstitutionProgress: number;
    activePrograms: number;
    completionRate: number;
    atRiskStudents: number;
  };
  trends: {
    studentGrowth: number;
    teacherGrowth: number;
    performanceChange: number;
  };
}

interface CoordinatorDashboardProps {
  data: CoordinatorData;
  className?: string;
}

export const CoordinatorDashboard: React.FC<CoordinatorDashboardProps> = ({
  data,
  className
}) => {
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'overview' | 'programs' | 'teachers' | 'analytics'>('overview');

  const programsByStatus = {
    active: data.programs.filter(p => p.status === 'active').length,
    planning: data.programs.filter(p => p.status === 'planning').length,
    completed: data.programs.filter(p => p.status === 'completed').length,
  };

  const pieChartData = [
    { name: 'Activos', value: programsByStatus.active, color: '#22c55e' },
    { name: 'En Planificación', value: programsByStatus.planning, color: '#f97316' },
    { name: 'Completados', value: programsByStatus.completed, color: '#3b82f6' },
  ].filter(item => item.value > 0);

  const viewButtons = [
    { key: 'overview', label: 'Resumen', icon: BarChart3 },
    { key: 'programs', label: 'Programas', icon: BookOpen },
    { key: 'teachers', label: 'Profesores', icon: GraduationCap },
    { key: 'analytics', label: 'Analytics', icon: PieChart },
  ];

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header with Coordinator Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-cultivar-100 rounded-full flex items-center justify-center">
                {data.coordinator.avatar ? (
                  <img
                    src={data.coordinator.avatar}
                    alt={data.coordinator.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <Building className="w-8 h-8 text-cultivar-600" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {data.coordinator.name}
                </h1>
                <p className="text-gray-600">
                  Coordinador • {data.coordinator.institution}
                </p>
                <p className="text-sm text-gray-500">
                  {data.coordinator.email}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-3xl font-bold text-cultivar-600">
                {data.stats.totalPrograms}
              </div>
              <p className="text-sm text-gray-600">Programas</p>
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
                value: data.trends.studentGrowth,
                type: data.trends.studentGrowth > 0 ? 'increase' : 'decrease',
                period: 'este mes'
              }}
              description="en todos los programas"
            />

            <StatCard
              title="Total Profesores"
              value={data.stats.totalTeachers}
              icon={GraduationCap}
              color="blue"
              change={{
                value: data.trends.teacherGrowth,
                type: data.trends.teacherGrowth > 0 ? 'increase' : 'decrease',
                period: 'este mes'
              }}
              description="activos"
            />

            <StatCard
              title="Progreso Promedio"
              value={`${data.stats.averageInstitutionProgress}%`}
              icon={TrendingUp}
              color="purple"
              change={{
                value: data.trends.performanceChange,
                type: data.trends.performanceChange > 0 ? 'increase' : 'decrease',
                period: 'último mes'
              }}
              description="institucional"
            />

            <StatCard
              title="Estudiantes en Riesgo"
              value={data.stats.atRiskStudents}
              icon={AlertTriangle}
              color="orange"
              description="necesitan atención"
            />
          </div>

          {/* Institution Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ProgressCard
                title="Progreso Institucional"
                value={Math.round((data.stats.completionRate / 100) * data.stats.totalStudents)}
                maxValue={data.stats.totalStudents}
                percentage={data.stats.completionRate}
                trend="up"
                trendValue={data.trends.performanceChange}
                description={`${data.stats.activePrograms} programas activos con promedio de ${data.stats.averageInstitutionProgress}%`}
                color="green"
                size="lg"
              />
            </div>

            <div className="flex justify-center">
              <ProgressRing
                percentage={data.stats.averageInstitutionProgress}
                size="lg"
                color="green"
                label="Progreso General"
                animated
              />
            </div>
          </div>

          {/* Programs Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProgressChart
              data={data.programs.map(p => ({
                subject: p.name,
                progress: p.averageProgress,
                completed: Math.round((p.averageProgress / 100) * p.students),
                total: p.students
              }))}
              title="Progreso por Programa"
              colorScheme="mixed"
              height={300}
              showValues
            />

            <CompletionPieChart
              data={pieChartData}
              title="Estado de Programas"
              size="md"
              variant="donut"
              showCenter
              centerText="Total"
            />
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-cultivar-600">
                {Math.round(data.stats.completionRate)}%
              </div>
              <div className="text-sm text-gray-600">Tasa de Finalización</div>
            </Card>

            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {programsByStatus.active}
              </div>
              <div className="text-sm text-gray-600">Programas Activos</div>
            </Card>

            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {data.teachers.filter(t => t.status === 'active').length}
              </div>
              <div className="text-sm text-gray-600">Profesores Activos</div>
            </Card>

            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">
                {data.stats.atRiskStudents}
              </div>
              <div className="text-sm text-gray-600">En Riesgo</div>
            </Card>
          </div>
        </div>
      )}

      {/* Programs View */}
      {activeView === 'programs' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.programs.map((program) => (
              <Card
                key={program.id}
                className={cn(
                  'cursor-pointer transition-all duration-200 hover:shadow-lg',
                  selectedProgram === program.id && 'ring-2 ring-cultivar-500'
                )}
                onClick={() => setSelectedProgram(
                  selectedProgram === program.id ? null : program.id
                )}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{program.name}</CardTitle>
                    <MetricBadge
                      status={
                        program.status === 'active' ? 'in-progress' :
                        program.status === 'completed' ? 'completed' :
                        'scheduled'
                      }
                      size="sm"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Estudiantes:</span>
                        <div className="font-semibold">{program.students}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Profesores:</span>
                        <div className="font-semibold">{program.teachers}</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Progreso:</span>
                        <span className="font-semibold">{program.averageProgress}%</span>
                      </div>
                      <ProgressRing
                        percentage={program.averageProgress}
                        size="sm"
                        color="green"
                        showPercentage={false}
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Promedio:</span>
                      <span className="font-semibold text-cultivar-600">
                        {program.averageGrade.toFixed(1)}/10
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Program Performance Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Tendencia de Rendimiento</CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={data.performance}
                title="Evolución del Rendimiento Institucional"
                type="area"
                color="green"
                height={300}
                showTarget={false}
                valueFormatter={(value) => `${value}%`}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Teachers View */}
      {activeView === 'teachers' && (
        <div className="space-y-6">
          {/* Teacher Performance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StatCard
              title="Profesores Activos"
              value={data.teachers.filter(t => t.status === 'active').length}
              icon={UserCheck}
              color="green"
              description={`de ${data.stats.totalTeachers} totales`}
            />

            <StatCard
              title="Rendimiento Promedio"
              value={`${Math.round(data.teachers.reduce((sum, t) => sum + t.performance, 0) / data.teachers.length)}%`}
              icon={Award}
              color="blue"
              description="de todos los profesores"
            />
          </div>

          {/* Teachers List */}
          <Card>
            <CardHeader>
              <CardTitle>Lista de Profesores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.teachers.map((teacher) => (
                  <div
                    key={teacher.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="font-semibold text-blue-600">
                          {teacher.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>

                      <div>
                        <div className="font-semibold text-gray-900">
                          {teacher.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          {teacher.subjects.join(', ')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {teacher.students} estudiantes • {teacher.classes} clases
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-semibold text-cultivar-600">
                          {teacher.performance}%
                        </div>
                        <div className="text-xs text-gray-600">rendimiento</div>
                      </div>

                      <div className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium',
                        teacher.status === 'active'
                          ? 'bg-cultivar-100 text-cultivar-800'
                          : 'bg-gray-100 text-gray-800'
                      )}>
                        {teacher.status === 'active' ? 'Activo' : 'Inactivo'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Analytics View */}
      {activeView === 'analytics' && (
        <div className="space-y-6">
          {/* Performance Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TrendChart
              data={data.performance}
              title="Tendencia de Rendimiento"
              type="line"
              color="blue"
              height={300}
              showTarget
              valueFormatter={(value) => `${value}%`}
            />

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Métricas Clave</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Retención de Estudiantes:</span>
                      <span className="font-semibold text-cultivar-600">92%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Satisfacción Docente:</span>
                      <span className="font-semibold text-blue-600">4.8/5</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Tiempo Promedio de Finalización:</span>
                      <span className="font-semibold text-purple-600">8.2 meses</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Efectividad de Programas:</span>
                      <span className="font-semibold text-orange-600">89%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Alertas del Sistema</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <AlertTriangle className="w-5 h-5 text-orange-600" />
                      <div>
                        <div className="font-medium text-orange-800">
                          {data.stats.atRiskStudents} estudiantes en riesgo
                        </div>
                        <div className="text-sm text-orange-600">
                          Requieren intervención inmediata
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <div>
                        <div className="font-medium text-blue-800">
                          3 programas próximos a finalizar
                        </div>
                        <div className="text-sm text-blue-600">
                          Revisar cronograma de certificación
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-cultivar-50 border border-cultivar-200 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-cultivar-600" />
                      <div>
                        <div className="font-medium text-cultivar-800">
                          Rendimiento por encima del objetivo
                        </div>
                        <div className="text-sm text-cultivar-600">
                          +{data.trends.performanceChange}% vs mes anterior
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Comparative Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Análisis Comparativo de Programas</CardTitle>
            </CardHeader>
            <CardContent>
              <ProgressChart
                data={data.programs.map(p => ({
                  subject: p.name,
                  progress: p.averageProgress,
                  target: 85, // Target progress
                  completed: Math.round((p.averageProgress / 100) * p.students),
                  total: p.students
                }))}
                title=""
                colorScheme="mixed"
                height={350}
                showTarget
                showValues
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default CoordinatorDashboard;