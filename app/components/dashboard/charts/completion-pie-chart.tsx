"use client";

import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { cn } from '@/lib/utils';

interface CompletionData {
  name: string;
  value: number;
  color?: string;
  percentage?: number;
}

interface CompletionPieChartProps {
  data: CompletionData[];
  title?: string;
  height?: number;
  showPercentages?: boolean;
  showLegend?: boolean;
  showCenter?: boolean;
  centerText?: string;
  colorScheme?: 'default' | 'status' | 'custom';
  size?: 'sm' | 'md' | 'lg';
  variant?: 'pie' | 'donut';
  className?: string;
}

const defaultColors = [
  '#22c55e', // green
  '#f97316', // orange
  '#ef4444', // red
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#84cc16', // lime
  '#f59e0b', // amber
];

const statusColors = {
  'completado': '#22c55e',
  'completed': '#22c55e',
  'pendiente': '#f97316',
  'pending': '#f97316',
  'atrasado': '#ef4444',
  'late': '#ef4444',
  'overdue': '#ef4444',
  'cancelado': '#6b7280',
  'cancelled': '#6b7280',
  'en progreso': '#3b82f6',
  'in progress': '#3b82f6',
  'programado': '#8b5cf6',
  'scheduled': '#8b5cf6',
};

const sizeVariants = {
  sm: {
    outerRadius: 60,
    innerRadius: 25,
    height: 200
  },
  md: {
    outerRadius: 80,
    innerRadius: 35,
    height: 250
  },
  lg: {
    outerRadius: 100,
    innerRadius: 45,
    height: 300
  }
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
        <div className="flex items-center gap-2 mb-1">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: data.color }}
          />
          <span className="font-medium text-gray-900">{data.name}</span>
        </div>
        <div className="space-y-1">
          <p className="text-sm text-gray-600">
            Cantidad: <span className="font-semibold">{data.value.toLocaleString()}</span>
          </p>
          <p className="text-sm text-gray-600">
            Porcentaje: <span className="font-semibold">{data.percentage}%</span>
          </p>
        </div>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ payload }: any) => {
  return (
    <div className="flex flex-wrap justify-center gap-4 mt-4">
      {payload.map((entry: any, index: number) => (
        <div key={index} className="flex items-center gap-2 text-sm">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-700">{entry.value}</span>
          <span className="text-gray-500 text-xs">
            ({entry.payload.percentage}%)
          </span>
        </div>
      ))}
    </div>
  );
};

const CenterLabel = ({ viewBox, text, value, percentage }: any) => {
  const { cx, cy } = viewBox;
  return (
    <text x={cx} y={cy} className="recharts-text recharts-label" textAnchor="middle" dominantBaseline="central">
      <tspan x={cx} y={cy - 10} className="text-sm font-medium fill-gray-600">
        {text}
      </tspan>
      <tspan x={cx} y={cy + 10} className="text-lg font-bold fill-gray-900">
        {value}
      </tspan>
      {percentage && (
        <tspan x={cx} y={cy + 30} className="text-sm fill-gray-500">
          {percentage}%
        </tspan>
      )}
    </text>
  );
};

export const CompletionPieChart: React.FC<CompletionPieChartProps> = ({
  data,
  title = "Estado de Tareas",
  height,
  showPercentages = true,
  showLegend = true,
  showCenter = true,
  centerText = "Total",
  colorScheme = 'default',
  size = 'md',
  variant = 'donut',
  className
}) => {
  const sizeConfig = sizeVariants[size];
  const chartHeight = height || sizeConfig.height;

  // Calculate percentages and assign colors
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const processedData = data.map((item, index) => {
    let color = item.color;

    if (!color) {
      switch (colorScheme) {
        case 'status':
          color = statusColors[item.name.toLowerCase() as keyof typeof statusColors] || defaultColors[index % defaultColors.length];
          break;
        case 'custom':
          color = defaultColors[index % defaultColors.length];
          break;
        default:
          color = defaultColors[index % defaultColors.length];
      }
    }

    return {
      ...item,
      color,
      percentage: total > 0 ? Number(((item.value / total) * 100).toFixed(1)) : 0
    };
  });

  const innerRadius = variant === 'donut' ? sizeConfig.innerRadius : 0;

  // Calculate center values for donut chart
  const centerValue = total.toLocaleString();
  const mainCategory = processedData.find(item => item.value === Math.max(...processedData.map(d => d.value)));
  const mainPercentage = mainCategory?.percentage;

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <PieChart>
            <Pie
              data={processedData}
              cx="50%"
              cy="50%"
              outerRadius={sizeConfig.outerRadius}
              innerRadius={innerRadius}
              paddingAngle={2}
              dataKey="value"
              animationBegin={0}
              animationDuration={1000}
              label={showPercentages ? ({ percentage }) => `${percentage}%` : false}
              labelLine={false}
            >
              {processedData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  className="hover:opacity-80 transition-opacity cursor-pointer"
                />
              ))}

              {/* Center label for donut chart */}
              {showCenter && variant === 'donut' && (
                <text
                  x="50%"
                  y="50%"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-current"
                >
                  <tspan x="50%" y="47%" className="text-xs font-medium fill-gray-600">
                    {centerText}
                  </tspan>
                  <tspan x="50%" y="50%" className="text-lg font-bold fill-gray-900">
                    {centerValue}
                  </tspan>
                </text>
              )}
            </Pie>

            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend content={<CustomLegend />} />}
          </PieChart>
        </ResponsiveContainer>

        {/* Summary cards */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {processedData.map((item, index) => (
            <div
              key={index}
              className="flex flex-col items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-medium text-gray-600">
                  {item.name}
                </span>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg text-gray-900">
                  {item.value.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">
                  {item.percentage}%
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Additional insights */}
        <div className="mt-4 p-4 bg-cultivar-50 rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Total de elementos:</span>
            <span className="font-semibold text-gray-900">{total.toLocaleString()}</span>
          </div>
          {mainCategory && (
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-gray-600">Categoría principal:</span>
              <span className="font-semibold text-gray-900">
                {mainCategory.name} ({mainCategory.percentage}%)
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default CompletionPieChart;