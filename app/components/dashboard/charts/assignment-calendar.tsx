"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isToday,
  parseISO,
  isAfter,
  isBefore
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar, Clock, AlertTriangle } from 'lucide-react';

interface AssignmentItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  status: 'pending' | 'completed' | 'late' | 'submitted';
  priority?: 'low' | 'medium' | 'high';
  type?: 'assignment' | 'exam' | 'project' | 'quiz';
}

interface AssignmentCalendarProps {
  assignments: AssignmentItem[];
  title?: string;
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  onAssignmentClick?: (assignment: AssignmentItem) => void;
  showFilters?: boolean;
  className?: string;
}

const statusColors = {
  pending: {
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    border: 'border-orange-200',
    dot: 'bg-orange-500'
  },
  completed: {
    bg: 'bg-cultivar-100',
    text: 'text-cultivar-800',
    border: 'border-cultivar-200',
    dot: 'bg-cultivar-500'
  },
  late: {
    bg: 'bg-red-100',
    text: 'text-red-800',
    border: 'border-red-200',
    dot: 'bg-red-500'
  },
  submitted: {
    bg: 'bg-blue-100',
    text: 'text-blue-800',
    border: 'border-blue-200',
    dot: 'bg-blue-500'
  }
};

const priorityColors = {
  low: 'bg-gray-400',
  medium: 'bg-orange-400',
  high: 'bg-red-400'
};

const typeIcons = {
  assignment: Calendar,
  exam: AlertTriangle,
  project: Calendar,
  quiz: Clock
};

export const AssignmentCalendar: React.FC<AssignmentCalendarProps> = ({
  assignments,
  title = "Calendario de Entregas",
  selectedDate,
  onDateSelect,
  onAssignmentClick,
  showFilters = true,
  className
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [filter, setFilter] = useState<string>('all');

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getAssignmentsForDate = (date: Date) => {
    return assignments.filter(assignment => {
      const assignmentDate = parseISO(assignment.dueDate);
      const matchesDate = isSameDay(assignmentDate, date);

      if (filter === 'all') return matchesDate;
      return matchesDate && assignment.status === filter;
    });
  };

  const getDateStatus = (date: Date) => {
    const dayAssignments = getAssignmentsForDate(date);
    if (dayAssignments.length === 0) return null;

    const hasLate = dayAssignments.some(a => a.status === 'late');
    const hasPending = dayAssignments.some(a => a.status === 'pending');
    const hasCompleted = dayAssignments.some(a => a.status === 'completed');

    if (hasLate) return 'late';
    if (hasPending) return 'pending';
    if (hasCompleted) return 'completed';
    return 'submitted';
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev =>
      direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const handleDateClick = (date: Date) => {
    if (onDateSelect) {
      onDateSelect(date);
    }
  };

  const filteredAssignments = assignments.filter(assignment => {
    if (filter === 'all') return true;
    return assignment.status === filter;
  });

  const monthStats = {
    total: assignments.length,
    pending: assignments.filter(a => a.status === 'pending').length,
    completed: assignments.filter(a => a.status === 'completed').length,
    late: assignments.filter(a => a.status === 'late').length,
    submitted: assignments.filter(a => a.status === 'submitted').length,
  };

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">
            {title}
          </CardTitle>

          {/* Month Navigation */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth('prev')}
              className="p-2"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <div className="min-w-[140px] text-center">
              <h3 className="text-lg font-semibold text-gray-900">
                {format(currentDate, 'MMMM yyyy', { locale: es })}
              </h3>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth('next')}
              className="p-2"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="flex flex-wrap gap-2 mt-4">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('all')}
              className="text-xs"
            >
              Todos ({monthStats.total})
            </Button>
            <Button
              variant={filter === 'pending' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('pending')}
              className="text-xs"
            >
              Pendiente ({monthStats.pending})
            </Button>
            <Button
              variant={filter === 'completed' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('completed')}
              className="text-xs"
            >
              Completado ({monthStats.completed})
            </Button>
            <Button
              variant={filter === 'late' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('late')}
              className="text-xs"
            >
              Atrasado ({monthStats.late})
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {/* Calendar Grid */}
        <div className="space-y-4">
          {/* Week Days Header */}
          <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) => (
              <div
                key={day}
                className="bg-gray-50 p-3 text-center text-xs font-semibold text-gray-600"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
            {calendarDays.map((day) => {
              const dayAssignments = getAssignmentsForDate(day);
              const dateStatus = getDateStatus(day);
              const isCurrentMonth = isSameMonth(day, currentDate);
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const isTodayDate = isToday(day);

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    'bg-white min-h-[80px] p-2 cursor-pointer transition-all duration-200',
                    'hover:bg-gray-50',
                    !isCurrentMonth && 'text-gray-400 bg-gray-50',
                    isSelected && 'ring-2 ring-cultivar-500 bg-cultivar-50',
                    isTodayDate && 'bg-blue-50 ring-1 ring-blue-200'
                  )}
                  onClick={() => handleDateClick(day)}
                >
                  <div className="flex flex-col h-full">
                    <div className={cn(
                      'text-sm mb-1',
                      isTodayDate ? 'font-bold text-blue-600' : 'text-gray-700'
                    )}>
                      {format(day, 'd')}
                    </div>

                    {/* Assignment indicators */}
                    <div className="flex-1 space-y-1">
                      {dayAssignments.slice(0, 2).map((assignment, index) => {
                        const statusStyle = statusColors[assignment.status];
                        const TypeIcon = typeIcons[assignment.type || 'assignment'];

                        return (
                          <div
                            key={assignment.id}
                            className={cn(
                              'text-xs px-1.5 py-1 rounded-md cursor-pointer',
                              'flex items-center gap-1 truncate',
                              statusStyle.bg,
                              statusStyle.text,
                              'hover:opacity-80'
                            )}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onAssignmentClick) {
                                onAssignmentClick(assignment);
                              }
                            }}
                          >
                            <TypeIcon className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{assignment.title}</span>
                          </div>
                        );
                      })}

                      {dayAssignments.length > 2 && (
                        <div className="text-xs text-gray-500 text-center">
                          +{dayAssignments.length - 2} más
                        </div>
                      )}
                    </div>

                    {/* Status indicator dot */}
                    {dateStatus && (
                      <div className="flex justify-center mt-1">
                        <div className={cn(
                          'w-2 h-2 rounded-full',
                          statusColors[dateStatus].dot
                        )} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap gap-4 text-xs">
          {Object.entries(statusColors).map(([status, colors]) => (
            <div key={status} className="flex items-center gap-2">
              <div className={cn('w-3 h-3 rounded-full', colors.dot)} />
              <span className="text-gray-600 capitalize">
                {status === 'pending' ? 'Pendiente' :
                 status === 'completed' ? 'Completado' :
                 status === 'late' ? 'Atrasado' :
                 status === 'submitted' ? 'Entregado' : status}
              </span>
            </div>
          ))}
        </div>

        {/* Selected Date Details */}
        {selectedDate && (
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-3">
              {format(selectedDate, 'dd MMMM yyyy', { locale: es })}
            </h4>

            {getAssignmentsForDate(selectedDate).length > 0 ? (
              <div className="space-y-2">
                {getAssignmentsForDate(selectedDate).map((assignment) => {
                  const TypeIcon = typeIcons[assignment.type || 'assignment'];
                  const statusStyle = statusColors[assignment.status];

                  return (
                    <div
                      key={assignment.id}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-lg cursor-pointer',
                        'hover:shadow-sm transition-all duration-200',
                        statusStyle.bg,
                        statusStyle.border,
                        'border'
                      )}
                      onClick={() => onAssignmentClick && onAssignmentClick(assignment)}
                    >
                      <div className="flex items-center gap-3">
                        <TypeIcon className={cn('w-4 h-4', statusStyle.text)} />
                        <div>
                          <div className={cn('font-medium', statusStyle.text)}>
                            {assignment.title}
                          </div>
                          <div className="text-xs text-gray-600">
                            {assignment.subject}
                          </div>
                        </div>
                      </div>

                      {assignment.priority && (
                        <div
                          className={cn(
                            'w-2 h-2 rounded-full',
                            priorityColors[assignment.priority]
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">
                No hay entregas programadas para este día.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AssignmentCalendar;