# Cultivar Dashboard Components

Sistema completo de componentes UI para los dashboards del proyecto Cultivar, implementado con React, TypeScript, Tailwind CSS y Recharts.

## Índice

1. [Componentes de Métricas y KPIs](#componentes-de-métricas-y-kpis)
2. [Componentes de Gráficos](#componentes-de-gráficos)
3. [Vistas de Dashboard](#vistas-de-dashboard)
4. [Componentes de Filtros](#componentes-de-filtros)
5. [Sistema de Notificaciones](#sistema-de-notificaciones)
6. [Componentes Auxiliares](#componentes-auxiliares)

## Componentes de Métricas y KPIs

### ProgressCard

Tarjeta que muestra progreso con animación y métricas.

```tsx
import { ProgressCard } from '@/components/dashboard';

<ProgressCard
  title="Progreso General"
  value={15}
  maxValue={20}
  percentage={75}
  trend="up"
  trendValue={5}
  description="Tareas completadas este mes"
  color="green"
  size="lg"
/>
```

### StatCard

Tarjeta de estadísticas con iconos y tendencias.

```tsx
import { StatCard } from '@/components/dashboard';
import { Users } from 'lucide-react';

<StatCard
  title="Total Estudiantes"
  value={245}
  icon={Users}
  color="blue"
  change={{
    value: 12,
    type: 'increase',
    period: 'vs mes anterior'
  }}
  description="estudiantes activos"
/>
```

### ProgressRing

Anillo de progreso circular con animaciones.

```tsx
import { ProgressRing, MultiProgressRing } from '@/components/dashboard';

// Ring simple
<ProgressRing
  percentage={85}
  size="lg"
  color="green"
  label="Completado"
  animated
/>

// Ring múltiple
<MultiProgressRing
  items={[
    { percentage: 85, color: 'green', label: 'Completado' },
    { percentage: 60, color: 'blue', label: 'En Progreso' },
    { percentage: 30, color: 'orange', label: 'Pendiente' }
  ]}
  showLegend
/>
```

### MetricBadge

Badges para mostrar estados y contadores.

```tsx
import { MetricBadge, BadgeGroup, StatusSummary } from '@/components/dashboard';

// Badge individual
<MetricBadge
  status="completed"
  count={5}
  variant="solid"
/>

// Grupo de badges
<BadgeGroup
  badges={[
    { status: 'completed', count: 15 },
    { status: 'pending', count: 8 },
    { status: 'late', count: 2 }
  ]}
  size="md"
/>

// Resumen de estados
<StatusSummary
  items={{
    completed: 15,
    pending: 8,
    late: 2,
    cancelled: 1
  }}
  showPercentages
/>
```

## Componentes de Gráficos

### ProgressChart

Gráfico de barras para mostrar progreso por materia.

```tsx
import { ProgressChart } from '@/components/dashboard';

const progressData = [
  { subject: 'Matemáticas', progress: 85, completed: 17, total: 20 },
  { subject: 'Historia', progress: 70, completed: 14, total: 20 },
  { subject: 'Ciencias', progress: 92, completed: 18, total: 20 }
];

<ProgressChart
  data={progressData}
  title="Progreso por Materia"
  showTarget
  showValues
  colorScheme="mixed"
  height={400}
/>
```

### TrendChart

Gráfico de líneas para mostrar tendencias en el tiempo.

```tsx
import { TrendChart } from '@/components/dashboard';

const trendData = [
  { date: '2024-01-01', value: 75, target: 80 },
  { date: '2024-01-15', value: 80, target: 80 },
  { date: '2024-02-01', value: 85, target: 80 }
];

<TrendChart
  data={trendData}
  title="Evolución del Rendimiento"
  type="area"
  showTarget
  color="green"
  valueFormatter={(value) => `${value}%`}
/>
```

### CompletionPieChart

Gráfico circular para mostrar distribución de estados.

```tsx
import { CompletionPieChart } from '@/components/dashboard';

const completionData = [
  { name: 'Completado', value: 15, color: '#22c55e' },
  { name: 'Pendiente', value: 8, color: '#f97316' },
  { name: 'Atrasado', value: 2, color: '#ef4444' }
];

<CompletionPieChart
  data={completionData}
  title="Estado de Tareas"
  variant="donut"
  showCenter
  showLegend
/>
```

### AssignmentCalendar

Calendario interactivo para mostrar entregas.

```tsx
import { AssignmentCalendar } from '@/components/dashboard';

const assignments = [
  {
    id: '1',
    title: 'Ensayo de Historia',
    subject: 'Historia',
    dueDate: '2024-03-15',
    status: 'pending',
    type: 'assignment'
  }
];

<AssignmentCalendar
  assignments={assignments}
  onDateSelect={(date) => console.log('Selected:', date)}
  onAssignmentClick={(assignment) => console.log('Clicked:', assignment)}
  showFilters
/>
```

## Vistas de Dashboard

### StudentDashboard

Dashboard completo para estudiantes.

```tsx
import { StudentDashboard } from '@/components/dashboard';

const studentData = {
  student: {
    id: '1',
    name: 'Juan Pérez',
    email: 'juan@ejemplo.com',
    course: 'Desarrollo Web',
    semester: '2024-1'
  },
  progress: {
    overall: 85,
    bySubject: [
      { subject: 'HTML/CSS', progress: 90, completed: 18, total: 20 },
      { subject: 'JavaScript', progress: 80, completed: 16, total: 20 }
    ]
  },
  assignments: [],
  performance: [],
  stats: {
    completedAssignments: 34,
    totalAssignments: 40,
    averageGrade: 8.5,
    currentStreak: 7,
    upcomingDeadlines: 3
  }
};

<StudentDashboard data={studentData} />
```

### TeacherDashboard

Dashboard completo para profesores.

```tsx
import { TeacherDashboard } from '@/components/dashboard';

const teacherData = {
  teacher: {
    id: '1',
    name: 'María González',
    email: 'maria@ejemplo.com',
    subjects: ['Matemáticas', 'Física']
  },
  classes: [],
  students: [],
  assignments: [],
  performance: [],
  stats: {
    totalStudents: 120,
    totalClasses: 5,
    activeAssignments: 8,
    pendingGrades: 15,
    averageClassProgress: 78
  }
};

<TeacherDashboard data={teacherData} />
```

### CoordinatorDashboard

Dashboard completo para coordinadores.

```tsx
import { CoordinatorDashboard } from '@/components/dashboard';

const coordinatorData = {
  coordinator: {
    id: '1',
    name: 'Carlos Ruiz',
    email: 'carlos@ejemplo.com',
    institution: 'Universidad Cultivar'
  },
  programs: [],
  teachers: [],
  performance: [],
  stats: {
    totalStudents: 500,
    totalTeachers: 25,
    totalPrograms: 8,
    averageInstitutionProgress: 82,
    activePrograms: 6,
    completionRate: 89,
    atRiskStudents: 12
  },
  trends: {
    studentGrowth: 15,
    teacherGrowth: 3,
    performanceChange: 8
  }
};

<CoordinatorDashboard data={coordinatorData} />
```

## Componentes de Filtros

### DateRangePicker

Selector de rango de fechas con presets.

```tsx
import { DateRangePicker } from '@/components/dashboard';

<DateRangePicker
  value={{ from: new Date(), to: undefined }}
  onChange={(range) => console.log('Range:', range)}
  placeholder="Seleccionar fechas"
/>
```

### CourseFilter

Filtro de materias con búsqueda y selección múltiple.

```tsx
import { CourseFilter } from '@/components/dashboard';

const courses = [
  {
    id: '1',
    name: 'Matemáticas Avanzadas',
    code: 'MAT301',
    teacher: 'Dr. Smith',
    students: 25,
    status: 'active'
  }
];

<CourseFilter
  courses={courses}
  selectedCourses={['1']}
  onChange={(selected) => console.log('Selected:', selected)}
  multiSelect
  showCounts
/>
```

### SearchBar

Barra de búsqueda con resultados y historial.

```tsx
import { SearchBar } from '@/components/dashboard';

const searchResults = [
  {
    id: '1',
    title: 'Juan Pérez',
    subtitle: 'Estudiante - Desarrollo Web',
    type: 'student',
    description: 'Último acceso: hace 2 horas'
  }
];

<SearchBar
  placeholder="Buscar estudiantes, tareas, materias..."
  results={searchResults}
  onSearch={(query) => console.log('Search:', query)}
  onResultSelect={(result) => console.log('Selected:', result)}
  showRecentSearches
/>
```

### FilterPanel

Panel lateral con múltiples filtros.

```tsx
import { FilterPanel } from '@/components/dashboard';

const filterSections = [
  {
    id: 'status',
    title: 'Estado',
    type: 'multi-select',
    options: [
      { id: 'active', label: 'Activo', value: 'active', count: 25 },
      { id: 'inactive', label: 'Inactivo', value: 'inactive', count: 5 }
    ]
  },
  {
    id: 'grade',
    title: 'Calificación',
    type: 'range',
    value: [0, 10]
  }
];

<FilterPanel
  sections={filterSections}
  onFilterChange={(sectionId, value) => console.log('Filter:', sectionId, value)}
  showApplyButton
  collapsible
/>
```

## Sistema de Notificaciones

### NotificationBell

Campana de notificaciones con contador y panel desplegable.

```tsx
import { NotificationBell } from '@/components/dashboard';

const notifications = [
  {
    id: '1',
    type: 'assignment',
    title: 'Nueva tarea asignada',
    message: 'Se ha asignado una nueva tarea de Matemáticas',
    timestamp: new Date(),
    read: false,
    priority: 'medium'
  }
];

<NotificationBell
  notifications={notifications}
  onNotificationClick={(notification) => console.log('Clicked:', notification)}
  onMarkAsRead={(id) => console.log('Mark as read:', id)}
  showCounter
  animateNewNotifications
/>
```

### NotificationList

Lista de notificaciones con agrupación y acciones.

```tsx
import { NotificationList } from '@/components/dashboard';

<NotificationList
  notifications={notifications}
  onNotificationClick={(notification) => console.log('Clicked:', notification)}
  onMarkAsRead={(id) => console.log('Mark as read:', id)}
  onDelete={(id) => console.log('Delete:', id)}
  groupByDate
  showActions
  variant="detailed"
/>
```

### NotificationCard

Tarjeta individual de notificación.

```tsx
import { NotificationCard } from '@/components/dashboard';

<NotificationCard
  notification={notifications[0]}
  onClick={(notification) => console.log('Clicked:', notification)}
  onMarkAsRead={(id) => console.log('Mark as read:', id)}
  variant="detailed"
  showActions
/>
```

### NotificationPreferences

Panel de configuración de notificaciones.

```tsx
import { NotificationPreferences } from '@/components/dashboard';

const preferences = {
  methods: [
    { id: 'browser', name: 'Navegador', icon: Bell, description: 'Notificaciones del navegador', enabled: true },
    { id: 'email', name: 'Email', icon: Mail, description: 'Correo electrónico', enabled: true }
  ],
  types: [
    {
      id: 'assignments',
      name: 'Tareas',
      description: 'Nuevas tareas y entregas',
      category: 'academic',
      methods: { browser: true, email: true, sms: false, push: true },
      priority: 'high'
    }
  ],
  quietHours: { enabled: true, start: '22:00', end: '08:00' },
  sound: true,
  frequency: 'important'
};

<NotificationPreferences
  preferences={preferences}
  onPreferencesChange={(prefs) => console.log('Changed:', prefs)}
  onSave={(prefs) => console.log('Saved:', prefs)}
/>
```

## Componentes Auxiliares

### LoadingSpinner

Spinners de carga con variantes del tema Cultivar.

```tsx
import {
  LoadingSpinner,
  PageLoader,
  ContentLoader,
  ButtonLoader,
  CardLoader,
  TableLoader
} from '@/components/dashboard';

// Spinner básico
<LoadingSpinner size="md" variant="cultivar" color="green" message="Cargando..." />

// Loader de página completa
<PageLoader message="Cargando dashboard..." />

// Loader de contenido
<ContentLoader message="Cargando datos..." />

// Loader para botones
<ButtonLoader size="sm" />

// Skeleton de tarjeta
<CardLoader className="h-32" />

// Skeleton de tabla
<TableLoader rows={5} columns={4} />
```

### EmptyState

Estados vacíos con ilustraciones y acciones.

```tsx
import {
  EmptyState,
  NoStudentsEmpty,
  NoAssignmentsEmpty,
  SearchEmpty,
  ErrorState
} from '@/components/dashboard';

// Estado vacío general
<EmptyState
  illustration="students"
  title="No hay estudiantes"
  description="Comienza agregando estudiantes a tu clase"
  action={{
    label: "Agregar Estudiante",
    onClick: () => console.log('Add student'),
    icon: Plus
  }}
/>

// Estados especializados
<NoStudentsEmpty onAddStudent={() => console.log('Add')} />
<NoAssignmentsEmpty onCreateAssignment={() => console.log('Create')} />
<SearchEmpty query="búsqueda" onClearSearch={() => console.log('Clear')} />
<ErrorState onRetry={() => console.log('Retry')} />
```

### ErrorBoundary

Manejo de errores en la interfaz.

```tsx
import { ErrorBoundary, withErrorBoundary } from '@/components/dashboard';

// Como wrapper
<ErrorBoundary
  onError={(error, errorInfo) => console.error('Error:', error)}
  showReload
  showReport
  level="component"
>
  <MiComponente />
</ErrorBoundary>

// Como HOC
const ComponenteConErrorBoundary = withErrorBoundary(MiComponente, {
  level: 'component',
  showReload: true
});
```

### TableView

Tabla completa con sorting, filtrado y paginación.

```tsx
import { TableView } from '@/components/dashboard';
import { Eye, Edit, Trash2 } from 'lucide-react';

const columns = [
  { id: 'name', header: 'Nombre', accessorKey: 'name', sortable: true },
  { id: 'email', header: 'Email', accessorKey: 'email', sortable: true },
  { id: 'status', header: 'Estado', accessorKey: 'status', filterable: true }
];

const actions = [
  { id: 'view', label: 'Ver', icon: Eye, onClick: (row) => console.log('View:', row) },
  { id: 'edit', label: 'Editar', icon: Edit, onClick: (row) => console.log('Edit:', row) },
  { id: 'delete', label: 'Eliminar', icon: Trash2, onClick: (row) => console.log('Delete:', row), variant: 'destructive' }
];

<TableView
  data={data}
  columns={columns}
  actions={actions}
  searchable
  sortable
  pagination
  pageSize={10}
  selectable
  onRowClick={(row) => console.log('Row clicked:', row)}
/>
```

## Tema y Personalización

Todos los componentes utilizan el tema Cultivar definido en `tailwind.config.js`:

- **Color principal**: `#22c55e` (green-500)
- **Gradientes**: De verde claro a verde oscuro
- **Iconos**: Lucide React
- **Animaciones**: CSS transitions y Tailwind animations
- **Responsive**: Mobile-first design

## Tipos TypeScript

Todos los componentes incluyen tipos TypeScript completos para mejor desarrollo y documentación automática.

## Instalación y Uso

```bash
# Las dependencias ya están incluidas en package.json
npm install

# Importar componentes
import { StudentDashboard, ProgressCard, NotificationBell } from '@/components/dashboard';
```

## Contribución

Cuando agregues nuevos componentes:

1. Incluye tipos TypeScript completos
2. Agrega documentación con ejemplos
3. Mantén la consistencia con el tema Cultivar
4. Incluye tests si es necesario
5. Actualiza este README

## Notas de Desarrollo

- Los componentes utilizan `"use client"` para compatibilidad con Next.js App Router
- Se incluye manejo de errores y estados de loading
- Todos los componentes son completamente responsivos
- Se utilizan las mejores prácticas de accesibilidad