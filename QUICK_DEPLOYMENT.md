# 🚀 Quick Deployment Guide - Cultivar Dashboard

Esta es una guía rápida para deployment de emergencia o cuando necesites desplegar rápidamente.

## ⚡ Deployment en 5 Minutos

### Pre-requisitos
- Vercel CLI instalado: `npm i -g vercel`
- Cuenta de Vercel activa
- Variables de entorno configuradas en Vercel Dashboard

### Deployment Rápido

```bash
# 1. Clonar/actualizar repo
git pull origin main

# 2. Deployment rápido (sin checks extensivos)
npm run deploy:quick

# 3. Verificar deployment
npm run health
```

### Deployment Completo

```bash
# Full deployment con todas las verificaciones
npm run deploy:full
```

### Scripts Disponibles

```bash
# Scripts de deployment
npm run pre-deploy          # Verificaciones pre-deployment
npm run deploy              # Script de deployment principal
npm run deploy:prod         # Deployment a producción
npm run post-deploy         # Verificaciones post-deployment
npm run deploy:full         # Proceso completo (pre + deploy + post)
npm run deploy:quick        # Deployment rápido (sin checks)

# Scripts de verificación
npm run health              # Health check básico
npm run verify:prod         # Verificación completa post-deploy
```

## 🔧 Variables de Entorno Mínimas

Para un deployment funcional, necesitas como mínimo:

```bash
# En Vercel Dashboard > Settings > Environment Variables
NODE_ENV=production
NEXTAUTH_URL=https://tu-app.vercel.app
NEXTAUTH_SECRET=tu-secret-de-32-caracteres-minimo
DATABASE_URL=postgresql://user:pass@host.neon.tech/db?sslmode=require
GOOGLE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-tu-client-secret
```

## 📱 Verificación Post-Deployment

```bash
# 1. Health check automatico
curl https://tu-app.vercel.app/api/health

# 2. Verificar que la app carga
curl https://tu-app.vercel.app

# 3. Verificar auth
curl https://tu-app.vercel.app/api/auth/providers
```

## 🚨 Troubleshooting Rápido

### Error de Build
```bash
# Limpiar cache y reinstalar
npm run install:clean
npm run build
```

### Error de Database
```bash
# Verificar conexión
npx prisma db push --preview-feature --dry-run
```

### Error de Variables
```bash
# Verificar variables en Vercel
vercel env ls

# Descargar variables localmente
vercel env pull .env.vercel.local
```

### Rollback Rápido
```bash
# En Vercel Dashboard:
# 1. Ir a Deployments
# 2. Buscar deployment anterior estable
# 3. Click "Promote to Production"
```

## 🎯 URLs Importantes

Una vez deployado:
- App: `https://tu-app.vercel.app`
- Health: `https://tu-app.vercel.app/api/health`
- Auth: `https://tu-app.vercel.app/auth/signin`

## ⏱️ Tiempos Estimados

- Deployment rápido: ~3-5 minutos
- Deployment completo: ~8-12 minutos
- Verificación: ~2 minutos
- Rollback: ~1-2 minutos

---

Para deployments de producción críticos, usar siempre `npm run deploy:full` que incluye todas las verificaciones de seguridad y calidad.