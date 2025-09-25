# ✅ Production Checklist - Cultivar Dashboard

Esta checklist te ayuda a verificar que todos los aspectos críticos están configurados correctamente antes y después del deployment.

## 📋 Pre-Deployment Checklist

### 🔧 Configuración de Servicios

- [ ] **Neon PostgreSQL Database**
  - [ ] Proyecto creado en Neon
  - [ ] Database configurada con SSL
  - [ ] Connection string obtenida
  - [ ] Test de conexión exitoso

- [ ] **Upstash Redis Cache**
  - [ ] Database Redis creada
  - [ ] Region coincide con Neon (us-east-1)
  - [ ] REST URL y Token obtenidos
  - [ ] Test de conexión exitoso

- [ ] **Google Cloud Console**
  - [ ] Proyecto creado
  - [ ] APIs habilitadas (Google+, Classroom, OAuth2)
  - [ ] OAuth Consent Screen configurado
  - [ ] OAuth 2.0 credentials creadas
  - [ ] Redirect URIs configuradas
  - [ ] Client ID y Secret obtenidos

- [ ] **SendGrid (Opcional)**
  - [ ] Cuenta creada
  - [ ] API Key generada
  - [ ] Sender email verificado

### 🔐 Seguridad y Variables

- [ ] **NextAuth Configuration**
  - [ ] NEXTAUTH_SECRET generado (≥32 caracteres)
  - [ ] NEXTAUTH_URL configurada
  - [ ] Secret nunca commiteado al código

- [ ] **Environment Variables**
  - [ ] Todas las variables requeridas definidas
  - [ ] Variables sensibles marcadas como encrypted en Vercel
  - [ ] No hay variables hardcodeadas en el código
  - [ ] Template de variables actualizado

- [ ] **Security Headers**
  - [ ] CSP configurado para producción
  - [ ] HSTS habilitado
  - [ ] Headers de seguridad configurados
  - [ ] Rate limiting configurado

### 📦 Código y Build

- [ ] **Code Quality**
  - [ ] TypeScript compilation sin errores
  - [ ] ESLint passing
  - [ ] No console.logs en producción
  - [ ] Error handling apropiado

- [ ] **Database**
  - [ ] Schema de Prisma actualizado
  - [ ] Migraciones preparadas
  - [ ] Backup de datos existentes

- [ ] **Dependencies**
  - [ ] Packages actualizados
  - [ ] No vulnerabilidades críticas
  - [ ] package.json y package-lock.json sincronizados

### 🚀 Deployment Configuration

- [ ] **Vercel Setup**
  - [ ] Proyecto conectado desde GitHub
  - [ ] Build command configurado (`npm run build`)
  - [ ] Output directory configurado (`.next`)
  - [ ] Node.js version especificada (18.x)

- [ ] **vercel.json**
  - [ ] Configuración optimizada para producción
  - [ ] Functions timeout configurado
  - [ ] Cron jobs configurados
  - [ ] Headers de seguridad definidos
  - [ ] Redirects y rewrites configurados

## 🎯 Deployment Execution

### Paso 1: Pre-deployment Checks
```bash
./scripts/pre-deployment-checks.sh
```

- [ ] Estructura del proyecto ✅
- [ ] Variables de entorno ✅
- [ ] Build exitoso ✅
- [ ] Database connection ✅
- [ ] Redis connection ✅
- [ ] Security configuration ✅
- [ ] Google OAuth ✅
- [ ] Vercel configuration ✅
- [ ] Code quality ✅

### Paso 2: Database Migration
```bash
./scripts/migrate-production.sh
```

- [ ] Backup creado
- [ ] Schema validation exitosa
- [ ] Migration aplicada sin errores
- [ ] Post-migration verification exitosa

### Paso 3: Deployment
```bash
./scripts/deploy.sh --environment production
```

- [ ] Build completado sin errores
- [ ] Deployment en Vercel exitoso
- [ ] URL de producción obtenida

## ✅ Post-Deployment Checklist

### 🔍 Verificación Automática
```bash
./scripts/post-deployment-verify.sh https://tu-app.vercel.app
```

- [ ] **Application Accessibility**
  - [ ] Home page loads (200 OK)
  - [ ] Auth page accessible
  - [ ] Health check endpoint working

- [ ] **API Endpoints**
  - [ ] /api/auth/providers (200 OK)
  - [ ] /api/auth/session (200 OK)
  - [ ] /api/health (200 OK)

- [ ] **Security Headers**
  - [ ] X-Frame-Options present
  - [ ] X-Content-Type-Options present
  - [ ] Strict-Transport-Security present
  - [ ] Content-Security-Policy present
  - [ ] X-Powered-By header removed

- [ ] **Static Resources**
  - [ ] Favicon accessible
  - [ ] Static assets configured
  - [ ] Proper caching headers

- [ ] **External Services**
  - [ ] Google APIs connectivity
  - [ ] Database connectivity
  - [ ] Redis connectivity (or fallback active)

### 🧪 Verificación Manual

- [ ] **Authentication Flow**
  - [ ] Sign in page loads
  - [ ] Google OAuth redirects correctly
  - [ ] User session persists
  - [ ] Sign out works correctly

- [ ] **Role-based Access**
  - [ ] Student dashboard accessible for students
  - [ ] Teacher dashboard accessible for teachers
  - [ ] Coordinator dashboard accessible for coordinators
  - [ ] Unauthorized access properly blocked

- [ ] **Google Classroom Integration**
  - [ ] Can list courses (if user has access)
  - [ ] Can sync assignments
  - [ ] Error handling works for API failures

- [ ] **Performance**
  - [ ] Page load time < 3 seconds
  - [ ] API response time < 2 seconds
  - [ ] No JavaScript errors in console

### 📊 Monitoring Setup

- [ ] **Health Monitoring**
  - [ ] /api/health endpoint responding correctly
  - [ ] Database health check working
  - [ ] Redis health check working
  - [ ] External API health check working

- [ ] **Error Tracking**
  - [ ] Application errors logged in Vercel
  - [ ] 404/500 errors properly handled
  - [ ] Security events logged

- [ ] **Performance Monitoring**
  - [ ] Response times tracked
  - [ ] Error rates monitored
  - [ ] Resource usage tracked

## 🚨 Production Environment Verification

### Domain and SSL

- [ ] **Domain Configuration**
  - [ ] Custom domain configured (if applicable)
  - [ ] DNS records properly set
  - [ ] SSL certificate valid
  - [ ] HTTPS redirects working

### Security

- [ ] **Rate Limiting**
  - [ ] API rate limiting active
  - [ ] Auth rate limiting more restrictive
  - [ ] Proper error messages for rate limit

- [ ] **CORS**
  - [ ] Only allowed origins accepted
  - [ ] Preflight requests working
  - [ ] Credentials properly handled

- [ ] **Input Validation**
  - [ ] XSS protection active
  - [ ] SQL injection prevention
  - [ ] CSRF protection enabled

### Data and Backup

- [ ] **Database**
  - [ ] Automatic backups enabled (Neon)
  - [ ] Connection pooling configured
  - [ ] Query performance acceptable

- [ ] **Redis Cache**
  - [ ] Cache hit rate reasonable
  - [ ] TTL configured appropriately
  - [ ] Fallback strategy working

## 📈 Go-Live Checklist

### Final Verification

- [ ] **All systems operational**
  - [ ] Application fully functional
  - [ ] All integrations working
  - [ ] Performance acceptable
  - [ ] Security measures in place

- [ ] **Documentation**
  - [ ] Deployment documentation updated
  - [ ] User guides available
  - [ ] API documentation current
  - [ ] Troubleshooting guide accessible

- [ ] **Team Notification**
  - [ ] Stakeholders notified of go-live
  - [ ] Support team briefed
  - [ ] Monitoring alerts configured
  - [ ] Incident response plan ready

## 🔍 Post-Launch Monitoring (First 24 Hours)

### Hour 1
- [ ] All health checks passing
- [ ] No critical errors in logs
- [ ] User authentication working
- [ ] Core functionality operational

### Hour 6
- [ ] Performance metrics within acceptable range
- [ ] Error rates below threshold
- [ ] External API integrations stable
- [ ] Cache performance good

### Hour 24
- [ ] System stability confirmed
- [ ] All scheduled tasks running
- [ ] User feedback positive
- [ ] No security incidents

## 🚑 Rollback Plan (if needed)

- [ ] **Quick Rollback**
  ```bash
  # In Vercel Dashboard:
  # 1. Go to Deployments
  # 2. Find previous stable deployment
  # 3. Click "Promote to Production"
  ```

- [ ] **Database Rollback** (if needed)
  ```bash
  # Restore from backup (contact Neon support if needed)
  # Or run reverse migrations
  ./scripts/migrate-production.sh --rollback
  ```

- [ ] **Incident Communication**
  - [ ] Notify users of temporary issues
  - [ ] Update status page (if available)
  - [ ] Document incident for post-mortem

## 📞 Emergency Contacts

- **Vercel Support:** [vercel.com/help](https://vercel.com/help)
- **Neon Support:** [neon.tech/docs/support](https://neon.tech/docs/support)
- **Upstash Support:** [upstash.com/docs/support](https://upstash.com/docs/support)
- **Google Cloud Support:** [cloud.google.com/support](https://cloud.google.com/support)

## 🎯 Success Criteria

Deployment is considered successful when:

- ✅ All health checks passing
- ✅ User authentication functional
- ✅ All role-based dashboards accessible
- ✅ Google Classroom integration working
- ✅ Performance within acceptable limits
- ✅ Security measures operational
- ✅ Error rates below 1%
- ✅ No critical incidents in first 24 hours

---

## 📝 Sign-off

**Deployment completed by:** _________________
**Date:** _________________
**Environment:** Production
**Version:** _________________
**All checks completed:** ☐ Yes ☐ No

**Notes:**
_________________________________________________
_________________________________________________
_________________________________________________

**Next review date:** _________________