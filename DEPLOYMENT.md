# Guía de Deployment - Cultivar Dashboard

Esta guía te ayudará a desplegar Cultivar Dashboard en producción usando las plataformas recomendadas del free tier.

## 📋 Tabla de Contenidos

1. [Requisitos Previos](#requisitos-previos)
2. [Configuración de Servicios](#configuración-de-servicios)
3. [Variables de Entorno](#variables-de-entorno)
4. [Proceso de Deployment](#proceso-de-deployment)
5. [Verificación Post-Deployment](#verificación-post-deployment)
6. [Monitoreo y Mantenimiento](#monitoreo-y-mantenimiento)
7. [Troubleshooting](#troubleshooting)

## 🎯 Requisitos Previos

### Herramientas Necesarias
- [Node.js](https://nodejs.org/) (v18 o superior)
- [Git](https://git-scm.com/)
- [Vercel CLI](https://vercel.com/cli) (`npm i -g vercel`)

### Cuentas Requeridas
- [Vercel](https://vercel.com/) (hosting frontend)
- [Neon](https://neon.tech/) (PostgreSQL database)
- [Upstash](https://upstash.com/) (Redis cache)
- [Google Cloud Console](https://console.cloud.google.com/) (OAuth)
- [SendGrid](https://sendgrid.com/) (email, opcional)

## 🛠 Configuración de Servicios

### 1. Base de Datos - Neon PostgreSQL

1. **Crear cuenta en Neon**
   - Ve a [neon.tech](https://neon.tech/)
   - Regístrate con GitHub/Google
   - Crea un nuevo proyecto

2. **Configurar base de datos**
   ```bash
   # Nombre del proyecto: cultivar-dashboard-prod
   # Región: us-east-1 (recomendado para Vercel)
   # PostgreSQL version: 15 (recomendado)
   ```

3. **Obtener connection string**
   - En tu dashboard de Neon, ve a "Connection Details"
   - Copia la URL de conexión completa
   - Formato: `postgresql://usuario:password@host/database?sslmode=require`

### 2. Cache - Upstash Redis

1. **Crear cuenta en Upstash**
   - Ve a [upstash.com](https://upstash.com/)
   - Regístrate con GitHub/Google
   - Crea una nueva database Redis

2. **Configurar Redis**
   ```bash
   # Name: cultivar-dashboard-cache
   # Region: us-east-1 (same as Neon)
   # Type: Pay as you go (free tier)
   ```

3. **Obtener credenciales**
   - Copia `UPSTASH_REDIS_REST_URL`
   - Copia `UPSTASH_REDIS_REST_TOKEN`

### 3. Google OAuth - Google Cloud Console

1. **Crear proyecto en Google Cloud**
   - Ve a [console.cloud.google.com](https://console.cloud.google.com/)
   - Crear nuevo proyecto: "Cultivar Dashboard"

2. **Habilitar APIs necesarias**
   ```bash
   # APIs requeridas:
   - Google+ API
   - Google Classroom API
   - Google OAuth2 API
   ```

3. **Configurar OAuth Consent Screen**
   - External user type
   - Información de la aplicación:
     - App name: "Cultivar Dashboard"
     - User support email: tu-email@dominio.com
     - Authorized domains: tu-dominio.vercel.app

4. **Crear OAuth 2.0 credentials**
   - Credentials > Create Credentials > OAuth client ID
   - Application type: Web application
   - Authorized redirect URIs:
     - `https://tu-app.vercel.app/api/auth/callback/google`
     - `http://localhost:3000/api/auth/callback/google` (desarrollo)

5. **Obtener credenciales**
   - Copia `Client ID`
   - Copia `Client Secret`

### 4. Email (Opcional) - SendGrid

1. **Crear cuenta en SendGrid**
   - Ve a [sendgrid.com](https://sendgrid.com/)
   - Plan gratuito: 100 emails/día

2. **Configurar API Key**
   - Settings > API Keys > Create API Key
   - Full Access (para simplificar)

3. **Verificar dominio de envío**
   - Settings > Sender Authentication
   - Verificar email address

## 🔐 Variables de Entorno

### Configuración en Vercel

1. **Subir proyecto a GitHub**
   ```bash
   git add .
   git commit -m "Ready for production deployment"
   git push origin main
   ```

2. **Conectar proyecto en Vercel**
   - Ve a [vercel.com/dashboard](https://vercel.com/dashboard)
   - "Import Project" desde GitHub
   - Seleccionar repositorio

3. **Configurar variables de entorno**

   En Vercel Dashboard > Settings > Environment Variables:

   **Básicas (Requeridas)**
   ```bash
   NODE_ENV=production
   NEXTAUTH_URL=https://tu-app.vercel.app
   NEXTAUTH_SECRET=tu-secret-super-seguro-de-32-caracteres-minimo
   ```

   **Base de Datos**
   ```bash
   DATABASE_URL=postgresql://usuario:password@host.neon.tech/database?sslmode=require
   ```

   **Google OAuth**
   ```bash
   GOOGLE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=tu-client-secret
   GOOGLE_CLOUD_PROJECT_ID=tu-project-id
   ```

   **Redis (Upstash)**
   ```bash
   UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
   UPSTASH_REDIS_REST_TOKEN=tu-token
   REDIS_TLS=true
   ```

   **Email (SendGrid - Opcional)**
   ```bash
   SENDGRID_API_KEY=SG.xxxxx
   SENDGRID_FROM_EMAIL=noreply@tu-dominio.com
   SENDGRID_FROM_NAME=Cultivar Dashboard
   ```

   **Configuraciones adicionales**
   ```bash
   RATE_LIMIT_RPM=60
   LOG_LEVEL=warn
   CACHE_TTL=900
   TIMEZONE=America/Argentina/Buenos_Aires
   ```

## 🚀 Proceso de Deployment

### Opción A: Deployment Automático (Recomendado)

1. **Usar el script de deployment**
   ```bash
   # Desde la raíz del proyecto
   ./scripts/deploy.sh
   ```

2. **Con configuraciones específicas**
   ```bash
   # Deployment completo con confirmación
   ./scripts/deploy.sh

   # Deployment sin confirmaciones (para CI/CD)
   ./scripts/deploy.sh --skip-confirmation

   # Deployment sin migración de BD
   ./scripts/deploy.sh --skip-migration

   # Ver todas las opciones
   ./scripts/deploy.sh --help
   ```

### Opción B: Deployment Manual

1. **Verificaciones pre-deployment**
   ```bash
   ./scripts/pre-deployment-checks.sh
   ```

2. **Migración de base de datos**
   ```bash
   # Configurar variables de entorno localmente
   export DATABASE_URL="tu-database-url"
   export NODE_ENV="production"

   # Ejecutar migración
   ./scripts/migrate-production.sh
   ```

3. **Deploy en Vercel**
   ```bash
   # Deploy a producción
   vercel --prod

   # O deploy a staging
   vercel
   ```

4. **Verificación post-deployment**
   ```bash
   ./scripts/post-deployment-verify.sh https://tu-app.vercel.app
   ```

## ✅ Verificación Post-Deployment

### 1. Health Checks Automáticos

El script post-deployment verificará:
- ✅ Aplicación accesible
- ✅ API endpoints funcionando
- ✅ Headers de seguridad configurados
- ✅ Base de datos conectada
- ✅ Redis funcionando (o fallback activo)
- ✅ Google OAuth configurado

### 2. Verificación Manual

1. **Acceder a la aplicación**
   - Ve a `https://tu-app.vercel.app`
   - Verificar que carga correctamente

2. **Probar autenticación**
   - Clic en "Sign In"
   - Autenticarse con Google
   - Verificar redirección correcta

3. **Verificar funcionalidades**
   - Dashboard carga según rol de usuario
   - APIs responden correctamente
   - No hay errores en consola del navegador

3. **Health Check Endpoint**
   ```bash
   curl https://tu-app.vercel.app/api/health
   ```

## 📊 Monitoreo y Mantenimiento

### Logs y Monitoreo

1. **Logs en Vercel**
   - Dashboard > Functions > View Function Logs
   - Runtime Logs para errores

2. **Health Check**
   ```bash
   # Verificar estado del sistema
   curl https://tu-app.vercel.app/api/health

   # Respuesta esperada:
   {
     "status": "healthy",
     "services": {
       "database": { "status": "healthy" },
       "redis": { "status": "healthy" },
       "environment": { "status": "healthy" }
     }
   }
   ```

3. **Métricas automáticas**
   - Vercel Analytics (si está habilitado)
   - Error tracking en logs
   - Performance monitoring

### Mantenimiento Rutinario

**Diario:**
- Verificar health check endpoint
- Revisar logs de errores en Vercel

**Semanal:**
- Verificar uso de recursos (Neon, Upstash, Vercel)
- Revisar alertas de seguridad
- Backup de base de datos (Neon lo hace automáticamente)

**Mensual:**
- Actualizar dependencias
- Revisar y rotar secrets si es necesario
- Análisis de performance y optimizaciones

## 🔧 Troubleshooting

### Errores Comunes

#### 1. Error de Conexión a Base de Datos
```bash
# Síntomas: "Database connection failed"
# Solución:
1. Verificar DATABASE_URL en Vercel
2. Verificar que Neon DB está activo
3. Comprobar IP whitelisting (Neon permite cualquier IP por defecto)
```

#### 2. Google OAuth Error
```bash
# Síntomas: "OAuth Error" o redirección fallida
# Solución:
1. Verificar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET
2. Comprobar redirect URIs en Google Console
3. Verificar que NEXTAUTH_URL coincide exactamente
```

#### 3. Redis Fallback Activo
```bash
# Síntomas: "Using memory fallback" en logs
# Solución:
1. Verificar credenciales de Upstash
2. Comprobar conectividad de red
3. El sistema funcionará en modo degradado (OK para producción)
```

#### 4. Deployment Falló
```bash
# Verificar logs específicos:
vercel logs tu-app.vercel.app

# Revisar build logs:
# Dashboard > Deployments > [deployment] > View Function Logs
```

### Scripts de Debugging

1. **Verificar configuración**
   ```bash
   ./scripts/pre-deployment-checks.sh
   ```

2. **Forzar reconexión Redis**
   ```bash
   curl -X POST https://tu-app.vercel.app/api/admin/redis/reconnect
   ```

3. **Test de base de datos**
   ```bash
   curl https://tu-app.vercel.app/api/health | jq '.services.database'
   ```

### Contacto de Soporte

Para problemas más complejos:
1. Revisar logs en Vercel Dashboard
2. Comprobar status de servicios:
   - [Vercel Status](https://www.vercel-status.com/)
   - [Neon Status](https://neonstatus.com/)
   - [Upstash Status](https://status.upstash.com/)

## 📱 URLs Importantes

Una vez desplegado:
- **Aplicación:** `https://tu-app.vercel.app`
- **Health Check:** `https://tu-app.vercel.app/api/health`
- **Admin (Coordinadores):** `https://tu-app.vercel.app/dashboard/coordinator`

---

## 🎉 ¡Listo!

Tu aplicación Cultivar Dashboard está ahora desplegada en producción con:
- ✅ Hosting confiable en Vercel
- ✅ Base de datos PostgreSQL en Neon
- ✅ Cache Redis con fallback automático
- ✅ Autenticación Google OAuth
- ✅ Monitoreo y logging estructurado
- ✅ Headers de seguridad configurados
- ✅ Rate limiting en producción

Para siguientes deployments, simplemente:
```bash
git push origin main  # Auto-deploy habilitado en Vercel
```

O usar el script de deployment:
```bash
./scripts/deploy.sh --skip-confirmation
```