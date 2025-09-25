# Google Classroom API Integration - Cultivar Dashboard

## Descripción General

Esta integración permite sincronizar datos de Google Classroom con la base de datos local del dashboard Cultivar. Incluye funcionalidades completas de autenticación OAuth, sincronización automática, caché Redis, y sistema de trabajos en segundo plano.

## Características Implementadas

### ✅ 1. Cliente Google Classroom
- Configuración OAuth2 con autenticación automática
- Manejo de tokens de acceso y refresh
- Rate limiting inteligente (100 RPM por defecto)
- Retry logic con backoff exponencial
- Validación de scopes requeridos

### ✅ 2. Funciones de Sincronización
- `syncCourses()`: Obtener y persistir cursos del usuario
- `syncEnrollments()`: Sincronizar estudiantes y profesores
- `syncAssignments()`: Obtener tareas y metadata
- `syncSubmissions()`: Estados de entrega y calificaciones
- `syncAll()`: Sincronización completa

### ✅ 3. API Endpoints
- `POST /api/sync/courses` - Sincronizar cursos
- `POST /api/sync/assignments` - Sincronizar tareas
- `POST /api/sync/all` - Sincronización completa
- `GET /api/classroom/[courseId]` - Detalles de curso específico

### ✅ 4. Sistema de Caché Redis
- Caché de datos de Classroom (TTL 15 min por defecto)
- Estrategias de invalidación inteligentes
- Fallback automático a base de datos
- Estadísticas de cache hit rate

### ✅ 5. Sistema de Trabajos Automáticos
- Cron job cada 15 minutos para sincronización completa
- Cron job cada 5 minutos para tareas (más críticas)
- Queue system con Bull para procesamiento distribuido
- Limpieza automática de trabajos antiguos

### ✅ 6. Utilidades y Helpers
- Transformers bidireccionales Classroom ↔ Prisma
- Schemas de validación con Zod
- Error handling personalizado con clases específicas
- Métricas y monitoring básico
- Logging estructurado

## Estructura de Archivos

```
lib/google-classroom/
├── client.ts          # Cliente OAuth y configuración
├── sync.ts            # Funciones de sincronización
├── schemas.ts         # Validación con Zod
├── transformers.ts    # Conversión de datos
├── errors.ts          # Manejo de errores
├── utils.ts           # Utilidades y métricas
└── index.ts           # Punto de entrada principal

lib/redis/
├── client.ts          # Cliente Redis
└── cache.ts           # Sistema de caché

lib/jobs/
├── queue.ts           # Sistema de colas Bull
└── scheduler.ts       # Cron jobs

app/api/
├── sync/
│   ├── courses/route.ts
│   ├── assignments/route.ts
│   └── all/route.ts
└── classroom/
    └── [courseId]/route.ts
```

## Configuración Requerida

### Variables de Entorno

```bash
# Google OAuth
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# Google Cloud
GOOGLE_CLOUD_PROJECT_ID=your-project-id

# Redis (Opcional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-password # Si es necesario
REDIS_DB=0

# Configuraciones adicionales
RATE_LIMIT_RPM=100
GOOGLE_API_TIMEOUT=10000
CACHE_TTL=900
ENABLE_AUTO_SYNC=true
ENABLE_ASSIGNMENTS_AUTO_SYNC=true
TIMEZONE=America/Argentina/Buenos_Aires
```

### Scopes de Google Classroom

Los siguientes scopes están configurados automáticamente:

- `classroom.courses.readonly`
- `classroom.rosters.readonly`
- `classroom.coursework.students.readonly`
- `classroom.student-submissions.students.readonly`

## Instalación

### 1. Instalar Dependencias

```bash
npm install googleapis ioredis bull node-cron
npm install --save-dev @types/ioredis @types/bull @types/node-cron
```

### 2. Configurar Google Cloud Console

1. Crear un proyecto en Google Cloud Console
2. Habilitar la Google Classroom API
3. Crear credenciales OAuth 2.0
4. Configurar URLs de redirección
5. Agregar las credenciales al `.env.local`

### 3. Configurar Redis (Opcional pero Recomendado)

```bash
# Usando Docker
docker run -d --name redis-cultivar -p 6379:6379 redis:7-alpine

# O instalar localmente
brew install redis  # macOS
sudo apt install redis # Ubuntu
```

### 4. Actualizar Prisma Schema

El schema ya incluye todos los modelos necesarios para Google Classroom.

## Uso

### Inicialización Automática

La integración se inicializa automáticamente al importar el módulo:

```typescript
import { initializeClassroom } from '@/lib/google-classroom';
```

### Sincronización Manual

```typescript
import { quickSync } from '@/lib/google-classroom';

// Sincronización completa
const result = await quickSync(session, { syncType: 'all' });

// Solo cursos
const coursesResult = await quickSync(session, { syncType: 'courses' });

// Solo tareas de un curso específico
const assignmentsResult = await quickSync(session, {
  syncType: 'assignments',
  courseId: 'course-id'
});
```

### API REST

```bash
# Sincronizar todos los datos
curl -X POST /api/sync/all \
  -H "Authorization: Bearer token" \
  -H "Content-Type: application/json" \
  -d '{"force": true}'

# Obtener detalles de un curso
curl -X GET /api/classroom/course-id \
  -H "Authorization: Bearer token"
```

### Caché

```typescript
import { getCachedCourses, invalidateCourseCache } from '@/lib/google-classroom';

// Obtener cursos con cache
const courses = await getCachedCourses(userId, { fallbackToDb: true });

// Invalidar cache
await invalidateCourseCache(courseId);
```

## Monitoreo y Métricas

### Estado del Sistema

```typescript
import { getSystemStatus } from '@/lib/google-classroom';

const status = await getSystemStatus();
console.log(status);
```

### Métricas de Classroom

```typescript
import { collectClassroomMetrics } from '@/lib/google-classroom';

const metrics = await collectClassroomMetrics();
console.log(metrics);
```

### Estadísticas de Colas

```typescript
import { getQueueStats } from '@/lib/google-classroom';

const queueStats = await getQueueStats();
console.log(queueStats);
```

## Manejo de Errores

La integración incluye clases de error específicas:

```typescript
import {
  ClassroomAuthError,
  ClassroomRateLimitError,
  ClassroomPermissionError,
  isRecoverableError
} from '@/lib/google-classroom';

try {
  await syncCourses(config);
} catch (error) {
  if (error instanceof ClassroomRateLimitError) {
    console.log(`Rate limited. Retry after: ${error.retryAfter}ms`);
  } else if (isRecoverableError(error)) {
    // Reintentar automáticamente
  } else {
    // Error crítico
  }
}
```

## Programación de Trabajos

### Cron Jobs Automáticos

- **Sincronización completa**: Cada 15 minutos
- **Sincronización de tareas**: Cada 5 minutos
- **Limpieza de datos**: Cada 6 horas
- **Verificación de salud**: Cada hora
- **Respaldo de estadísticas**: Diariamente a las 2 AM

### Trabajos Manuales

```typescript
import { scheduleSyncJob } from '@/lib/google-classroom';

await scheduleSyncJob({
  userId: 'user-id',
  userEmail: 'user@example.com',
  accessToken: 'token',
  syncType: 'assignments',
  triggeredBy: 'manual'
});
```

## Consideraciones de Rendimiento

### Rate Limiting
- Máximo 100 requests por minuto por defecto
- Distribución inteligente de requests
- Backoff exponencial en errores

### Caché
- TTL de 15 minutos para datos frecuentes
- Invalidación selectiva por entidad
- Fallback automático a base de datos

### Base de Datos
- Operaciones upsert para evitar duplicados
- Índices optimizados para consultas frecuentes
- Batch processing para grandes volúmenes

## Troubleshooting

### Errores Comunes

1. **Error 401**: Verificar credenciales OAuth
2. **Error 403**: Verificar scopes de Google Classroom
3. **Error 429**: Rate limit excedido, esperar retry
4. **Redis connection failed**: Verificar configuración Redis

### Debugging

```bash
# Habilitar logs detallados
DEBUG=true
LOG_LEVEL=debug
NEXTAUTH_DEBUG=true
```

### Validación de Configuración

```typescript
import { validateEnvironment } from '@/lib/google-classroom';

const validation = validateEnvironment();
if (!validation.isValid) {
  console.error('Missing config:', validation.missing);
}
```

## Próximos Pasos

1. **Webhooks**: Implementar webhooks de Google Classroom para actualizaciones en tiempo real
2. **Analytics**: Dashboard de métricas avanzadas
3. **Notifications**: Sistema de notificaciones push/email
4. **Export/Import**: Funcionalidades de exportación de datos
5. **Multi-tenant**: Soporte para múltiples organizaciones

## Soporte

Para problemas o preguntas sobre la integración:

1. Revisar los logs de la aplicación
2. Verificar el estado del sistema con `getSystemStatus()`
3. Consultar la documentación de Google Classroom API
4. Revisar las métricas de performance

---

**Implementado con ❤️ para el proyecto Cultivar Dashboard**