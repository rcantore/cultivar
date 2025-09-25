# 🔧 Troubleshooting Guide - Cultivar Dashboard

Esta guía te ayudará a diagnosticar y resolver los problemas más comunes en producción.

## 📋 Tabla de Contenidos

1. [Diagnóstico Rápido](#diagnóstico-rápido)
2. [Errores de Base de Datos](#errores-de-base-de-datos)
3. [Problemas de Redis](#problemas-de-redis)
4. [Errores de Google OAuth](#errores-de-google-oauth)
5. [Problemas de Performance](#problemas-de-performance)
6. [Errores de Security](#errores-de-security)
7. [Issues de Deployment](#issues-de-deployment)
8. [Monitoreo y Logs](#monitoreo-y-logs)

## 🚨 Diagnóstico Rápido

### Quick Health Check
```bash
# Verificar estado general
curl https://tu-app.vercel.app/api/health | jq '.'

# Verificar solo headers (más rápido)
curl -I https://tu-app.vercel.app/api/health
```

**Respuesta esperada (200 OK):**
```json
{
  "status": "healthy",
  "services": {
    "database": { "status": "healthy", "latency": 120 },
    "redis": { "status": "healthy", "connected": true },
    "environment": { "status": "healthy" }
  }
}
```

### Síntomas Comunes y Causas

| Síntoma | Causa Probable | Acción Inmediata |
|---------|----------------|------------------|
| 503 Service Unavailable | Database down | Verificar Neon status |
| 500 Internal Server Error | Code error | Revisar Vercel logs |
| OAuth redirect loops | NEXTAUTH_URL incorrect | Verificar variable |
| Slow responses | Database/Redis issues | Verificar performance |
| 429 Too Many Requests | Rate limiting | Verificar IP/usuario |

## 🗄️ Errores de Base de Datos

### Problema: "Database connection failed"

**Síntomas:**
- Health check fails con database error
- 500 errors en endpoints que usan DB
- "Can't reach database" en logs

**Diagnóstico:**
```bash
# 1. Verificar connection string
echo $DATABASE_URL  # En local

# 2. Test directo con psql (si disponible)
psql "$DATABASE_URL" -c "SELECT version();"

# 3. Verificar desde la app
curl https://tu-app.vercel.app/api/health | jq '.services.database'
```

**Soluciones:**

1. **Verificar Neon Database Status**
   ```bash
   # Ir a https://console.neon.tech/
   # Verificar que el proyecto está activo
   # Verificar que no hay mantenimiento programado
   ```

2. **Verificar Variables de Entorno**
   ```bash
   # En Vercel Dashboard > Settings > Environment Variables
   # Verificar que DATABASE_URL está correctamente configurada
   # Formato: postgresql://usuario:password@host.neon.tech/db?sslmode=require
   ```

3. **Re-deploy si es necesario**
   ```bash
   # Si cambiaste variables de entorno
   vercel --prod
   ```

### Problema: "Migration failed" o "Schema mismatch"

**Síntomas:**
- Errores de SQL en logs
- "relation does not exist"
- "column does not exist"

**Soluciones:**

1. **Ejecutar migración manual**
   ```bash
   # Configurar variables localmente
   export DATABASE_URL="tu-database-url-de-produccion"
   export NODE_ENV="production"

   # Ejecutar migración con backup
   ./scripts/migrate-production.sh
   ```

2. **Reset completo (CUIDADO: perdida de datos)**
   ```bash
   # Solo en casos extremos
   npx prisma db push --force-reset --accept-data-loss
   ```

3. **Verificar schema**
   ```bash
   npx prisma db status
   npx prisma validate
   ```

## 🔴 Problemas de Redis

### Problema: "Redis using fallback strategy"

**Síntomas:**
- "Using memory fallback" en logs
- Performance degradada en cache
- Health check muestra redis: "degraded"

**Diagnóstico:**
```bash
# Verificar health check específico de Redis
curl https://tu-app.vercel.app/api/health | jq '.services.redis'

# Verificar stats detallados
curl https://tu-app.vercel.app/api/health | jq '.services.redis.stats'
```

**Soluciones:**

1. **Verificar credenciales Upstash**
   ```bash
   # En Vercel Dashboard > Environment Variables
   # Verificar UPSTASH_REDIS_REST_URL
   # Verificar UPSTASH_REDIS_REST_TOKEN
   ```

2. **Test directo Upstash**
   ```bash
   # Test con curl
   curl -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" \
        "$UPSTASH_REDIS_REST_URL/ping"
   ```

3. **Forzar reconexión**
   ```bash
   # Si implementaste el endpoint
   curl -X POST https://tu-app.vercel.app/api/admin/redis/reconnect
   ```

4. **El fallback está OK**
   - La aplicación funciona normalmente
   - Solo pierde performance de cache
   - Se reintentará conexión automáticamente

### Problema: "Redis connection timeout"

**Soluciones:**

1. **Verificar region de Upstash**
   - Debe estar en la misma región que Vercel (us-east-1)
   - Cambiar región si es necesario

2. **Verificar networking**
   - Upstash debe permitir conexiones desde cualquier IP
   - Verificar firewall settings

## 🔐 Errores de Google OAuth

### Problema: "OAuth callback error" o "Signin error"

**Síntomas:**
- "Error: OAuthCallback error"
- Usuario no puede hacer login
- Redirect loops infinitos

**Diagnóstico:**
```bash
# Verificar configuración OAuth
curl https://tu-app.vercel.app/api/auth/providers | jq '.google'

# Verificar NEXTAUTH_URL
echo "NEXTAUTH_URL debe ser: https://tu-app.vercel.app"
```

**Soluciones:**

1. **Verificar URLs en Google Console**
   ```bash
   # Ir a console.cloud.google.com
   # Credentials > OAuth 2.0 Client IDs
   # Authorized redirect URIs debe incluir:
   # https://tu-app.vercel.app/api/auth/callback/google
   ```

2. **Verificar variables de entorno**
   ```bash
   # En Vercel Dashboard
   GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com  # Formato correcto
   GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx  # Formato correcto
   NEXTAUTH_URL=https://tu-app.vercel.app  # SIN barra al final
   ```

3. **Re-crear credentials si es necesario**
   - Ir a Google Cloud Console
   - Crear nuevas OAuth 2.0 credentials
   - Actualizar variables en Vercel

### Problema: "Insufficient permissions" para Google Classroom

**Síntomas:**
- "Error: insufficient_permissions"
- No puede acceder a courses
- API calls fallan con 403

**Soluciones:**

1. **Verificar scopes en el código**
   ```typescript
   // En lib/auth.ts
   scope: "openid email profile https://www.googleapis.com/auth/classroom.courses.readonly"
   ```

2. **Verificar OAuth Consent Screen**
   - Agregar scopes necesarios
   - Verificar que la app está "In production" o test users agregados

3. **Re-autorizar usuario**
   - Usuario debe hacer logout/login nuevamente
   - Verificar permisos solicitados en pantalla de consentimiento

## ⚡ Problemas de Performance

### Problema: "Slow response times"

**Síntomas:**
- API responses > 3 segundos
- Timeouts ocasionales
- Users reportan lentitud

**Diagnóstico:**
```bash
# Medir response time
time curl https://tu-app.vercel.app/api/health

# Verificar métricas en health check
curl https://tu-app.vercel.app/api/health | jq '.services'

# Verificar logs en Vercel por queries lentas
```

**Soluciones:**

1. **Optimizar database queries**
   ```bash
   # Revisar logs por queries N+1
   # Agregar indexes si es necesario
   # Usar select específico en lugar de findMany
   ```

2. **Verificar Redis cache**
   - Debe estar funcionando (no en fallback)
   - TTL configurado apropiadamente
   - Cache hit rate razonable

3. **Optimizar Vercel functions**
   - Aumentar memory allocation en vercel.json
   - Verificar cold starts

### Problema: "Memory usage high"

**Síntomas:**
- "high_memory_usage" alerts
- Function timeout errors
- Performance degradada

**Soluciones:**

1. **Analizar memory usage**
   ```bash
   # Verificar métricas en health check
   curl https://tu-app.vercel.app/api/health | jq '.services.system'
   ```

2. **Optimizar código**
   - Cerrar conexiones de DB apropiadamente
   - Evitar memory leaks en cache
   - Cleanup de variables grandes

3. **Aumentar function memory**
   ```json
   // En vercel.json
   "functions": {
     "app/**/*.ts": {
       "memory": 1024  // De 512 a 1024
     }
   }
   ```

## 🛡️ Errores de Security

### Problema: "Rate limit exceeded"

**Síntomas:**
- 429 Too Many Requests
- "Rate limit exceeded" en logs
- Usuarios bloqueados temporalmente

**Diagnóstico:**
```bash
# Verificar headers de rate limit
curl -I https://tu-app.vercel.app/api/auth/session

# Headers esperados:
# X-RateLimit-Limit: 60
# X-RateLimit-Remaining: 59
# X-RateLimit-Reset: 2023-...
```

**Soluciones:**

1. **Identificar fuente del tráfico**
   ```bash
   # Revisar logs en Vercel por IP patterns
   # Verificar si es tráfico legítimo o ataque
   ```

2. **Ajustar rate limits si es necesario**
   ```typescript
   // En lib/production-security.ts
   export const productionRateLimits = {
     api: {
       maxRequests: 100,  // Aumentar si es necesario
     }
   }
   ```

3. **Whitelist IPs específicas**
   ```typescript
   // Para IPs de servicios conocidos
   const whitelistIPs = ['IP_DEL_SERVICIO'];
   ```

### Problema: "CORS errors"

**Síntomas:**
- "Access-Control-Allow-Origin" errors
- Frontend no puede hacer requests
- Preflight requests fallan

**Soluciones:**

1. **Verificar origin configuration**
   ```bash
   # En producción debe ser exacto
   NEXTAUTH_URL=https://tu-app.vercel.app  # Sin www
   ALLOWED_ORIGIN=https://tu-app.vercel.app
   ```

2. **Test CORS headers**
   ```bash
   curl -H "Origin: https://tu-app.vercel.app" \
        -I https://tu-app.vercel.app/api/health
   ```

## 🚀 Issues de Deployment

### Problema: "Build failed"

**Síntomas:**
- Deployment fails en Vercel
- TypeScript errors
- Dependency issues

**Soluciones:**

1. **Verificar build localmente**
   ```bash
   npm run build
   npm run type-check
   npm run lint
   ```

2. **Verificar Node.js version**
   ```json
   // En package.json
   "engines": {
     "node": ">=18.0.0"
   }
   ```

3. **Limpiar cache**
   ```bash
   rm -rf .next node_modules
   npm ci
   npm run build
   ```

### Problema: "Function timeout"

**Síntomas:**
- 504 Gateway Timeout
- Functions exceed 30s limit
- Incomplete responses

**Soluciones:**

1. **Aumentar timeout**
   ```json
   // En vercel.json
   "functions": {
     "app/**/*.ts": {
       "maxDuration": 60  // Para functions que lo necesiten
     }
   }
   ```

2. **Optimizar operaciones lentas**
   - Usar pagination en queries grandes
   - Background jobs para operaciones pesadas
   - Cache resultados cuando sea posible

## 📊 Monitoreo y Logs

### Acceder a Logs

1. **Vercel Dashboard**
   ```bash
   # Runtime logs
   https://vercel.com/dashboard/[team]/[project]/functions

   # Build logs
   https://vercel.com/dashboard/[team]/[project]/deployments
   ```

2. **Command line**
   ```bash
   # Real-time logs
   vercel logs tu-app.vercel.app --follow

   # Historical logs
   vercel logs tu-app.vercel.app --since=1h
   ```

### Interpretar Logs

**Log Levels:**
- `ERROR`: Problemas críticos que requieren atención
- `WARN`: Issues que pueden causar problemas
- `INFO`: Información general del sistema
- `DEBUG`: Solo en desarrollo

**Patterns importantes:**
```bash
# Errores de database
grep "Database connection" logs.txt

# Errores de Redis
grep "Redis" logs.txt

# Rate limiting
grep "Rate limit" logs.txt

# Security events
grep "SECURITY_EVENT" logs.txt
```

### Alertas Automatizadas

Si configuraste webhooks:
```bash
# Webhook payload example
{
  "alert": {
    "name": "high_error_rate",
    "severity": "high",
    "message": "Error rate exceeded threshold"
  },
  "environment": "production",
  "timestamp": "2023-..."
}
```

## 🆘 Escalation Path

### Nivel 1: Auto-resolución (0-15 min)
- Verificar health checks
- Revisar logs recientes
- Verificar status de servicios externos

### Nivel 2: Basic troubleshooting (15-60 min)
- Ejecutar scripts de diagnóstico
- Verificar configuraciones
- Rollback si es necesario

### Nivel 3: Advanced troubleshooting (1-4 horas)
- Contactar soporte de plataformas
- Análisis detallado de logs
- Debugging profundo

### Nivel 4: Emergency response (4+ horas)
- Activar plan de contingencia
- Comunicar a stakeholders
- Investigación post-incident

## 📞 Contacts de Emergencia

### Service Status Pages
- **Vercel Status:** https://www.vercel-status.com/
- **Neon Status:** https://neonstatus.com/
- **Upstash Status:** https://status.upstash.com/
- **Google Cloud Status:** https://status.cloud.google.com/

### Support Channels
- **Vercel:** https://vercel.com/help
- **Neon:** https://neon.tech/docs/support
- **Upstash:** https://upstash.com/docs/support
- **Google Cloud:** https://cloud.google.com/support

## 🔍 Common Commands Cheat Sheet

```bash
# Quick health check
curl https://tu-app.vercel.app/api/health

# Detailed health with formatting
curl -s https://tu-app.vercel.app/api/health | jq '.'

# Check specific service
curl -s https://tu-app.vercel.app/api/health | jq '.services.database'

# Test authentication endpoints
curl https://tu-app.vercel.app/api/auth/providers

# View recent logs
vercel logs --since=10m

# Deploy latest changes
vercel --prod

# Run health checks locally
./scripts/pre-deployment-checks.sh

# Test database migration
./scripts/migrate-production.sh --dry-run

# Post-deployment verification
./scripts/post-deployment-verify.sh https://tu-app.vercel.app
```

---

## 💡 Prevention Tips

1. **Monitor regularly**
   - Check health endpoint daily
   - Set up external monitoring (UptimeRobot, etc.)
   - Review error rates weekly

2. **Keep backups**
   - Database backups (Neon automatic)
   - Configuration backups
   - Document all changes

3. **Test changes**
   - Use staging environment
   - Run pre-deployment checks
   - Test rollback procedures

4. **Stay updated**
   - Monitor dependency vulnerabilities
   - Update packages regularly
   - Follow service status pages

5. **Document incidents**
   - Root cause analysis
   - Prevention measures
   - Update troubleshooting guides