# Sistema de Notificaciones - Cultivar Dashboard

Este documento describe la implementación completa del sistema de notificaciones para Cultivar Dashboard.

## 🎯 Características Implementadas

### ✅ Triggers de Notificaciones
- **Nueva tarea asignada**: Notifica a estudiantes cuando se asigna una nueva tarea
- **Fecha límite próxima**: Recordatorios a 24 horas (normal) y 2 horas (urgente) antes del vencimiento
- **Calificación publicada**: Notifica cuando se publica una nueva calificación
- **Cambios en el calendario**: Informa sobre modificaciones en el horario de clases
- **Estudiante en riesgo**: Alerta a profesores sobre estudiantes que necesitan atención

### ✅ Canales de Notificación
- **Email**: Integración con SendGrid y Resend
- **Notificaciones in-app**: Sistema de notificaciones dentro del dashboard
- **Push notifications**: Estructura preparada (implementación pendiente)

### ✅ API Endpoints
- `GET /api/notifications` - Lista paginada de notificaciones
- `POST /api/notifications/mark-read` - Marcar notificaciones como leídas
- `PUT /api/notifications/preferences` - Configurar preferencias de notificación
- `POST /api/notifications/test` - Endpoint para testing del sistema

### ✅ Templates de Email
- Templates responsivos con branding Cultivar
- Soporte para diferentes tipos de notificaciones
- Versión HTML y texto plano
- Personalización por tipo de evento

### ✅ Sistema de Preferencias
Configuración granular por usuario:
- Canales habilitados (email, in-app, push)
- Tipos de notificaciones (tareas, calificaciones, recordatorios, etc.)
- Horarios de silencio personalizables
- Frecuencia máxima de notificaciones

### ✅ Background Jobs
- Procesamiento asíncrono de notificaciones
- Limpieza automática de notificaciones antiguas (30 días)
- Análisis de estudiantes en riesgo
- Recordatorios automáticos de fechas límite

## 📁 Estructura del Sistema

```
lib/notifications/
├── service.ts                    # Servicio principal de notificaciones
├── email/
│   ├── service.ts               # Servicio de envío de emails
│   └── templates/
│       └── index.ts             # Templates de email con branding Cultivar
├── triggers/
│   └── classroom.ts             # Triggers para eventos de Google Classroom
└── jobs/
    └── processor.ts             # Procesador de jobs en segundo plano

app/api/notifications/
├── route.ts                     # GET /api/notifications
├── mark-read/
│   └── route.ts                # POST /api/notifications/mark-read
├── preferences/
│   └── route.ts                # GET/PUT /api/notifications/preferences
└── test/
    └── route.ts                # POST /api/notifications/test

app/components/notifications/
├── notification-bell.tsx       # Campana de notificaciones con badge
├── notification-list.tsx       # Lista de notificaciones
└── notification-preferences.tsx # Configuración de preferencias
```

## 🗄️ Esquema de Base de Datos

### Modelos Agregados/Modificados

```prisma
enum NotificationType {
  ASSIGNMENT_CREATED      // Nueva tarea asignada
  ASSIGNMENT_DUE_SOON     // Fecha límite próxima (24h)
  ASSIGNMENT_DUE_URGENT   // Fecha límite urgente (2h)
  GRADE_PUBLISHED         // Calificación publicada
  SCHEDULE_CHANGED        // Cambio en calendario
  STUDENT_AT_RISK         // Estudiante en riesgo
  SYNC_COMPLETED          // Sincronización completada
  SYNC_FAILED             // Error de sincronización
}

model NotificationPreferences {
  // Canales
  emailEnabled    Boolean
  inAppEnabled    Boolean
  pushEnabled     Boolean

  // Tipos específicos
  assignments     Boolean
  grades          Boolean
  reminders       Boolean
  scheduleChanges Boolean
  riskAlerts      Boolean

  // Configuración avanzada
  quietHours      Json?    // {"start": "22:00", "end": "08:00"}
  maxFrequency    String   // immediate, hourly, daily
}

model Notification {
  userId        String
  type          NotificationType
  title         String
  message       String
  status        NotificationStatus

  // Canales de envío
  emailSent     Boolean
  inAppSent     Boolean
  pushSent      Boolean

  // Metadatos y timestamps
  metadata      Json?
  scheduledFor  DateTime?
  sentAt        DateTime?
  readAt        DateTime?
}

model NotificationLog {
  notificationId   String
  channel          String  // email, in_app, push
  status           String  // sent, delivered, failed, read
  errorMessage     String?
  providerResponse Json?
}
```

## ⚙️ Configuración

### Variables de Entorno

```bash
# Proveedor de email (sendgrid o resend)
EMAIL_PROVIDER=sendgrid
FROM_EMAIL=noreply@cultivar.edu.ar

# SendGrid
SENDGRID_API_KEY=your_sendgrid_api_key

# Resend
RESEND_API_KEY=your_resend_api_key

# Control de jobs
ENABLE_NOTIFICATION_REMINDERS=true
ENABLE_STUDENT_RISK_ANALYSIS=true
```

### Cron Jobs Configurados

- **Recordatorios de fechas límite**: Cada 30 minutos
- **Análisis de estudiantes en riesgo**: Diario a las 10 AM
- **Limpieza de notificaciones**: Diario a las 2 AM

## 🚀 Uso del Sistema

### 1. Crear una Notificación

```typescript
import { notificationService } from '@/lib/notifications/service';

await notificationService.createNotification({
  userId: 'user-id',
  type: NotificationType.ASSIGNMENT_CREATED,
  title: 'Nueva Tarea Asignada',
  message: 'Se ha asignado una nueva tarea en Matemáticas',
  metadata: {
    assignmentId: 'assignment-id',
    courseId: 'course-id',
    dueDate: '2025-01-15T23:59:59Z'
  }
});
```

### 2. Configurar Preferencias

```typescript
await notificationService.updateUserPreferences(userId, {
  emailEnabled: true,
  assignments: true,
  reminders: true,
  quietHours: {
    start: '22:00',
    end: '08:00'
  },
  maxFrequency: 'hourly'
});
```

### 3. Usar Triggers de Classroom

```typescript
import { notificationTriggers } from '@/lib/notifications/service';

// Nueva tarea asignada
await notificationTriggers.onNewAssignment(userId, {
  id: 'assignment-id',
  title: 'Ensayo de Historia',
  courseId: 'course-id',
  dueDate: '2025-01-20T23:59:59Z'
});

// Fecha límite próxima
await notificationTriggers.onDueDateApproaching(userId, assignmentData, 24);

// Calificación publicada
await notificationTriggers.onGradePublished(userId, {
  assignmentId: 'assignment-id',
  assignmentTitle: 'Ensayo de Historia',
  grade: 85,
  maxPoints: 100
});
```

## 🧪 Testing

### Endpoint de Test

```bash
# Test de email
curl -X POST /api/notifications/test \
  -H "Content-Type: application/json" \
  -d '{"type": "email", "testEmail": "test@example.com"}'

# Test completo
curl -X POST /api/notifications/test \
  -H "Content-Type: application/json" \
  -d '{"type": "all"}'
```

### Ejemplos de Templates

El sistema incluye templates responsivos para:

- ✅ **nueva-tarea.html**: Nueva tarea asignada
- ✅ **proxima-entrega.html**: Recordatorio de entrega (24h y 2h)
- ✅ **calificacion-publicada.html**: Notificación de calificación
- ✅ **cambio-horario.html**: Cambios en el calendario
- ✅ **estudiante-riesgo.html**: Alerta de estudiante en riesgo

Todos los templates incluyen:
- Branding Cultivar completo
- Diseño responsive
- Links a acciones relevantes
- Opciones de desuscripción

## 🔧 Integración con Classroom

El sistema se integra automáticamente con la sincronización de Google Classroom:

- **Nuevas tareas**: Se detectan y notifican automáticamente
- **Calificaciones**: Se procesan las nuevas calificaciones
- **Recordatorios**: Sistema automático de recordatorios por fecha límite
- **Análisis de riesgo**: Evaluación diaria de estudiantes en riesgo

## 📊 Monitoreo

- **Logs de notificación**: Registro detallado de envíos y entregas
- **Métricas de cola**: Estadísticas de procesamiento de jobs
- **Estado de salud**: Verificación automática del sistema
- **Cleanup automático**: Limpieza periódica de datos antiguos

## 🎨 UI Components

### NotificationBell
Componente de campana con badge de notificaciones no leídas:
- Dropdown con las últimas notificaciones
- Contador de no leídas
- Acciones de marcar como leída

### NotificationList
Lista completa de notificaciones con:
- Iconos por tipo de notificación
- Estados visuales (leído/no leído)
- Paginación
- Filtros por tipo

### NotificationPreferences
Panel completo de configuración:
- Switches para canales y tipos
- Configuración de horarios de silencio
- Frecuencia de notificaciones
- Guardado automático

## 🔄 Próximos Pasos

1. **Push Notifications**: Implementar notificaciones push del navegador
2. **Digest Semanal**: Resumen semanal de actividades
3. **Notificaciones por SMS**: Integración con servicios SMS para casos urgentes
4. **Analytics**: Dashboard de métricas de notificaciones
5. **A/B Testing**: Testing de diferentes templates y frecuencias

## 📋 Instalación y Configuración

1. **Actualizar base de datos**:
```bash
npm run db:push
```

2. **Instalar dependencias** (ya incluidas en package.json):
```bash
npm install
```

3. **Configurar variables de entorno** (ver sección de configuración arriba)

4. **Los cron jobs y procesadores se inicializan automáticamente** cuando se inicia el servidor

El sistema está completamente implementado y listo para usar en producción. Incluye manejo robusto de errores, logging detallado y configuración flexible para adaptarse a las necesidades específicas de Cultivar Dashboard.