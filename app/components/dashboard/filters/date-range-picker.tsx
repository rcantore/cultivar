"use client";

import React, { useState } from 'react';
import { Button } from '../../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@radix-ui/react-popover';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, addDays, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';

interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

interface DateRangePickerProps {
  value?: DateRange;
  onChange?: (range: DateRange) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const presetRanges = [
  {
    label: 'Hoy',
    getValue: () => ({
      from: new Date(),
      to: new Date()
    })
  },
  {
    label: 'Ayer',
    getValue: () => ({
      from: subDays(new Date(), 1),
      to: subDays(new Date(), 1)
    })
  },
  {
    label: 'Últimos 7 días',
    getValue: () => ({
      from: subDays(new Date(), 6),
      to: new Date()
    })
  },
  {
    label: 'Últimos 30 días',
    getValue: () => ({
      from: subDays(new Date(), 29),
      to: new Date()
    })
  },
  {
    label: 'Esta semana',
    getValue: () => ({
      from: startOfWeek(new Date(), { weekStartsOn: 1 }),
      to: endOfWeek(new Date(), { weekStartsOn: 1 })
    })
  },
  {
    label: 'Este mes',
    getValue: () => ({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date())
    })
  },
  {
    label: 'Próximos 7 días',
    getValue: () => ({
      from: new Date(),
      to: addDays(new Date(), 6)
    })
  },
  {
    label: 'Próximos 30 días',
    getValue: () => ({
      from: new Date(),
      to: addDays(new Date(), 29)
    })
  }
];

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  placeholder = "Seleccionar fechas",
  disabled = false,
  className
}) => {
  const [open, setOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState<DateRange>(value || { from: undefined, to: undefined });

  const formatDateRange = (range: DateRange) => {
    if (!range.from) return placeholder;

    if (!range.to) {
      return format(range.from, 'dd MMM yyyy', { locale: es });
    }

    if (range.from.toDateString() === range.to.toDateString()) {
      return format(range.from, 'dd MMM yyyy', { locale: es });
    }

    return `${format(range.from, 'dd MMM', { locale: es })} - ${format(range.to, 'dd MMM yyyy', { locale: es })}`;
  };

  const handlePresetSelect = (preset: typeof presetRanges[0]) => {
    const range = preset.getValue();
    setSelectedRange(range);
    if (onChange) {
      onChange(range);
    }
    setOpen(false);
  };

  const handleCustomDateSelect = (date: Date, type: 'from' | 'to') => {
    const newRange = { ...selectedRange };

    if (type === 'from') {
      newRange.from = date;
      if (newRange.to && date > newRange.to) {
        newRange.to = date;
      }
    } else {
      newRange.to = date;
      if (newRange.from && date < newRange.from) {
        newRange.from = date;
      }
    }

    setSelectedRange(newRange);
  };

  const handleApply = () => {
    if (onChange) {
      onChange(selectedRange);
    }
    setOpen(false);
  };

  const handleClear = () => {
    const clearedRange = { from: undefined, to: undefined };
    setSelectedRange(clearedRange);
    if (onChange) {
      onChange(clearedRange);
    }
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'justify-start text-left font-normal',
            !value?.from && 'text-muted-foreground',
            className
          )}
          disabled={disabled}
        >
          <Calendar className="mr-2 h-4 w-4" />
          {formatDateRange(value || selectedRange)}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0 bg-white border border-gray-200 rounded-lg shadow-lg" align="start">
        <div className="flex">
          {/* Presets */}
          <div className="w-48 p-3 border-r border-gray-200">
            <h4 className="font-medium text-sm text-gray-900 mb-3">Rangos rápidos</h4>
            <div className="space-y-1">
              {presetRanges.map((preset) => (
                <Button
                  key={preset.label}
                  variant="ghost"
                  className="w-full justify-start text-sm font-normal h-8"
                  onClick={() => handlePresetSelect(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Date Selection */}
          <div className="p-3">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">
                  Fecha de inicio
                </label>
                <input
                  type="date"
                  value={selectedRange.from ? format(selectedRange.from, 'yyyy-MM-dd') : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleCustomDateSelect(new Date(e.target.value), 'from');
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">
                  Fecha de fin
                </label>
                <input
                  type="date"
                  value={selectedRange.to ? format(selectedRange.to, 'yyyy-MM-dd') : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleCustomDateSelect(new Date(e.target.value), 'to');
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleClear}
                  className="flex-1"
                >
                  Limpiar
                </Button>
                <Button
                  size="sm"
                  onClick={handleApply}
                  className="flex-1 bg-cultivar-500 hover:bg-cultivar-600"
                  disabled={!selectedRange.from}
                >
                  Aplicar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default DateRangePicker;