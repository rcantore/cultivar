# Checklist de Verificación - Configuración Google Cloud OAuth 2.0

## Información del Proyecto
- **Proyecto**: Cultivar Dashboard
- **Fecha de verificación**: _______________
- **Verificado por**: _______________
- **Entorno**: [ ] Desarrollo [ ] Producción

---

## 1. Pre-requisitos
- [ ] Cuenta de Google con acceso administrativo
- [ ] Proyecto Next.js funcionando localmente
- [ ] NextAuth.js instalado (`npm list next-auth`)
- [ ] Variables de entorno template copiadas

---

## 2. Google Cloud Console - Configuración del Proyecto

### 2.1 Creación del Proyecto
- [ ] Proyecto creado en Google Cloud Console
- [ ] Nombre del proyecto: `cultivar-dashboard`
- [ ] Project ID anotado: _______________
- [ ] Facturación configurada (si es necesaria)

### 2.2 APIs Habilitadas
Verificar en **APIs y servicios > Biblioteca**:
- [ ] Google Classroom API - Estado: Habilitada
- [ ] Google Calendar API - Estado: Habilitada
- [ ] People API - Estado: Habilitada
- [ ] Google+ API (si es necesario) - Estado: Habilitada

**Comando de verificación**:
```bash
# En Google Cloud Shell o con gcloud CLI
gcloud services list --enabled --project=[PROJECT-ID]
```

---

## 3. Pantalla de Consentimiento OAuth

### 3.1 Configuración Básica
- [ ] Tipo de usuario: **Externo** seleccionado
- [ ] Nombre de aplicación: `Cultivar Dashboard`
- [ ] Correo de asistencia técnica configurado
- [ ] Dominio de aplicación agregado
- [ ] Política de privacidad URL configurada (opcional)

### 3.2 Scopes Configurados
Verificar que los siguientes scopes estén agregados:
- [ ] `openid`
- [ ] `email`
- [ ] `profile`
- [ ] `https://www.googleapis.com/auth/classroom.courses.readonly`
- [ ] `https://www.googleapis.com/auth/classroom.rosters.readonly`
- [ ] `https://www.googleapis.com/auth/classroom.coursework.students.readonly`
- [ ] `https://www.googleapis.com/auth/classroom.student-submissions.students.readonly`
- [ ] `https://www.googleapis.com/auth/classroom.profile.emails`

### 3.3 Usuarios de Prueba (Solo Desarrollo)
- [ ] Al menos 1 usuario de prueba agregado
- [ ] Tu email personal/trabajo incluido
- [ ] Emails de otros desarrolladores incluidos

---

## 4. Credenciales OAuth 2.0

### 4.1 Creación de Credenciales
- [ ] Cliente OAuth 2.0 creado
- [ ] Tipo: **Aplicación web**
- [ ] Nombre descriptivo asignado

### 4.2 URIs de Redirección
**Desarrollo** (verificar exactitud):
- [ ] `http://localhost:3000/api/auth/callback/google`
- [ ] `http://127.0.0.1:3000/api/auth/callback/google`

**Producción** (si aplica):
- [ ] `https://[tu-dominio]/api/auth/callback/google`
- [ ] Dominio de producción: _______________

### 4.3 Credenciales Obtenidas
- [ ] Client ID copiado y guardado
- [ ] Client Secret copiado y guardado
- [ ] **IMPORTANTE**: Credenciales guardadas de forma segura

---

## 5. Variables de Entorno

### 5.1 Archivo .env.local
- [ ] Archivo `.env.local` creado desde template
- [ ] `.env.local` incluido en `.gitignore`
- [ ] Todas las variables requeridas completadas

### 5.2 Variables Obligatorias Verificadas
- [ ] `NEXTAUTH_URL` - URL correcta para entorno
- [ ] `NEXTAUTH_SECRET` - Mínimo 32 caracteres
- [ ] `GOOGLE_CLIENT_ID` - Coincide con Google Cloud
- [ ] `GOOGLE_CLIENT_SECRET` - Coincide con Google Cloud
- [ ] `DATABASE_URL` - String de conexión válida

**Test de variables**:
```bash
# Verificar que las variables están cargadas
npm run dev
# En otra terminal:
curl http://localhost:3000/api/auth/providers
```

---

## 6. Configuración de NextAuth

### 6.1 Provider de Google
- [ ] Google Provider configurado en NextAuth
- [ ] Scopes incluidos en configuración
- [ ] Callbacks configurados para acceso a tokens

**Archivo de configuración ubicado en**: _______________

### 6.2 Verificación de Código
```javascript
// Verificar que esta configuración esté presente
GoogleProvider({
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  authorization: {
    params: {
      scope: "openid email profile https://www.googleapis.com/auth/classroom.courses.readonly ..."
    }
  }
})
```
- [ ] Configuración coincide con template

---

## 7. Testing Funcional

### 7.1 Test Básico de Autenticación
- [ ] Aplicación inicia sin errores: `npm run dev`
- [ ] Página de login accesible
- [ ] Botón "Sign in with Google" presente
- [ ] No hay errores en consola del navegador

### 7.2 Flujo de OAuth Completo
- [ ] Clic en "Sign in with Google" funciona
- [ ] Redirección a Google exitosa
- [ ] Pantalla de consentimiento aparece con scopes correctos
- [ ] Autorización exitosa
- [ ] Redirección de vuelta a la aplicación exitosa
- [ ] Usuario logueado correctamente

### 7.3 Verificación de Permisos
- [ ] Acceso a Google Classroom API confirmado
- [ ] Tokens de acceso se obtienen correctamente
- [ ] Refresh tokens funcionan (si implementado)

**Test de API**:
```bash
# Crear endpoint de test o usar herramientas
curl -H "Authorization: Bearer [ACCESS_TOKEN]" \
  "https://classroom.googleapis.com/v1/courses"
```

---

## 8. Seguridad y Mejores Prácticas

### 8.1 Configuración de Seguridad
- [ ] Credenciales OAuth nunca en código fuente
- [ ] `.env.local` en `.gitignore`
- [ ] Dominios restringidos apropiadamente
- [ ] HTTPS configurado en producción

### 8.2 Rate Limiting y Monitoreo
- [ ] Rate limiting implementado (recomendado)
- [ ] Logs de errores configurados
- [ ] Monitoreo de cuotas de Google API configurado

---

## 9. Troubleshooting Realizado

### 9.1 Errores Comunes Verificados
- [ ] No hay error "redirect_uri_mismatch"
- [ ] No hay error "access_denied"
- [ ] No hay error "invalid_client"
- [ ] Tokens no expiran inmediatamente

### 9.2 Logs y Debug
- [ ] Logs de NextAuth habilitados en desarrollo
- [ ] Errores específicos documentados (si los hay)
- [ ] Soluciones aplicadas documentadas

**Errores encontrados y soluciones**:
_______________________________________________
_______________________________________________
_______________________________________________

---

## 10. Preparación para Producción

### 10.1 Configuración de Producción (Si Aplica)
- [ ] Variables de entorno configuradas en plataforma de deploy
- [ ] URLs de producción agregadas a Google Cloud Console
- [ ] SSL/HTTPS verificado
- [ ] Pantalla de consentimiento enviada para revisión de Google

### 10.2 Verificación Final de Producción
- [ ] Login funciona en producción
- [ ] APIs de Google accesibles en producción
- [ ] Performance aceptable
- [ ] Sin errores en logs de producción

---

## 11. Documentación y Handoff

### 11.1 Documentación Completada
- [ ] Credenciales documentadas en lugar seguro
- [ ] Configuración documentada
- [ ] Proceso de deployment documentado
- [ ] Contactos de soporte identificados

### 11.2 Transferencia de Conocimiento
- [ ] Equipo informado sobre configuración
- [ ] Accesos necesarios compartidos
- [ ] Proceso de troubleshooting explicado

---

## Notas Adicionales

### Observaciones:
_______________________________________________
_______________________________________________
_______________________________________________

### Próximos Pasos:
_______________________________________________
_______________________________________________
_______________________________________________

### Contactos Importantes:
- **Google Cloud Admin**: _______________
- **Desarrollador Principal**: _______________
- **Responsable DevOps**: _______________

---

## Firmas de Verificación

**Configuración completada por**:
- Nombre: _______________
- Fecha: _______________
- Firma: _______________

**Revisado por**:
- Nombre: _______________
- Fecha: _______________
- Firma: _______________

**Aprobado para producción por**:
- Nombre: _______________
- Fecha: _______________
- Firma: _______________

---

**Estados del Checklist**:
- [ ] ✅ Completado exitosamente
- [ ] ⚠️  Completado con observaciones
- [ ] ❌ No completado / Con errores
- [ ] 🔄 En progreso
- [ ] ➖ No aplica

**Porcentaje de completitud**: _____ / 100%