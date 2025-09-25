# 🌱 Cultivar Dashboard

Dashboard integral para el programa **Semillero Digital - Cultivar**, diseñado para gestionar estudiantes, profesores y coordinadores con integración completa de Google Classroom.

## 🚀 Quick Start

### Desarrollo Local
```bash
# 1. Clonar repositorio
git clone [repo-url]
cd cultivar-dashboard

# 2. Instalar dependencias
npm ci

# 3. Configurar variables de entorno
cp .env.local.template .env.local
# Editar .env.local con tus credenciales

# 4. Configurar base de datos
npm run db:generate
npm run db:push

# 5. Iniciar desarrollo
npm run dev
```

### Deployment a Producción ✅ **LISTO**

**Estado: 100% Configurado para Deploy Inmediato**

```bash
# Deployment rápido (5 minutos)
npm run deploy:full

# Deployment sin verificaciones extensivas
npm run deploy:quick

# Health check post-deployment
npm run verify:prod
```

📚 **Documentación Completa:**
- [FINAL_DEPLOYMENT_STEPS.md](FINAL_DEPLOYMENT_STEPS.md) - Pasos finales
- [QUICK_DEPLOYMENT.md](QUICK_DEPLOYMENT.md) - Deployment rápido
- [DEPLOYMENT.md](DEPLOYMENT.md) - Guía completa

## 📊 Stack Tecnológico

### Frontend
- **Next.js 14** - React framework con App Router
- **TypeScript** - Tipado estático
- **Tailwind CSS** - Styling utilitario
- **Radix UI** - Componentes accesibles
- **Framer Motion** - Animaciones
- **React Hook Form** - Gestión de formularios

### Backend & Database
- **PostgreSQL** - Base de datos (Neon en producción)
- **Prisma** - ORM y query builder
- **NextAuth.js** - Autenticación
- **Redis** - Cache (Upstash en producción)

### Integraciones
- **Google OAuth 2.0** - Autenticación de usuarios
- **Google Classroom API** - Sincronización de cursos y tareas
- **SendGrid** - Envío de emails (opcional)

### Hosting & Servicios
- **Vercel** - Hosting y deployment
- **Neon** - PostgreSQL database
- **Upstash** - Redis cache
- **Google Cloud** - OAuth y APIs

## 🏗️ Arquitectura

### Roles de Usuario
- **Estudiantes** - Acceso a sus cursos y tareas
- **Profesores** - Gestión de cursos y estudiantes
- **Coordinadores** - Vista completa y administración

### Funcionalidades Principales
- ✅ Dashboard por roles
- ✅ Integración Google Classroom
- ✅ Sincronización automática de cursos
- ✅ Gestión de asistencias
- ✅ Sistema de notificaciones
- ✅ Métricas y reportes
- ✅ Sistema de cache con fallback
- ✅ Rate limiting y seguridad
- ✅ Monitoring y logging

## 📁 Estructura del Proyecto

```
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/          # NextAuth endpoints
│   │   ├── cron/          # Scheduled jobs
│   │   ├── google-classroom/ # Google APIs
│   │   └── health/        # Health check
│   ├── dashboard/         # Protected dashboards
│   │   ├── coordinator/   # Coordinator views
│   │   ├── teacher/       # Teacher views
│   │   └── student/       # Student views
│   └── auth/             # Authentication pages
├── lib/                   # Shared utilities
│   ├── google-classroom/  # Google Classroom integration
│   ├── notifications/     # Notification system
│   ├── redis/            # Redis configuration
│   ├── auth.ts           # NextAuth configuration
│   ├── prisma.ts         # Database client
│   ├── security.ts       # Security utilities
│   └── monitoring.ts     # Metrics and alerts
├── prisma/               # Database schema and migrations
├── scripts/              # Deployment and maintenance scripts
├── docs/                 # Documentation
└── public/              # Static assets
```

## 🔐 Configuración de Producción

### Variables de Entorno Críticas
```bash
# Core
NODE_ENV=production
NEXTAUTH_URL=https://tu-app.vercel.app
NEXTAUTH_SECRET=tu-secret-super-seguro-32-chars

# Database (Neon)
DATABASE_URL=postgresql://user:pass@host.neon.tech/db?sslmode=require

# Google OAuth
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxx

# Redis (Upstash)
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxx
```

Ver [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md) para la lista completa.

### Servicios Requeridos

1. **Neon PostgreSQL** (Base de datos)
   - Crear cuenta en [neon.tech](https://neon.tech)
   - Free tier: 0.5GB storage, pooling automático

2. **Upstash Redis** (Cache)
   - Crear cuenta en [upstash.com](https://upstash.com)
   - Free tier: 10K requests/día

3. **Google Cloud Console** (OAuth + APIs)
   - Proyecto con Google Classroom API habilitado
   - OAuth 2.0 credentials configuradas

4. **Vercel** (Hosting)
   - Conectar repositorio GitHub
   - Configurar variables de entorno

## 🛠️ Scripts de Deployment

### Scripts Disponibles

```bash
# Desarrollo
npm run dev                 # Servidor de desarrollo
npm run build              # Build para producción
npm run type-check         # Verificar TypeScript
npm run lint               # Linting
npm run format             # Formatear código

# Base de datos
npm run db:generate        # Generar cliente Prisma
npm run db:push           # Push schema a BD
npm run db:migrate        # Ejecutar migraciones
npm run db:studio         # Abrir Prisma Studio

# Deployment
npm run pre-deploy        # Verificaciones pre-deployment
npm run deploy           # Deployment completo interactivo
npm run deploy:prod      # Deployment automático a prod
npm run post-deploy      # Verificaciones post-deployment

# Mantenimiento
npm run health-check     # Verificar salud del sistema
npm run security:audit   # Audit de seguridad
npm run clean           # Limpiar cache
```

### Deployment Automático

El script principal orquesta todo el proceso:

```bash
./scripts/deploy.sh
```

**Incluye:**
- ✅ Verificaciones pre-deployment
- ✅ Build y testing
- ✅ Migración de base de datos
- ✅ Deploy en Vercel
- ✅ Verificación post-deployment
- ✅ Health checks automáticos

## 📈 Monitoring y Mantenimiento

### Health Check
```bash
curl https://tu-app.vercel.app/api/health
```

### Métricas Monitoreadas
- Response times de API
- Error rates
- Database performance
- Redis connectivity
- Memory usage
- External API health

### Alertas Automáticas
- High error rate (>5%)
- Slow responses (>5s)
- Database connectivity issues
- Memory usage alto
- Redis fallback activo

## 🔒 Seguridad

### Implementado
- ✅ Rate limiting por IP y endpoint
- ✅ CORS estricto
- ✅ Headers de seguridad (CSP, HSTS, etc.)
- ✅ Input validation y sanitization
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ JWT tokens seguros
- ✅ Logging de eventos de seguridad

### Headers de Seguridad
- Content-Security-Policy
- Strict-Transport-Security
- X-Frame-Options: SAMEORIGIN
- X-Content-Type-Options: nosniff
- Permissions-Policy

## 🚨 Troubleshooting

### Problemas Comunes

**Database Connection Failed:**
```bash
# Verificar connection string
echo $DATABASE_URL
# Verificar status de Neon
curl https://tu-app.vercel.app/api/health | jq '.services.database'
```

**Redis Fallback Activo:**
```bash
# Verificar credenciales Upstash
echo $UPSTASH_REDIS_REST_URL
# Sistema funcionará normalmente con performance reducida
```

**OAuth Error:**
```bash
# Verificar redirect URIs en Google Console
# Debe incluir: https://tu-app.vercel.app/api/auth/callback/google
```

Ver [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) para guía completa.

## 📚 Documentación

- [📋 **DEPLOYMENT.md**](./DEPLOYMENT.md) - Guía completa de deployment
- [✅ **PRODUCTION_CHECKLIST.md**](./PRODUCTION_CHECKLIST.md) - Checklist pre/post deployment
- [🔧 **TROUBLESHOOTING.md**](./TROUBLESHOOTING.md) - Resolución de problemas
- [🔐 **ENVIRONMENT_VARIABLES.md**](./ENVIRONMENT_VARIABLES.md) - Guía de variables de entorno
- [🎓 **GOOGLE_CLASSROOM_INTEGRATION.md**](./GOOGLE_CLASSROOM_INTEGRATION.md) - Integración con Google Classroom
- [🔔 **NOTIFICATION_SYSTEM.md**](./NOTIFICATION_SYSTEM.md) - Sistema de notificaciones

## 🤝 Contribución

### Desarrollo Local

1. **Setup inicial**
   ```bash
   git clone [repo]
   cd cultivar-dashboard
   npm ci
   ```

2. **Variables de entorno**
   ```bash
   cp .env.local.template .env.local
   # Configurar variables para desarrollo
   ```

3. **Base de datos local** (opcional)
   ```bash
   # Usar PostgreSQL local o Docker
   docker run --name cultivar-postgres -e POSTGRES_PASSWORD=dev -d -p 5432:5432 postgres:15
   ```

### Workflow

1. Crear feature branch desde `main`
2. Desarrollar y testear localmente
3. Ejecutar `npm run pre-deploy` antes de commit
4. Crear Pull Request
5. Review y merge
6. Auto-deployment en merge a `main`

## 📞 Soporte

### Status Pages
- [Vercel Status](https://www.vercel-status.com/)
- [Neon Status](https://neonstatus.com/)
- [Upstash Status](https://status.upstash.com/)
- [Google Cloud Status](https://status.cloud.google.com/)

### Enlaces Útiles
- [Vercel Dashboard](https://vercel.com/dashboard)
- [Neon Console](https://console.neon.tech/)
- [Upstash Console](https://console.upstash.com/)
- [Google Cloud Console](https://console.cloud.google.com/)

---

## 🎯 Estado del Proyecto

**Versión:** 1.0.0
**Status:** ✅ Production Ready
**Última actualización:** Septiembre 2024

### Funcionalidades Completas
- ✅ Sistema de autenticación completo
- ✅ Dashboard multi-rol
- ✅ Integración Google Classroom
- ✅ Sistema de cache con fallback
- ✅ Rate limiting y seguridad
- ✅ Scripts de deployment automatizados
- ✅ Monitoring y alertas
- ✅ Documentación completa

### Próximas Mejoras
- 🔄 Modo offline básico
- 🔄 Push notifications
- 🔄 Exportación de reportes
- 🔄 Análisis avanzado de datos

---

**Desarrollado para Semillero Digital - Cultivar**

*Un proyecto que conecta educación y tecnología para el crecimiento de nuestros estudiantes.* 🌱