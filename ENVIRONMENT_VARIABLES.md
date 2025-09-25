# 🔐 Environment Variables Guide - Cultivar Dashboard

Esta guía detalla todas las variables de entorno necesarias para el funcionamiento correcto de Cultivar Dashboard.

## 📋 Tabla de Contenidos

1. [Variables Requeridas](#variables-requeridas)
2. [Variables Opcionales](#variables-opcionales)
3. [Configuración por Entorno](#configuración-por-entorno)
4. [Seguridad](#seguridad)
5. [Validación](#validación)
6. [Ejemplos](#ejemplos)

## ✅ Variables Requeridas

### Core Application

#### `NODE_ENV`
- **Descripción:** Define el entorno de ejecución
- **Valores:** `development`, `production`, `test`
- **Ejemplo:** `NODE_ENV=production`
- **Notas:** Afecta logging, optimizaciones y configuraciones de seguridad

#### `NEXTAUTH_URL`
- **Descripción:** URL base de la aplicación para NextAuth
- **Formato:** URL completa sin barra al final
- **Ejemplo:** `NEXTAUTH_URL=https://cultivar-dashboard.vercel.app`
- **Importante:** Debe coincidir exactamente con la URL de producción

#### `NEXTAUTH_SECRET`
- **Descripción:** Secret para encriptar tokens JWT de NextAuth
- **Requisitos:** Mínimo 32 caracteres, único por ambiente
- **Generación:** `openssl rand -base64 32`
- **Ejemplo:** `NEXTAUTH_SECRET=tu-secret-super-seguro-de-32-caracteres-minimo`
- **Crítico:** Nunca compartir o commitear en código

### Database Configuration

#### `DATABASE_URL`
- **Descripción:** URL de conexión a PostgreSQL (Neon)
- **Formato:** `postgresql://usuario:password@host.neon.tech/database?sslmode=require`
- **Ejemplo:** `DATABASE_URL=postgresql://user:pass@ep-cool-lab-123456.us-east-1.aws.neon.tech/cultivar_prod?sslmode=require`
- **Notas:** SSL requerido para conexiones a Neon

#### `DATABASE_CONNECTION_LIMIT` (Opcional)
- **Descripción:** Límite de conexiones simultáneas a la base de datos
- **Default:** `10`
- **Ejemplo:** `DATABASE_CONNECTION_LIMIT=10`

### Google OAuth & APIs

#### `GOOGLE_CLIENT_ID`
- **Descripción:** Client ID de Google OAuth 2.0
- **Formato:** `xxxxxx.apps.googleusercontent.com`
- **Ejemplo:** `GOOGLE_CLIENT_ID=123456789-abcdef.apps.googleusercontent.com`
- **Obtención:** Google Cloud Console > Credentials

#### `GOOGLE_CLIENT_SECRET`
- **Descripción:** Client Secret de Google OAuth 2.0
- **Formato:** `GOCSPX-xxxxx`
- **Ejemplo:** `GOOGLE_CLIENT_SECRET=GOCSPX-1a2b3c4d5e6f7g8h9i0j`
- **Obtención:** Google Cloud Console > Credentials

#### `GOOGLE_CLOUD_PROJECT_ID`
- **Descripción:** ID del proyecto en Google Cloud Console
- **Ejemplo:** `GOOGLE_CLOUD_PROJECT_ID=cultivar-dashboard-prod`
- **Uso:** APIs de Google Classroom y otros servicios

### Redis Configuration (Upstash)

#### `UPSTASH_REDIS_REST_URL`
- **Descripción:** URL REST de Upstash Redis
- **Formato:** `https://xxx.upstash.io`
- **Ejemplo:** `UPSTASH_REDIS_REST_URL=https://us1-flying-fox-12345.upstash.io`
- **Obtención:** Upstash Console > Database Details

#### `UPSTASH_REDIS_REST_TOKEN`
- **Descripción:** Token de autenticación para Upstash Redis REST
- **Ejemplo:** `UPSTASH_REDIS_REST_TOKEN=AXXXAAInclude_rest_of_token_here`
- **Obtención:** Upstash Console > Database Details

#### Redis Alternativo (si no usas Upstash REST)
```bash
REDIS_HOST=xxx.upstash.io
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
REDIS_TLS=true
REDIS_DB=0
```

## 🎛️ Variables Opcionales

### Email Configuration (SendGrid)

#### `SENDGRID_API_KEY`
- **Descripción:** API Key de SendGrid para envío de emails
- **Formato:** `SG.xxxxx`
- **Ejemplo:** `SENDGRID_API_KEY=SG.1a2b3c4d5e6f7g8h9i0j.k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6`

#### `SENDGRID_FROM_EMAIL`
- **Descripción:** Email verificado en SendGrid para envío
- **Ejemplo:** `SENDGRID_FROM_EMAIL=noreply@cultivar-dashboard.com`

#### `SENDGRID_FROM_NAME`
- **Descripción:** Nombre del remitente
- **Ejemplo:** `SENDGRID_FROM_NAME=Cultivar Dashboard`

### Security & Performance

#### `RATE_LIMIT_RPM`
- **Descripción:** Requests per minute para rate limiting
- **Default:** `100` (desarrollo), `60` (producción)
- **Ejemplo:** `RATE_LIMIT_RPM=60`

#### `GOOGLE_API_TIMEOUT`
- **Descripción:** Timeout para requests a Google APIs (milisegundos)
- **Default:** `15000`
- **Ejemplo:** `GOOGLE_API_TIMEOUT=15000`

#### `CACHE_TTL`
- **Descripción:** Time-to-live del caché en segundos
- **Default:** `900` (15 minutos)
- **Ejemplo:** `CACHE_TTL=900`

### Logging & Monitoring

#### `LOG_LEVEL`
- **Descripción:** Nivel de logging
- **Valores:** `error`, `warn`, `info`, `debug`
- **Default:** `info` (desarrollo), `warn` (producción)
- **Ejemplo:** `LOG_LEVEL=warn`

#### `DEBUG`
- **Descripción:** Habilitar modo debug
- **Valores:** `true`, `false`
- **Default:** `false` en producción
- **Ejemplo:** `DEBUG=false`

#### `NEXTAUTH_DEBUG`
- **Descripción:** Habilitar debug de NextAuth
- **Valores:** `true`, `false`
- **Default:** `false` en producción
- **Ejemplo:** `NEXTAUTH_DEBUG=false`

### CORS & Domain

#### `ALLOWED_ORIGIN`
- **Descripción:** Origen permitido para CORS
- **Ejemplo:** `ALLOWED_ORIGIN=https://cultivar-dashboard.vercel.app`
- **Notas:** Debe coincidir con NEXTAUTH_URL

### Timezone & Localization

#### `TIMEZONE`
- **Descripción:** Zona horaria para cron jobs y operaciones
- **Default:** `America/Argentina/Buenos_Aires`
- **Ejemplo:** `TIMEZONE=America/Argentina/Buenos_Aires`

### Feature Flags

#### `ENABLE_AUTO_SYNC`
- **Descripción:** Habilitar sincronización automática con Google Classroom
- **Default:** `true`
- **Ejemplo:** `ENABLE_AUTO_SYNC=true`

#### `ENABLE_ASSIGNMENTS_AUTO_SYNC`
- **Descripción:** Habilitar sync automático de assignments
- **Default:** `true`
- **Ejemplo:** `ENABLE_ASSIGNMENTS_AUTO_SYNC=true`

#### `ENABLE_STATS_BACKUP`
- **Descripción:** Habilitar respaldo de estadísticas
- **Default:** `true`
- **Ejemplo:** `ENABLE_STATS_BACKUP=true`

#### `AUTO_INIT_CLASSROOM`
- **Descripción:** Auto-inicializar Google Classroom al inicio
- **Default:** `true`
- **Ejemplo:** `AUTO_INIT_CLASSROOM=true`

### Alerting (Opcional)

#### `ALERT_WEBHOOK_URL`
- **Descripción:** Webhook para alertas de sistema
- **Ejemplo:** `ALERT_WEBHOOK_URL=https://hooks.slack.com/services/xxx`

#### `ALERT_EMAIL`
- **Descripción:** Email para recibir alertas críticas
- **Ejemplo:** `ALERT_EMAIL=admin@cultivar-dashboard.com`

### Monitoring Services (Opcional)

#### `SENTRY_DSN`
- **Descripción:** DSN de Sentry para error tracking
- **Ejemplo:** `SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/xxx`

#### `SENTRY_ENVIRONMENT`
- **Descripción:** Environment para Sentry
- **Ejemplo:** `SENTRY_ENVIRONMENT=production`

## 🏗️ Configuración por Entorno

### Development (.env.local)
```bash
# Core
NODE_ENV=development
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=development-secret-change-in-production

# Database (puede usar SQLite local)
DATABASE_URL=postgresql://user:pass@localhost:5432/cultivar_dev

# Google OAuth (usar credentials de desarrollo)
GOOGLE_CLIENT_ID=your-dev-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-dev-secret

# Redis (opcional en desarrollo)
# UPSTASH_REDIS_REST_URL=https://...
# UPSTASH_REDIS_REST_TOKEN=...

# Logging
LOG_LEVEL=debug
DEBUG=true
NEXTAUTH_DEBUG=true

# Features
ENABLE_AUTO_SYNC=false
```

### Production (Vercel Environment Variables)
```bash
# Core
NODE_ENV=production
NEXTAUTH_URL=https://tu-app.vercel.app
NEXTAUTH_SECRET=super-secure-production-secret-32-chars

# Database
DATABASE_URL=postgresql://user:pass@host.neon.tech/db?sslmode=require

# Google OAuth (usar credentials de producción)
GOOGLE_CLIENT_ID=prod-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-prod-secret
GOOGLE_CLOUD_PROJECT_ID=tu-proyecto-prod

# Redis
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxx

# Performance & Security
RATE_LIMIT_RPM=60
CACHE_TTL=900
LOG_LEVEL=warn

# Features
ENABLE_AUTO_SYNC=true
ENABLE_ASSIGNMENTS_AUTO_SYNC=true

# Email (si configurado)
SENDGRID_API_KEY=SG.xxx
SENDGRID_FROM_EMAIL=noreply@tu-dominio.com
```

### Testing
```bash
# Similar a development pero con database de test
NODE_ENV=test
DATABASE_URL=postgresql://user:pass@localhost:5432/cultivar_test
NEXTAUTH_URL=http://localhost:3000

# Deshabilitar features externas
ENABLE_AUTO_SYNC=false
ENABLE_ASSIGNMENTS_AUTO_SYNC=false
```

## 🔒 Seguridad

### Secrets Management

**✅ DO:**
- Usar variables de entorno para todos los secrets
- Generar secrets únicos por ambiente
- Usar herramientas como `openssl` para generar secrets
- Configurar variables como "encrypted" en Vercel
- Rotar secrets regularmente

**❌ DON'T:**
- Commitear secrets en código
- Usar mismos secrets en dev y prod
- Compartir secrets por email/chat
- Usar secrets débiles o predecibles

### Variable Sensitivity Levels

#### 🔴 **CRITICAL** (Nunca exponer)
- `NEXTAUTH_SECRET`
- `DATABASE_URL`
- `GOOGLE_CLIENT_SECRET`
- `UPSTASH_REDIS_REST_TOKEN`
- `SENDGRID_API_KEY`

#### 🟡 **SENSITIVE** (Proteger en producción)
- `GOOGLE_CLIENT_ID`
- `UPSTASH_REDIS_REST_URL`
- `ALERT_WEBHOOK_URL`

#### 🟢 **PUBLIC** (Safe para logs)
- `NODE_ENV`
- `TIMEZONE`
- `LOG_LEVEL`
- Feature flags

## ✅ Validación

### Script de Validación
```bash
# Ejecutar pre-deployment checks
./scripts/pre-deployment-checks.sh

# O verificación manual:
node -e "
const required = ['NODE_ENV', 'NEXTAUTH_URL', 'NEXTAUTH_SECRET', 'DATABASE_URL'];
const missing = required.filter(key => !process.env[key]);
if (missing.length) {
  console.error('Missing required env vars:', missing);
  process.exit(1);
}
console.log('All required env vars present');
"
```

### Validación en Runtime
El código incluye validaciones automáticas:

```typescript
// lib/config.ts
if (!process.env.NEXTAUTH_SECRET) {
  throw new Error('NEXTAUTH_SECRET is required');
}

if (process.env.NODE_ENV === 'production') {
  if (!process.env.DATABASE_URL?.includes('sslmode=require')) {
    throw new Error('SSL required for production database');
  }
}
```

## 📝 Ejemplos

### Configurar variables en Vercel

1. **Via Dashboard:**
   - Ir a Project Settings > Environment Variables
   - Add variable: Key=`NEXTAUTH_SECRET`, Value=`xxx`, Environment=`Production`

2. **Via CLI:**
   ```bash
   vercel env add NEXTAUTH_SECRET production
   # Pegar el valor cuando se solicite
   ```

3. **Via archivo:**
   ```bash
   # .env.production.local (NO COMMITEAR)
   vercel env pull .env.production.local
   # Editar archivo
   vercel env push .env.production.local
   ```

### Generar Secrets

```bash
# NEXTAUTH_SECRET
openssl rand -base64 32

# Password fuerte
openssl rand -base64 48

# UUID
uuidgen

# Random hex
openssl rand -hex 32
```

### Verificar Variables

```bash
# En producción (via API)
curl https://tu-app.vercel.app/api/health | jq '.services.environment'

# Local
node -pe "Object.keys(process.env).filter(k => k.startsWith('NEXT')).map(k => k + '=' + (process.env[k] ? '✓' : '✗')).join('\n')"
```

## 🚨 Troubleshooting Variables

### Variable no se actualiza
1. Re-deploy después de cambiar variables
2. Verificar que está en el environment correcto
3. Check typos en nombres de variables

### Secret inválido
1. Verificar formato (base64, longitud, etc.)
2. Regenerar si es necesario
3. Verificar caracteres especiales

### Conexión rechazada
1. Verificar URLs (sin espacios extras)
2. Verificar credenciales
3. Test con herramientas externas (psql, redis-cli)

---

## 📋 Checklist de Variables

### Pre-deployment
- [ ] Todas las variables requeridas configuradas
- [ ] Secrets únicos generados para producción
- [ ] URLs correctas (sin barras extras)
- [ ] SSL configurado para database
- [ ] Google OAuth credentials para dominio correcto

### Post-deployment
- [ ] Health check pasa
- [ ] Authentication funciona
- [ ] Database conecta
- [ ] Redis funciona (o fallback activo)
- [ ] APIs externas responden

### Mantenimiento
- [ ] Rotar secrets cada 90 días
- [ ] Audit access logs
- [ ] Monitor failed authentications
- [ ] Update expired credentials