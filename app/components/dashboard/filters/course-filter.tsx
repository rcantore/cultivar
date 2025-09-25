"use client";

import React, { useState } from 'react';
import { Button } from '../../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@radix-ui/react-popover';
import { cn } from '@/lib/utils';
import { ChevronDown, BookOpen, Check, X, Filter } from 'lucide-react';

interface Course {
  id: string;
  name: string;
  code?: string;
  teacher?: string;
  students?: number;
  color?: string;
  status?: 'active' | 'inactive' | 'completed';
}

interface CourseFilterProps {
  courses: Course[];
  selectedCourses?: string[];
  onChange?: (selectedCourses: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  multiSelect?: boolean;
  showCounts?: boolean;
  className?: string;
}

const statusColors = {
  active: 'bg-cultivar-100 text-cultivar-700',
  inactive: 'bg-gray-100 text-gray-700',
  completed: 'bg-blue-100 text-blue-700'
};

const statusLabels = {
  active: 'Activo',
  inactive: 'Inactivo',
  completed: 'Completado'
};

export const CourseFilter: React.FC<CourseFilterProps> = ({
  courses,
  selectedCourses = [],
  onChange,
  placeholder = "Seleccionar materias",
  disabled = false,
  multiSelect = true,
  showCounts = true,
  className
}) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCourses = courses.filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.teacher?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCourseToggle = (courseId: string) => {
    if (!multiSelect) {
      const newSelection = selectedCourses.includes(courseId) ? [] : [courseId];
      onChange?.(newSelection);
      setOpen(false);
      return;
    }

    const newSelection = selectedCourses.includes(courseId)
      ? selectedCourses.filter(id => id !== courseId)
      : [...selectedCourses, courseId];

    onChange?.(newSelection);
  };

  const handleSelectAll = () => {
    const allCourseIds = filteredCourses.map(course => course.id);
    onChange?.(allCourseIds);
  };

  const handleClearAll = () => {
    onChange?.([]);
  };

  const getDisplayText = () => {
    if (selectedCourses.length === 0) return placeholder;
    if (selectedCourses.length === 1) {
      const course = courses.find(c => c.id === selectedCourses[0]);
      return course?.name || placeholder;
    }
    return `${selectedCourses.length} materias seleccionadas`;
  };

  const selectedCoursesData = courses.filter(course =>
    selectedCourses.includes(course.id)
  );

  return (
    <div className={cn('relative', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'justify-between font-normal',
              selectedCourses.length === 0 && 'text-muted-foreground'
            )}
            disabled={disabled}
          >
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <span className="truncate">{getDisplayText()}</span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="w-80 p-0 bg-white border border-gray-200 rounded-lg shadow-lg"
          align="start"
        >
          {/* Header */}
          <div className="p-3 border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900">Filtrar por materias</h4>
              {selectedCourses.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAll}
                  className="h-6 px-2 text-xs text-gray-500 hover:text-gray-700"
                >
                  <X className="h-3 w-3 mr-1" />
                  Limpiar
                </Button>
              )}
            </div>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar materias..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500"
              />
              <BookOpen className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
            </div>
          </div>

          {/* Controls */}
          {multiSelect && filteredCourses.length > 1 && (
            <div className="p-3 border-b border-gray-200">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSelectAll}
                  className="h-7 px-2 text-xs"
                >
                  Seleccionar todo
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAll}
                  className="h-7 px-2 text-xs"
                >
                  Deseleccionar todo
                </Button>
              </div>
            </div>
          )}

          {/* Course List */}
          <div className="max-h-64 overflow-y-auto">
            {filteredCourses.length === 0 ? (
              <div className="p-3 text-center text-gray-500 text-sm">
                No se encontraron materias
              </div>
            ) : (
              <div className="p-1">
                {filteredCourses.map((course) => {
                  const isSelected = selectedCourses.includes(course.id);

                  return (
                    <div
                      key={course.id}
                      className={cn(
                        'flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-gray-50 transition-colors',
                        isSelected && 'bg-cultivar-50'
                      )}
                      onClick={() => handleCourseToggle(course.id)}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className={cn(
                          'w-4 h-4 border-2 rounded flex items-center justify-center',
                          isSelected
                            ? 'bg-cultivar-500 border-cultivar-500'
                            : 'border-gray-300'
                        )}>
                          {isSelected && (
                            <Check className="w-3 h-3 text-white" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {course.color && (
                              <div
                                className="w-3 h-3 rounded-full flex-shrink-0"
                                style={{ backgroundColor: course.color }}
                              />
                            )}
                            <span className="font-medium text-gray-900 truncate">
                              {course.name}
                            </span>
                            {course.code && (
                              <span className="text-xs text-gray-500">
                                ({course.code})
                              </span>
                            )}
                          </div>

                          {course.teacher && (
                            <div className="text-xs text-gray-500 mt-1">
                              Prof. {course.teacher}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-2">
                        {showCounts && course.students && (
                          <span className="text-xs text-gray-500">
                            {course.students} est.
                          </span>
                        )}

                        {course.status && (
                          <span className={cn(
                            'px-2 py-1 rounded-full text-xs font-medium',
                            statusColors[course.status]
                          )}>
                            {statusLabels[course.status]}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer with selected items */}
          {selectedCoursesData.length > 0 && (
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              <div className="text-xs text-gray-600 mb-2">
                {selectedCoursesData.length} materia{selectedCoursesData.length !== 1 ? 's' : ''} seleccionada{selectedCoursesData.length !== 1 ? 's' : ''}:
              </div>
              <div className="flex flex-wrap gap-1">
                {selectedCoursesData.slice(0, 3).map((course) => (
                  <span
                    key={course.id}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-cultivar-100 text-cultivar-700 rounded-md text-xs"
                  >
                    {course.color && (
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: course.color }}
                      />
                    )}
                    {course.name}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCourseToggle(course.id);
                      }}
                      className="hover:bg-cultivar-200 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {selectedCoursesData.length > 3 && (
                  <span className="px-2 py-1 bg-gray-200 text-gray-600 rounded-md text-xs">
                    +{selectedCoursesData.length - 3} más
                  </span>
                )}
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default CourseFilter;