# Documentación de Autenticación - Cultivar Dashboard

## Resumen de la Implementación

Esta documentación describe la implementación completa de autenticación con NextAuth.js para el proyecto Cultivar Dashboard, incluyendo integración con Google OAuth, manejo de roles, y protección de rutas.

## Características Implementadas

### ✅ Configuración NextAuth.js
- **Google OAuth Provider** con scopes de Google Classroom
- **Prisma Adapter** para persistencia de sesiones
- **JWT Strategy** para manejo de tokens
- **Custom Pages** para login/error/unauthorized
- **Callbacks personalizados** para roles y datos adicionales

### ✅ Sistema de Roles
- **STUDENT**: Acceso básico a contenido estudiantil
- **TEACHER**: Acceso a gestión de cursos y estudiantes
- **COORDINATOR**: Acceso completo administrativo

### ✅ Componentes de Autenticación
- **LoginButton**: Botón de inicio de sesión con Google
- **UserAvatar**: Avatar con dropdown de usuario
- **SignOutButton**: Botón de cierre con confirmación
- **AuthGuard**: Componente para proteger rutas

### ✅ Páginas de Autenticación
- **/auth/login**: Página de inicio de sesión con branding Cultivar
- **/auth/error**: Manejo de errores de autenticación
- **/auth/unauthorized**: Acceso denegado por rol

### ✅ Middleware de Protección
- Protección automática de rutas `/dashboard/*`
- Redirección por roles a dashboards específicos
- Manejo de usuarios no autenticados

## Estructura de Archivos

```
app/
├── api/auth/[...nextauth]/route.ts     # Configuración NextAuth
├── auth/
│   ├── login/page.tsx                  # Página de login
│   ├── error/page.tsx                  # Página de errores
│   └── unauthorized/page.tsx           # Página de acceso denegado
├── components/
│   ├── auth/
│   │   ├── auth-guard.tsx              # Componente de protección
│   │   ├── login-button.tsx            # Botón de login
│   │   ├── user-avatar.tsx             # Avatar de usuario
│   │   ├── sign-out-button.tsx         # Botón de logout
│   │   └── index.ts                    # Exportaciones
│   ├── providers/
│   │   └── session-provider.tsx        # Provider de sesión
│   └── ui/
│       └── alert-dialog.tsx            # Componente de diálogo
├── layout.tsx                          # Layout principal con SessionProvider
lib/
├── auth.ts                             # Utilidades de autenticación
└── utils.ts                            # Utilidades generales
types/
└── next-auth.d.ts                      # Tipos extendidos de NextAuth
middleware.ts                           # Middleware de protección
prisma/
└── schema.prisma                       # Schema de base de datos
```

## Configuración de Variables de Entorno

### Variables Requeridas (archivo .env.local)

```bash
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-32-characters-minimum

# Google OAuth Credentials
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-google-client-secret

# Database
DATABASE_URL="postgresql://usuario:password@host:5432/database?schema=public"
```

### Configuración de Google Cloud Console

1. **Crear proyecto en Google Cloud Console**
   - Ve a [Google Cloud Console](https://console.cloud.google.com/)
   - Crea un nuevo proyecto o selecciona uno existente

2. **Habilitar APIs necesarias**
   ```
   - Google+ API
   - Google Classroom API
   - Google People API
   ```

3. **Configurar OAuth 2.0**
   - Ve a "Credenciales" > "Crear credenciales" > "ID de cliente OAuth 2.0"
   - Tipo de aplicación: Aplicación web
   - URIs de redirección autorizados:
     ```
     http://localhost:3000/api/auth/callback/google
     https://tu-dominio.com/api/auth/callback/google
     ```

4. **Scopes de Google Classroom configurados**
   ```
   openid profile email
   https://www.googleapis.com/auth/classroom.courses.readonly
   https://www.googleapis.com/auth/classroom.rosters.readonly
   https://www.googleapis.com/auth/classroom.coursework.students
   https://www.googleapis.com/auth/classroom.coursework.me
   https://www.googleapis.com/auth/classroom.announcements.readonly
   ```

## Uso de los Componentes

### LoginButton
```tsx
import { LoginButton } from "@/app/components/auth"

<LoginButton
  callbackUrl="/dashboard"
  className="w-full"
/>
```

### AuthGuard para proteger rutas
```tsx
import { AuthGuard, TeacherGuard } from "@/app/components/auth"

// Protección general con autenticación
<AuthGuard>
  <div>Contenido protegido</div>
</AuthGuard>

// Protección por rol específico
<TeacherGuard>
  <div>Solo para docentes y coordinadores</div>
</TeacherGuard>
```

### UserAvatar en navegación
```tsx
import { UserAvatar } from "@/app/components/auth"

<UserAvatar />
```

### SignOutButton con confirmación
```tsx
import { SignOutButton } from "@/app/components/auth"

<SignOutButton showConfirmation={true}>
  <LogOut className="mr-2 h-4 w-4" />
  <span>Cerrar sesión</span>
</SignOutButton>
```

## Utilidades de Autenticación Server-Side

### Obtener usuario actual
```tsx
import { getCurrentUser } from "@/lib/auth"

const user = await getCurrentUser()
if (!user) {
  // Usuario no autenticado
}
```

### Requerir autenticación
```tsx
import { requireAuth } from "@/lib/auth"

const user = await requireAuth() // Redirige a login si no está autenticado
```

### Requerir rol específico
```tsx
import { requireTeacher, requireCoordinator } from "@/lib/auth"

const teacher = await requireTeacher() // Solo TEACHER o COORDINATOR
const coordinator = await requireCoordinator() // Solo COORDINATOR
```

## Flujo de Autenticación

1. **Usuario accede a ruta protegida** → Middleware verifica token
2. **Si no autenticado** → Redirige a `/auth/login`
3. **Usuario hace clic en "Iniciar sesión con Google"** → Inicia flujo OAuth
4. **Google retorna con código** → NextAuth procesa en callback
5. **SignIn callback** → Crea/actualiza usuario en BD con rol por defecto
6. **JWT callback** → Incluye role y googleId en token
7. **Session callback** → Extiende sesión con datos adicionales
8. **Redirige según rol** → `/dashboard/student`, `/dashboard/teacher`, etc.

## Protección de Rutas por Rol

### Middleware automático
- `/dashboard/student` → Solo STUDENT
- `/dashboard/teacher` → TEACHER y COORDINATOR
- `/dashboard/coordinator` → Solo COORDINATOR
- `/dashboard` → Redirige según rol del usuario

### AuthGuard component
```tsx
// Solo coordinadores
<CoordinatorGuard>
  <AdminPanel />
</CoordinatorGuard>

// Docentes y coordinadores
<TeacherGuard>
  <CourseManagement />
</TeacherGuard>

// Solo estudiantes
<StudentGuard>
  <StudentDashboard />
</StudentGuard>
```

## Manejo de Errores

### Errores comunes y soluciones

1. **OAuthSignin/OAuthCallback**
   - Verificar credenciales de Google
   - Confirmar URIs de redirección

2. **OAuthCreateAccount**
   - Problema con Prisma adapter
   - Verificar conexión a BD

3. **AccessDenied**
   - Usuario no tiene permisos
   - Revisar configuración de rol

## Logging y Auditoría

### Activity Logs automáticos
- Login/Logout events
- Acceso a rutas protegidas
- Cambios de rol (manual)

### Consulta de logs
```tsx
const logs = await prisma.activityLog.findMany({
  where: { userId: user.id },
  orderBy: { timestamp: 'desc' }
})
```

## Base de Datos - Modelos Relacionados

### User (usuarios)
```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  image     String?
  googleId  String?  @unique
  role      UserRole @default(STUDENT)

  // Relaciones NextAuth
  accounts Account[]
  sessions Session[]

  // Relaciones de aplicación
  teachingCourses Course[]      @relation("TeacherCourse")
  enrollments     Enrollment[]
  activityLogs    ActivityLog[]
}
```

### Account (cuentas OAuth)
```prisma
model Account {
  id                String  @id @default(cuid())
  userId            String
  provider          String
  providerAccountId String
  access_token      String? @db.Text
  refresh_token     String? @db.Text
  // ... otros campos NextAuth
}
```

## Comandos de Base de Datos

### Generar cliente Prisma
```bash
npm run db:generate
```

### Aplicar cambios al schema
```bash
npm run db:push
```

### Abrir Prisma Studio
```bash
npm run db:studio
```

## Comandos de Desarrollo

### Iniciar servidor de desarrollo
```bash
npm run dev
```

### Verificar tipos TypeScript
```bash
npm run type-check
```

### Formatear código
```bash
npm run format
```

### Linting
```bash
npm run lint:fix
```

## Consideraciones de Seguridad

1. **NEXTAUTH_SECRET**: Usar una clave fuerte de al menos 32 caracteres
2. **Google Client Secret**: Mantener seguro, nunca exponer en frontend
3. **Database URL**: Usar variables de entorno seguras
4. **CORS**: Configurar `ALLOWED_ORIGIN` apropiadamente
5. **Rate Limiting**: Implementado para prevenir ataques de fuerza bruta

## Deployment

### Variables de producción
```bash
NEXTAUTH_URL=https://tu-dominio.com
NODE_ENV=production
NEXTAUTH_DEBUG=false
```

### Verificaciones pre-deployment
- [ ] Variables de entorno configuradas
- [ ] Base de datos migrada
- [ ] Google OAuth configurado para dominio de producción
- [ ] CORS y security headers configurados

---

## Soporte

Para problemas con la autenticación:
1. Revisar logs de NextAuth (con `NEXTAUTH_DEBUG=true`)
2. Verificar configuración de Google Cloud Console
3. Confirmar variables de entorno
4. Revisar conexión a base de datos

**Contacto**: Equipo Cultivar - soporte@cultivar.edu