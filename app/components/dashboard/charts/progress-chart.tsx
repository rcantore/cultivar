"use client";

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { cn } from '@/lib/utils';

interface ProgressData {
  subject: string;
  progress: number;
  target?: number;
  completed?: number;
  total?: number;
  color?: string;
}

interface ProgressChartProps {
  data: ProgressData[];
  title?: string;
  height?: number;
  showTarget?: boolean;
  showValues?: boolean;
  colorScheme?: 'green' | 'blue' | 'mixed';
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

const colorSchemes = {
  green: {
    primary: '#22c55e',
    secondary: '#86efac',
    target: '#16a34a',
    background: '#f0fdf4'
  },
  blue: {
    primary: '#3b82f6',
    secondary: '#93c5fd',
    target: '#1d4ed8',
    background: '#eff6ff'
  },
  mixed: {
    colors: [
      '#22c55e', // green
      '#3b82f6', // blue
      '#8b5cf6', // purple
      '#f59e0b', // amber
      '#ef4444', // red
      '#06b6d4', // cyan
      '#f97316', // orange
      '#84cc16', // lime
    ]
  }
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
        <p className="font-medium text-gray-900">{label}</p>
        <div className="space-y-1 mt-1">
          <p className="text-sm text-cultivar-600">
            Progreso: <span className="font-semibold">{data.progress}%</span>
          </p>
          {data.completed && data.total && (
            <p className="text-sm text-gray-600">
              Completado: {data.completed} de {data.total}
            </p>
          )}
          {data.target && (
            <p className="text-sm text-blue-600">
              Meta: <span className="font-semibold">{data.target}%</span>
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

const CustomLegend = (props: any) => {
  const { payload } = props;
  return (
    <div className="flex justify-center gap-4 mt-4">
      {payload.map((entry: any, index: number) => (
        <div key={index} className="flex items-center gap-2 text-sm">
          <div
            className="w-3 h-3 rounded-sm"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export const ProgressChart: React.FC<ProgressChartProps> = ({
  data,
  title = "Progreso por Materia",
  height = 300,
  showTarget = false,
  showValues = false,
  colorScheme = 'green',
  orientation = 'vertical',
  className
}) => {
  const colors = colorSchemes[colorScheme];

  const getBarColor = (index: number, dataItem: ProgressData) => {
    if (dataItem.color) return dataItem.color;

    if (colorScheme === 'mixed') {
      return colorSchemes.mixed.colors[index % colorSchemes.mixed.colors.length];
    }

    return colors.primary;
  };

  const maxValue = Math.max(...data.map(d => Math.max(d.progress, d.target || 0))) + 10;

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          {orientation === 'horizontal' ? (
            <BarChart
              data={data}
              layout="horizontal"
              margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis
                type="number"
                domain={[0, maxValue]}
                tickFormatter={(value) => `${value}%`}
              />
              <YAxis
                type="category"
                dataKey="subject"
                width={90}
                tick={{ fontSize: 12 }}
              />
              <Tooltip content={<CustomTooltip />} />
              {showTarget && <Legend content={<CustomLegend />} />}

              <Bar
                dataKey="progress"
                name="Progreso Actual"
                radius={[0, 4, 4, 0]}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={getBarColor(index, entry)}
                  />
                ))}
              </Bar>

              {showTarget && (
                <Bar
                  dataKey="target"
                  name="Meta"
                  fill={colors.target}
                  radius={[0, 4, 4, 0]}
                  opacity={0.6}
                />
              )}
            </BarChart>
          ) : (
            <BarChart
              data={data}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis
                dataKey="subject"
                angle={-45}
                textAnchor="end"
                height={60}
                tick={{ fontSize: 12 }}
              />
              <YAxis
                domain={[0, maxValue]}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip content={<CustomTooltip />} />
              {showTarget && <Legend content={<CustomLegend />} />}

              <Bar
                dataKey="progress"
                name="Progreso Actual"
                radius={[4, 4, 0, 0]}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={getBarColor(index, entry)}
                  />
                ))}
              </Bar>

              {showTarget && (
                <Bar
                  dataKey="target"
                  name="Meta"
                  fill={colors.target}
                  radius={[4, 4, 0, 0]}
                  opacity={0.6}
                />
              )}
            </BarChart>
          )}
        </ResponsiveContainer>

        {showValues && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {data.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-xs"
              >
                <span className="font-medium text-gray-700">
                  {item.subject}
                </span>
                <span className="font-bold text-cultivar-600">
                  {item.progress}%
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProgressChart;