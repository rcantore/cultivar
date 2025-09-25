"use client";

import React, { useState, useMemo } from 'react';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Filter,
  Download,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Check,
  X
} from 'lucide-react';
import LoadingSpinner from './loading-spinner';
import EmptyState from './empty-state';

interface Column<T = any> {
  id: string;
  header: string;
  accessorKey?: keyof T;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sticky?: boolean;
}

interface TableAction<T = any> {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: (row: T) => void;
  variant?: 'default' | 'ghost' | 'outline' | 'destructive';
  disabled?: (row: T) => boolean;
  visible?: (row: T) => boolean;
}

interface TableViewProps<T = any> {
  data: T[];
  columns: Column<T>[];
  actions?: TableAction<T>[];
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  filterable?: boolean;
  sortable?: boolean;
  pagination?: boolean;
  pageSize?: number;
  totalCount?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  onSort?: (column: string, direction: 'asc' | 'desc') => void;
  onSearch?: (query: string) => void;
  onFilter?: (filters: Record<string, any>) => void;
  onExport?: () => void;
  selectable?: boolean;
  selectedRows?: string[];
  onSelectionChange?: (selectedRows: string[]) => void;
  rowKey?: keyof T | ((row: T) => string);
  onRowClick?: (row: T) => void;
  variant?: 'default' | 'minimal' | 'bordered';
  size?: 'sm' | 'md' | 'lg';
  sticky?: boolean;
  className?: string;
}

interface SortState {
  column: string | null;
  direction: 'asc' | 'desc';
}

export const TableView = <T extends Record<string, any>>({
  data,
  columns,
  actions = [],
  loading = false,
  error,
  emptyMessage = "No hay datos disponibles",
  searchable = false,
  searchPlaceholder = "Buscar...",
  filterable = false,
  sortable = true,
  pagination = false,
  pageSize = 10,
  totalCount,
  currentPage = 1,
  onPageChange,
  onSort,
  onSearch,
  onFilter,
  onExport,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  rowKey = 'id',
  onRowClick,
  variant = 'default',
  size = 'md',
  sticky = false,
  className
}: TableViewProps<T>) => {
  const [localSort, setLocalSort] = useState<SortState>({ column: null, direction: 'asc' });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const getRowKey = (row: T, index: number): string => {
    if (typeof rowKey === 'function') {
      return rowKey(row);
    }
    return String(row[rowKey] ?? index);
  };

  // Local sorting and filtering if not handled externally
  const processedData = useMemo(() => {
    let result = [...data];

    // Local search
    if (searchQuery && !onSearch) {
      result = result.filter(row =>
        columns.some(column => {
          const value = column.accessorKey ? row[column.accessorKey] : '';
          return String(value).toLowerCase().includes(searchQuery.toLowerCase());
        })
      );
    }

    // Local sorting
    if (localSort.column && !onSort) {
      const column = columns.find(col => col.id === localSort.column);
      if (column?.accessorKey) {
        result.sort((a, b) => {
          const aVal = a[column.accessorKey!];
          const bVal = b[column.accessorKey!];

          let comparison = 0;
          if (aVal < bVal) comparison = -1;
          if (aVal > bVal) comparison = 1;

          return localSort.direction === 'desc' ? -comparison : comparison;
        });
      }
    }

    return result;
  }, [data, columns, searchQuery, localSort, onSearch, onSort]);

  // Pagination
  const paginatedData = useMemo(() => {
    if (!pagination) return processedData;
    const start = (currentPage - 1) * pageSize;
    return processedData.slice(start, start + pageSize);
  }, [processedData, pagination, currentPage, pageSize]);

  const totalPages = Math.ceil((totalCount || processedData.length) / pageSize);

  const handleSort = (columnId: string) => {
    const column = columns.find(col => col.id === columnId);
    if (!column?.sortable) return;

    const newDirection = localSort.column === columnId && localSort.direction === 'asc' ? 'desc' : 'asc';

    if (onSort) {
      onSort(columnId, newDirection);
    } else {
      setLocalSort({ column: columnId, direction: newDirection });
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (onSearch) {
      onSearch(query);
    }
  };

  const handleSelectAll = () => {
    if (!onSelectionChange) return;

    const allKeys = paginatedData.map((row, index) => getRowKey(row, index));
    const isAllSelected = allKeys.every(key => selectedRows.includes(key));

    if (isAllSelected) {
      onSelectionChange(selectedRows.filter(key => !allKeys.includes(key)));
    } else {
      onSelectionChange([...new Set([...selectedRows, ...allKeys])]);
    }
  };

  const handleRowSelect = (rowKey: string) => {
    if (!onSelectionChange) return;

    if (selectedRows.includes(rowKey)) {
      onSelectionChange(selectedRows.filter(key => key !== rowKey));
    } else {
      onSelectionChange([...selectedRows, rowKey]);
    }
  };

  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const paddingClasses = {
    sm: 'px-3 py-2',
    md: 'px-4 py-3',
    lg: 'px-6 py-4'
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {/* Header skeleton */}
        <div className="flex items-center justify-between">
          <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
          <div className="h-8 bg-gray-200 rounded w-24 animate-pulse"></div>
        </div>
        {/* Table skeleton */}
        <div className="border border-gray-200 rounded-lg">
          <div className="animate-pulse">
            <div className="bg-gray-50 p-4 border-b">
              <div className="flex space-x-4">
                {columns.map((_, index) => (
                  <div key={index} className="h-4 bg-gray-200 rounded flex-1"></div>
                ))}
              </div>
            </div>
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="p-4 border-b">
                <div className="flex space-x-4">
                  {columns.map((_, colIndex) => (
                    <div key={colIndex} className="h-3 bg-gray-200 rounded flex-1"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-2">Error al cargar los datos</div>
        <div className="text-sm text-gray-500">{error}</div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header with search and actions */}
      {(searchable || filterable || onExport) && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {searchable && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder={searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500"
                />
              </div>
            )}

            {filterable && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Filtros
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onExport && (
              <Button
                variant="outline"
                size="sm"
                onClick={onExport}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Exportar
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className={cn(
        'border rounded-lg overflow-hidden',
        variant === 'bordered' && 'border-2',
        variant === 'minimal' && 'border-0 shadow-sm'
      )}>
        <div className={cn(
          'overflow-x-auto',
          sticky && 'sticky top-0 z-10'
        )}>
          <table className="w-full">
            {/* Header */}
            <thead className={cn(
              'bg-gray-50 border-b',
              variant === 'minimal' && 'bg-transparent'
            )}>
              <tr>
                {selectable && (
                  <th className={cn('w-12', paddingClasses[size])}>
                    <input
                      type="checkbox"
                      checked={paginatedData.length > 0 && paginatedData.every((row, index) =>
                        selectedRows.includes(getRowKey(row, index))
                      )}
                      onChange={handleSelectAll}
                      className="w-4 h-4 text-cultivar-600 border-gray-300 rounded focus:ring-cultivar-500"
                    />
                  </th>
                )}

                {columns.map((column) => (
                  <th
                    key={column.id}
                    className={cn(
                      paddingClasses[size],
                      sizeClasses[size],
                      'font-semibold text-gray-900',
                      column.align === 'center' && 'text-center',
                      column.align === 'right' && 'text-right',
                      column.sortable && 'cursor-pointer hover:bg-gray-100 select-none',
                      column.sticky && 'sticky left-0 z-20 bg-gray-50'
                    )}
                    style={{ width: column.width }}
                    onClick={() => column.sortable && handleSort(column.id)}
                  >
                    <div className="flex items-center gap-2">
                      {column.header}
                      {column.sortable && (
                        <div className="w-4 h-4">
                          {localSort.column === column.id ? (
                            localSort.direction === 'asc' ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )
                          ) : (
                            <ChevronsUpDown className="w-4 h-4 opacity-50" />
                          )}
                        </div>
                      )}
                    </div>
                  </th>
                ))}

                {actions.length > 0 && (
                  <th className={cn(paddingClasses[size], 'w-24')}>
                    <span className={sizeClasses[size]}>Acciones</span>
                  </th>
                )}
              </tr>
            </thead>

            {/* Body */}
            <tbody>
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (selectable ? 1 : 0) + (actions.length > 0 ? 1 : 0)}>
                    <EmptyState
                      title={emptyMessage}
                      size="sm"
                      className="py-8"
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, index) => {
                  const key = getRowKey(row, index);
                  const isSelected = selectedRows.includes(key);

                  return (
                    <tr
                      key={key}
                      className={cn(
                        'border-b border-gray-100 hover:bg-gray-50 transition-colors',
                        isSelected && 'bg-cultivar-50',
                        onRowClick && 'cursor-pointer',
                        variant === 'minimal' && 'border-b-0'
                      )}
                      onClick={() => onRowClick?.(row)}
                    >
                      {selectable && (
                        <td className={paddingClasses[size]}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleRowSelect(key)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-4 h-4 text-cultivar-600 border-gray-300 rounded focus:ring-cultivar-500"
                          />
                        </td>
                      )}

                      {columns.map((column) => (
                        <td
                          key={column.id}
                          className={cn(
                            paddingClasses[size],
                            sizeClasses[size],
                            'text-gray-900',
                            column.align === 'center' && 'text-center',
                            column.align === 'right' && 'text-right',
                            column.sticky && 'sticky left-0 z-10 bg-white'
                          )}
                        >
                          {column.cell ? column.cell(row) : String(row[column.accessorKey!] || '')}
                        </td>
                      ))}

                      {actions.length > 0 && (
                        <td className={paddingClasses[size]}>
                          <div className="flex items-center gap-1">
                            {actions
                              .filter(action => action.visible ? action.visible(row) : true)
                              .slice(0, 3) // Show max 3 actions inline
                              .map((action) => (
                                <Button
                                  key={action.id}
                                  variant={action.variant || 'ghost'}
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    action.onClick(row);
                                  }}
                                  disabled={action.disabled?.(row)}
                                  className="p-2"
                                  title={action.label}
                                >
                                  {action.icon && <action.icon className="w-4 h-4" />}
                                </Button>
                              ))}

                            {actions.length > 3 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-2"
                                title="Más acciones"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Mostrando {Math.min((currentPage - 1) * pageSize + 1, totalCount || processedData.length)} a {Math.min(currentPage * pageSize, totalCount || processedData.length)} de {totalCount || processedData.length} resultados
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(1)}
              disabled={currentPage === 1}
            >
              <ChevronsLeft className="w-4 h-4" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <span className="px-3 py-1 text-sm">
              {currentPage} de {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(totalPages)}
              disabled={currentPage === totalPages}
            >
              <ChevronsRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TableView;