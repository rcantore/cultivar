// Metrics and KPIs Components
export * from './metrics';

// Chart Components
export * from './charts';

// Dashboard Views
export * from './views';

// Filter and Search Components
export * from './filters';

// Notification System Components
export * from './notifications';

// Auxiliary UI Components
export * from './ui';

// Main exports for easy access
export {
  // Metrics
  ProgressCard,
  StatCard,
  ProgressRing,
  MultiProgressRing,
  MetricBadge,
  BadgeGroup,
  StatusSummary,

  // Charts
  ProgressChart,
  TrendChart,
  CompletionPieChart,
  AssignmentCalendar,

  // Views
  StudentDashboard,
  TeacherDashboard,
  CoordinatorDashboard,

  // Filters
  DateRangePicker,
  CourseFilter,
  SearchBar,
  FilterPanel,

  // Notifications
  NotificationBell,
  NotificationList,
  NotificationCard,
  NotificationPreferences,

  // UI Components
  LoadingSpinner,
  EmptyState,
  ErrorBoundary,
  TableView
} from './index';