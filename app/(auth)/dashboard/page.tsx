import React from 'react';
import { Users, TrendingUp, BookOpen, Target } from 'lucide-react';

const stats = [
  {
    name: 'Emprendedores Activos',
    value: '42',
    change: '+12%',
    changeType: 'positive',
    icon: Users,
  },
  {
    name: 'Programas en Curso',
    value: '8',
    change: '+2',
    changeType: 'positive',
    icon: BookOpen,
  },
  {
    name: 'Tasa de Éxito',
    value: '73%',
    change: '+5%',
    changeType: 'positive',
    icon: TrendingUp,
  },
  {
    name: 'Objetivos Completados',
    value: '156',
    change: '+23',
    changeType: 'positive',
    icon: Target,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg cultivar-shadow p-6">
        <div className="cultivar-gradient rounded-lg p-6 text-white">
          <h1 className="text-3xl font-bold mb-2">¡Bienvenido a Cultivar!</h1>
          <p className="text-cultivar-50 text-lg">
            Dashboard del Semillero de Emprendimiento Digital
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(stat => (
          <div
            key={stat.name}
            className="bg-white dark:bg-gray-800 rounded-lg cultivar-shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="cultivar-gradient rounded-lg p-3">
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {stat.name}
                </p>
                <div className="flex items-baseline">
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="ml-2 text-sm font-medium text-cultivar-600">
                    {stat.change}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bg-white dark:bg-gray-800 rounded-lg cultivar-shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Acciones Rápidas
          </h3>
          <div className="space-y-3">
            <button className="w-full text-left p-3 rounded-lg border cultivar-border hover:bg-cultivar-50 dark:hover:bg-cultivar-950 transition-colors">
              <div className="flex items-center">
                <Users className="h-5 w-5 text-cultivar-600 mr-3" />
                <span className="text-gray-900 dark:text-white">
                  Registrar nuevo emprendedor
                </span>
              </div>
            </button>
            <button className="w-full text-left p-3 rounded-lg border cultivar-border hover:bg-cultivar-50 dark:hover:bg-cultivar-950 transition-colors">
              <div className="flex items-center">
                <BookOpen className="h-5 w-5 text-cultivar-600 mr-3" />
                <span className="text-gray-900 dark:text-white">Crear nuevo programa</span>
              </div>
            </button>
            <button className="w-full text-left p-3 rounded-lg border cultivar-border hover:bg-cultivar-50 dark:hover:bg-cultivar-950 transition-colors">
              <div className="flex items-center">
                <Target className="h-5 w-5 text-cultivar-600 mr-3" />
                <span className="text-gray-900 dark:text-white">Definir objetivos</span>
              </div>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg cultivar-shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Próximos Eventos
          </h3>
          <div className="space-y-3">
            <div className="p-3 rounded-lg border cultivar-border">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    Mentoría Grupal
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Sesión de seguimiento semanal
                  </p>
                </div>
                <span className="text-xs text-cultivar-600 bg-cultivar-50 dark:bg-cultivar-950 px-2 py-1 rounded">
                  Hoy 2:00 PM
                </span>
              </div>
            </div>
            <div className="p-3 rounded-lg border cultivar-border">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    Workshop de Marketing Digital
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Estrategias de crecimiento
                  </p>
                </div>
                <span className="text-xs text-cultivar-600 bg-cultivar-50 dark:bg-cultivar-950 px-2 py-1 rounded">
                  Mañana 10:00 AM
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}