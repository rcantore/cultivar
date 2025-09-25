"use client";

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  AreaChart
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface TrendData {
  date: string;
  value: number;
  target?: number;
  previous?: number;
  label?: string;
}

interface TrendChartProps {
  data: TrendData[];
  title?: string;
  height?: number;
  type?: 'line' | 'area';
  showTarget?: boolean;
  showPrevious?: boolean;
  color?: 'green' | 'blue' | 'purple' | 'orange';
  dateFormat?: string;
  valueFormatter?: (value: number) => string;
  className?: string;
}

const colorSchemes = {
  green: {
    primary: '#22c55e',
    secondary: '#86efac',
    target: '#16a34a',
    previous: '#d1d5db',
    gradient: ['#22c55e20', '#22c55e05']
  },
  blue: {
    primary: '#3b82f6',
    secondary: '#93c5fd',
    target: '#1d4ed8',
    previous: '#d1d5db',
    gradient: ['#3b82f620', '#3b82f605']
  },
  purple: {
    primary: '#8b5cf6',
    secondary: '#c4b5fd',
    target: '#7c3aed',
    previous: '#d1d5db',
    gradient: ['#8b5cf620', '#8b5cf605']
  },
  orange: {
    primary: '#f97316',
    secondary: '#fdba74',
    target: '#ea580c',
    previous: '#d1d5db',
    gradient: ['#f9731620', '#f9731605']
  }
};

const CustomTooltip = ({ active, payload, label, valueFormatter }: any) => {
  if (active && payload && payload.length) {
    const formatDate = (dateString: string) => {
      try {
        const date = parseISO(dateString);
        return format(date, 'dd MMM yyyy', { locale: es });
      } catch {
        return dateString;
      }
    };

    return (
      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
        <p className="font-medium text-gray-900 mb-2">
          {formatDate(label)}
        </p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-gray-600">{entry.name}:</span>
              </div>
              <span className="font-semibold text-gray-900">
                {valueFormatter ? valueFormatter(entry.value) : entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ payload }: any) => {
  return (
    <div className="flex justify-center gap-4 mt-4">
      {payload.map((entry: any, index: number) => (
        <div key={index} className="flex items-center gap-2 text-sm">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  title = "Tendencia de Rendimiento",
  height = 300,
  type = 'line',
  showTarget = false,
  showPrevious = false,
  color = 'green',
  dateFormat = 'MMM dd',
  valueFormatter,
  className
}) => {
  const colors = colorSchemes[color];

  const formatXAxisTick = (tickItem: string) => {
    try {
      const date = parseISO(tickItem);
      return format(date, dateFormat, { locale: es });
    } catch {
      return tickItem;
    }
  };

  const formatYAxisTick = (value: number) => {
    return valueFormatter ? valueFormatter(value) : value.toString();
  };

  const maxValue = Math.max(
    ...data.map(d => Math.max(
      d.value,
      d.target || 0,
      d.previous || 0
    ))
  );

  const minValue = Math.min(
    ...data.map(d => Math.min(
      d.value,
      d.target || Infinity,
      d.previous || Infinity
    ))
  );

  const yAxisDomain = [
    Math.max(0, minValue - (maxValue - minValue) * 0.1),
    maxValue + (maxValue - minValue) * 0.1
  ];

  const ChartComponent = type === 'area' ? AreaChart : LineChart;

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          <ChartComponent
            data={data}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              dataKey="date"
              tickFormatter={formatXAxisTick}
              tick={{ fontSize: 12 }}
            />
            <YAxis
              domain={yAxisDomain}
              tickFormatter={formatYAxisTick}
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              content={(props) => (
                <CustomTooltip {...props} valueFormatter={valueFormatter} />
              )}
            />
            <Legend content={<CustomLegend />} />

            {/* Previous period line (if available) */}
            {showPrevious && (
              type === 'area' ? (
                <Area
                  type="monotone"
                  dataKey="previous"
                  name="Período Anterior"
                  stroke={colors.previous}
                  fill="transparent"
                  strokeDasharray="5 5"
                  dot={{ fill: colors.previous, strokeWidth: 0, r: 3 }}
                />
              ) : (
                <Line
                  type="monotone"
                  dataKey="previous"
                  name="Período Anterior"
                  stroke={colors.previous}
                  strokeDasharray="5 5"
                  dot={{ fill: colors.previous, strokeWidth: 0, r: 3 }}
                  activeDot={{ r: 5, fill: colors.previous }}
                />
              )
            )}

            {/* Target line (if available) */}
            {showTarget && (
              type === 'area' ? (
                <Area
                  type="monotone"
                  dataKey="target"
                  name="Meta"
                  stroke={colors.target}
                  fill="transparent"
                  strokeWidth={2}
                  strokeDasharray="8 4"
                  dot={{ fill: colors.target, strokeWidth: 0, r: 3 }}
                />
              ) : (
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Meta"
                  stroke={colors.target}
                  strokeWidth={2}
                  strokeDasharray="8 4"
                  dot={{ fill: colors.target, strokeWidth: 0, r: 3 }}
                  activeDot={{ r: 5, fill: colors.target }}
                />
              )
            )}

            {/* Main data line/area */}
            {type === 'area' ? (
              <Area
                type="monotone"
                dataKey="value"
                name="Rendimiento Actual"
                stroke={colors.primary}
                fill={`url(#gradient-${color})`}
                strokeWidth={3}
                dot={{ fill: colors.primary, strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, fill: colors.primary, strokeWidth: 2, stroke: '#fff' }}
              />
            ) : (
              <Line
                type="monotone"
                dataKey="value"
                name="Rendimiento Actual"
                stroke={colors.primary}
                strokeWidth={3}
                dot={{ fill: colors.primary, strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, fill: colors.primary, strokeWidth: 2, stroke: '#fff' }}
              />
            )}

            {/* Gradient definition for area chart */}
            {type === 'area' && (
              <defs>
                <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.primary} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors.primary} stopOpacity={0.05} />
                </linearGradient>
              </defs>
            )}
          </ChartComponent>
        </ResponsiveContainer>

        {/* Summary Statistics */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Actual</div>
            <div className="font-bold text-gray-900">
              {valueFormatter
                ? valueFormatter(data[data.length - 1]?.value || 0)
                : data[data.length - 1]?.value || 0
              }
            </div>
          </div>

          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Promedio</div>
            <div className="font-bold text-gray-900">
              {(() => {
                const avg = data.reduce((sum, item) => sum + item.value, 0) / data.length;
                return valueFormatter ? valueFormatter(avg) : Math.round(avg);
              })()}
            </div>
          </div>

          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Máximo</div>
            <div className="font-bold text-gray-900">
              {(() => {
                const max = Math.max(...data.map(d => d.value));
                return valueFormatter ? valueFormatter(max) : max;
              })()}
            </div>
          </div>

          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Tendencia</div>
            <div className={cn(
              'font-bold',
              data.length > 1 && data[data.length - 1].value > data[data.length - 2].value
                ? 'text-cultivar-600'
                : data.length > 1 && data[data.length - 1].value < data[data.length - 2].value
                  ? 'text-red-600'
                  : 'text-gray-600'
            )}>
              {data.length > 1
                ? data[data.length - 1].value > data[data.length - 2].value
                  ? '↗ Creciendo'
                  : data[data.length - 1].value < data[data.length - 2].value
                    ? '↘ Bajando'
                    : '→ Estable'
                : '→ N/A'
              }
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default TrendChart;