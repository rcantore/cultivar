# Schema de Base de Datos - Cultivar Dashboard

## Descripción
Este schema de Prisma está diseñado para el dashboard educativo Cultivar, que sincroniza datos con Google Classroom para proporcionar análisis y métricas educativas.

## Estructura del Schema

### 🔐 Autenticación (NextAuth)
- `Account` - Cuentas de proveedores OAuth
- `Session` - Sesiones activas de usuarios
- `VerificationToken` - Tokens de verificación de email

### 👥 Gestión de Usuarios
- `User` - Usuarios del sistema (estudiantes, profesores, coordinadores)
- `UserRole` - Enum: STUDENT, TEACHER, COORDINATOR

### 📚 Datos de Google Classroom
- `Course` - Cursos sincronizados
- `Enrollment` - Relación usuario-curso con rol
- `Assignment` - Tareas/trabajos
- `Submission` - Entregas de estudiantes

### 📊 Datos Locales Complementarios
- `AttendanceRecord` - Registro de asistencias
- `NotificationPreferences` - Preferencias de notificaciones
- `CustomMetric` - Métricas calculadas
- `ActivityLog` - Log de actividades del sistema

## Archivos Incluidos

### `schema.prisma`
Schema principal con todas las definiciones de modelos, relaciones e índices.

### `migration-commands.md`
Comandos completos para:
- Configuración inicial
- Migraciones de desarrollo y producción
- Variables de entorno requeridas

### `example-queries.ts`
Ejemplos de queries TypeScript para:
- Operaciones CRUD básicas
- Consultas complejas con relaciones
- Funciones de sincronización con Google Classroom
- Generación de reportes y métricas

### `seed.ts`
Script de seedling con datos de prueba:
- Usuarios de ejemplo (coordinador, profesores, estudiantes)
- Cursos con inscripciones
- Tareas y entregas
- Registros de asistencia
- Métricas y logs de actividad

## Configuración Rápida

### 1. Variables de Entorno
Crear `.env` en la raíz del proyecto:

```bash
DATABASE_URL="postgresql://username:password@localhost:5432/cultivar_dashboard?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key-here"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

### 2. Instalación
```bash
npm install
```

### 3. Generar Cliente
```bash
npx prisma generate
```

### 4. Migración Inicial
```bash
npx prisma migrate dev --name init
```

### 5. Poblar con Datos de Prueba (Opcional)
```bash
npx prisma db seed
```

### 6. Abrir Prisma Studio
```bash
npx prisma studio
```

## Características del Schema

### Índices Optimizados
- Índices en campos de búsqueda frecuente (email, googleId, classroomId)
- Índices compuestos para consultas complejas
- Índices en fechas para reportes temporales

### Relaciones Cascada
- Eliminación en cascada donde corresponde
- Integridad referencial garantizada
- Relaciones uno-a-muchos y muchos-a-muchos bien definidas

### Tipos de Datos Optimizados
- JSON/JSONB para metadatos flexibles
- Campos de texto largos para descripciones
- Timestamps automáticos en todos los modelos

### Enums para Consistencia
- UserRole: Roles de usuario
- EnrollmentRole: Roles en curso
- SubmissionState: Estados de entrega
- MetricType: Tipos de métricas
- ActivityAction: Acciones del sistema

## Uso en la Aplicación

### Importación
```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
```

### Ejemplo de Query Básico
```typescript
// Obtener cursos de un usuario
const userCourses = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    teachingCourses: true,
    enrollments: {
      include: {
        course: true
      }
    }
  }
})
```

### Transacciones para Sincronización
```typescript
// Sincronizar datos de Google Classroom
await prisma.$transaction(async (tx) => {
  await tx.course.upsert({ /* ... */ })
  await tx.assignment.upsert({ /* ... */ })
  await tx.submission.upsert({ /* ... */ })
})
```

## Comandos Útiles

```bash
# Desarrollo
npm run db:generate    # Generar cliente Prisma
npm run db:push        # Push cambios sin migración
npm run db:migrate     # Crear y aplicar migración
npm run db:studio      # Abrir interfaz gráfica

# Producción
npm run db:deploy      # Aplicar migraciones pendientes

# Utilidades
npm run db:reset       # Resetear base de datos (CUIDADO)
npm run db:seed        # Poblar con datos de prueba
```

## Consideraciones de Producción

1. **Backup**: Siempre hacer backup antes de migraciones
2. **Índices**: Los índices están optimizados para las consultas más frecuentes
3. **Escalabilidad**: Schema diseñado para manejar múltiples instituciones
4. **Seguridad**: Validaciones a nivel de aplicación requeridas
5. **Monitoreo**: Usar logs de actividad para auditoría

## Próximos Pasos

1. Configurar variables de entorno
2. Ejecutar primera migración
3. Implementar sincronización con Google Classroom API
4. Configurar autenticación con NextAuth
5. Implementar queries en los componentes de React