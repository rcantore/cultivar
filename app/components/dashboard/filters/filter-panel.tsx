"use client";

import React, { useState } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { cn } from '@/lib/utils';
import {
  Filter,
  X,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Check,
  Calendar,
  User,
  BookOpen,
  Tag,
  Star,
  Clock
} from 'lucide-react';
import DateRangePicker from './date-range-picker';
import CourseFilter from './course-filter';

interface FilterOption {
  id: string;
  label: string;
  value: any;
  count?: number;
}

interface FilterSection {
  id: string;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  type: 'select' | 'multi-select' | 'range' | 'date-range' | 'toggle' | 'custom';
  options?: FilterOption[];
  value?: any;
  defaultExpanded?: boolean;
  customComponent?: React.ReactNode;
}

interface ActiveFilter {
  sectionId: string;
  label: string;
  value: any;
  display: string;
}

interface FilterPanelProps {
  sections: FilterSection[];
  onFilterChange?: (sectionId: string, value: any) => void;
  onClearAll?: () => void;
  onApplyFilters?: (filters: Record<string, any>) => void;
  activeFilters?: ActiveFilter[];
  showApplyButton?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  className?: string;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  sections,
  onFilterChange,
  onClearAll,
  onApplyFilters,
  activeFilters = [],
  showApplyButton = false,
  collapsible = false,
  defaultCollapsed = false,
  className
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(sections.filter(s => s.defaultExpanded !== false).map(s => s.id))
  );

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const handleFilterChange = (sectionId: string, value: any) => {
    if (onFilterChange) {
      onFilterChange(sectionId, value);
    }
  };

  const handleClearAll = () => {
    sections.forEach(section => {
      handleFilterChange(section.id, section.type === 'multi-select' ? [] : undefined);
    });

    if (onClearAll) {
      onClearAll();
    }
  };

  const handleApplyFilters = () => {
    if (onApplyFilters) {
      const filters = sections.reduce((acc, section) => {
        acc[section.id] = section.value;
        return acc;
      }, {} as Record<string, any>);
      onApplyFilters(filters);
    }
  };

  const handleActiveFilterRemove = (filter: ActiveFilter) => {
    const section = sections.find(s => s.id === filter.sectionId);
    if (section) {
      if (section.type === 'multi-select' && Array.isArray(section.value)) {
        const newValue = section.value.filter((v: any) => v !== filter.value);
        handleFilterChange(section.id, newValue);
      } else {
        handleFilterChange(section.id, undefined);
      }
    }
  };

  const renderFilterSection = (section: FilterSection) => {
    const isExpanded = expandedSections.has(section.id);
    const Icon = section.icon;

    switch (section.type) {
      case 'select':
        return (
          <div className="space-y-2">
            {section.options?.map((option) => (
              <label key={option.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={section.id}
                  value={option.value}
                  checked={section.value === option.value}
                  onChange={() => handleFilterChange(section.id, option.value)}
                  className="w-4 h-4 text-cultivar-600 border-gray-300 focus:ring-cultivar-500"
                />
                <span className="text-sm text-gray-700 flex-1">{option.label}</span>
                {option.count !== undefined && (
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                    {option.count}
                  </span>
                )}
              </label>
            ))}
          </div>
        );

      case 'multi-select':
        return (
          <div className="space-y-2">
            {section.options?.map((option) => {
              const isChecked = Array.isArray(section.value) && section.value.includes(option.value);

              return (
                <label key={option.id} className="flex items-center gap-2 cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        const currentValue = Array.isArray(section.value) ? section.value : [];
                        const newValue = e.target.checked
                          ? [...currentValue, option.value]
                          : currentValue.filter((v: any) => v !== option.value);
                        handleFilterChange(section.id, newValue);
                      }}
                      className="w-4 h-4 text-cultivar-600 border-gray-300 rounded focus:ring-cultivar-500"
                    />
                    {isChecked && (
                      <Check className="w-3 h-3 text-white absolute top-0.5 left-0.5 pointer-events-none" />
                    )}
                  </div>
                  <span className="text-sm text-gray-700 flex-1">{option.label}</span>
                  {option.count !== undefined && (
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {option.count}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        );

      case 'range':
        const [min, max] = section.value || [0, 100];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Mínimo
                </label>
                <input
                  type="number"
                  value={min}
                  onChange={(e) => handleFilterChange(section.id, [Number(e.target.value), max])}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-cultivar-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Máximo
                </label>
                <input
                  type="number"
                  value={max}
                  onChange={(e) => handleFilterChange(section.id, [min, Number(e.target.value)])}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-cultivar-500"
                />
              </div>
            </div>
          </div>
        );

      case 'date-range':
        return (
          <DateRangePicker
            value={section.value}
            onChange={(value) => handleFilterChange(section.id, value)}
            className="w-full"
          />
        );

      case 'toggle':
        return (
          <div className="space-y-2">
            {section.options?.map((option) => (
              <label key={option.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={section.value === option.value}
                  onChange={(e) => handleFilterChange(section.id, e.target.checked ? option.value : undefined)}
                  className="w-4 h-4 text-cultivar-600 border-gray-300 rounded focus:ring-cultivar-500"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
        );

      case 'custom':
        return section.customComponent;

      default:
        return null;
    }
  };

  if (collapsed && collapsible) {
    return (
      <Button
        variant="outline"
        onClick={() => setCollapsed(false)}
        className={cn('flex items-center gap-2', className)}
      >
        <Filter className="w-4 h-4" />
        Filtros
        {activeFilters.length > 0 && (
          <span className="bg-cultivar-500 text-white text-xs px-2 py-1 rounded-full">
            {activeFilters.length}
          </span>
        )}
      </Button>
    );
  }

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="w-5 h-5" />
            Filtros
            {activeFilters.length > 0 && (
              <span className="bg-cultivar-500 text-white text-xs px-2 py-1 rounded-full">
                {activeFilters.length}
              </span>
            )}
          </CardTitle>

          <div className="flex items-center gap-2">
            {activeFilters.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="text-gray-500 hover:text-gray-700"
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Limpiar
              </Button>
            )}

            {collapsible && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCollapsed(true)}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Active Filters */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-3 border-t">
            {activeFilters.map((filter, index) => (
              <span
                key={`${filter.sectionId}-${index}`}
                className="inline-flex items-center gap-1 px-3 py-1 bg-cultivar-100 text-cultivar-800 rounded-full text-xs font-medium"
              >
                {filter.display}
                <button
                  onClick={() => handleActiveFilterRemove(filter)}
                  className="hover:bg-cultivar-200 rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {sections.map((section) => {
          const isExpanded = expandedSections.has(section.id);
          const Icon = section.icon;

          return (
            <div key={section.id} className="border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center justify-between py-2 text-left hover:bg-gray-50 -mx-2 px-2 rounded"
              >
                <div className="flex items-center gap-2">
                  {Icon && <Icon className="w-4 h-4 text-gray-500" />}
                  <span className="font-medium text-gray-900">{section.title}</span>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-gray-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                )}
              </button>

              {isExpanded && (
                <div className="mt-3 pl-6">
                  {renderFilterSection(section)}
                </div>
              )}
            </div>
          );
        })}

        {showApplyButton && (
          <div className="pt-4 border-t">
            <Button
              onClick={handleApplyFilters}
              className="w-full bg-cultivar-500 hover:bg-cultivar-600"
              disabled={activeFilters.length === 0}
            >
              Aplicar Filtros
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FilterPanel;