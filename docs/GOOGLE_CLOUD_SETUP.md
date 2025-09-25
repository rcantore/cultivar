# Guía Completa: Configuración Google Cloud Console y OAuth 2.0 para Cultivar

## Tabla de Contenidos
1. [Configuración Inicial de Google Cloud Console](#1-configuración-inicial-de-google-cloud-console)
2. [Habilitación de APIs Necesarias](#2-habilitación-de-apis-necesarias)
3. [Configuración de Pantalla de Consentimiento OAuth](#3-configuración-de-pantalla-de-consentimiento-oauth)
4. [Creación de Credenciales OAuth 2.0](#4-creación-de-credenciales-oauth-20)
5. [Configuración de Scopes Específicos](#5-configuración-de-scopes-específicos)
6. [Configuración de Seguridad](#6-configuración-de-seguridad)
7. [Variables de Entorno](#7-variables-de-entorno)
8. [Testing y Verificación](#8-testing-y-verificación)
9. [Troubleshooting](#9-troubleshooting)
10. [Checklist de Verificación](#10-checklist-de-verificación)

---

## 1. Configuración Inicial de Google Cloud Console

### Paso 1.1: Acceso a Google Cloud Console
1. Navega a [Google Cloud Console](https://console.cloud.google.com/)
2. Inicia sesión con tu cuenta de Google (usa una cuenta organizacional si es posible)

### Paso 1.2: Crear Nuevo Proyecto
1. En la parte superior, haz clic en el selector de proyecto
2. Haz clic en **"Nuevo Proyecto"**
3. Completa la información:
   - **Nombre del proyecto**: `cultivar-dashboard`
   - **ID del proyecto**: `cultivar-dashboard-[RANDOM]` (se genera automáticamente)
   - **Organización**: Selecciona tu organización (opcional)
   - **Ubicación**: Selecciona la carpeta apropiada (opcional)
4. Haz clic en **"Crear"**
5. Espera a que se complete la creación (1-2 minutos)

### Paso 1.3: Verificar Facturación
1. Ve a **Facturación** en el menú lateral
2. Asocia una cuenta de facturación válida
3. **Nota**: Para desarrollo, los quotas gratuitos suelen ser suficientes

---

## 2. Habilitación de APIs Necesarias

### Paso 2.1: Acceder a la Biblioteca de APIs
1. En el menú lateral, ve a **APIs y servicios** > **Biblioteca**
2. Busca y habilita las siguientes APIs:

### APIs Requeridas:

#### Google Classroom API
1. Busca "Google Classroom API"
2. Haz clic en **"Habilitar"**
3. Espera confirmación

#### Google Calendar API
1. Busca "Google Calendar API"
2. Haz clic en **"Habilitar"**
3. Espera confirmación

#### People API
1. Busca "People API"
2. Haz clic en **"Habilitar"**
3. Espera confirmación

#### Google+ API (Legacy - si es necesario)
1. Busca "Google+ API"
2. Haz clic en **"Habilitar"** (para compatibilidad con ciertos scopes)

### Paso 2.2: Verificar APIs Habilitadas
1. Ve a **APIs y servicios** > **APIs habilitadas**
2. Confirma que todas las APIs aparecen en la lista

---

## 3. Configuración de Pantalla de Consentimiento OAuth

### Paso 3.1: Configurar Pantalla de Consentimiento
1. Ve a **APIs y servicios** > **Pantalla de consentimiento de OAuth**
2. Selecciona **"Externo"** (para permitir cualquier usuario con cuenta de Google)
3. Haz clic en **"Crear"**

### Paso 3.2: Información de la Aplicación
Completa la información básica:

```
Nombre de la aplicación: Cultivar Dashboard
Correo de asistencia técnica: [tu-email@dominio.com]
Logo de la aplicación: [Opcional - subir logo 120x120px]
Dominios de aplicación:
  - Dominio de aplicación: cultivar-dashboard.vercel.app (o tu dominio)
  - Página principal de la aplicación: https://cultivar-dashboard.vercel.app
  - Política de privacidad: https://cultivar-dashboard.vercel.app/privacy
  - Condiciones de servicio: https://cultivar-dashboard.vercel.app/terms
Correo de contacto del desarrollador: [tu-email@dominio.com]
```

### Paso 3.3: Configurar Scopes
1. Haz clic en **"Agregar o quitar alcances"**
2. Selecciona los scopes necesarios (ver sección 5)
3. Haz clic en **"Actualizar"**

### Paso 3.4: Usuarios de Prueba (Desarrollo)
1. En la sección **"Usuarios de prueba"**, haz clic en **"Agregar usuarios"**
2. Agrega emails de usuarios que necesiten acceso durante desarrollo:
   ```
   desarrollador1@gmail.com
   desarrollador2@gmail.com
   usuario.prueba@gmail.com
   ```
3. Haz clic en **"Guardar"**

### Paso 3.5: Resumen y Envío
1. Revisa la configuración
2. Para producción, envía para revisión de Google (proceso de 1-2 semanas)
3. Para desarrollo, mantén en modo "Testing"

---

## 4. Creación de Credenciales OAuth 2.0

### Paso 4.1: Crear Credenciales
1. Ve a **APIs y servicios** > **Credenciales**
2. Haz clic en **"+ Crear credenciales"**
3. Selecciona **"ID de cliente de OAuth 2.0"**

### Paso 4.2: Configurar Cliente OAuth
1. **Tipo de aplicación**: Aplicación web
2. **Nombre**: `Cultivar Dashboard - Web Client`

### Paso 4.3: Configurar URIs de Redirección
Configura las URLs de redirect autorizadas:

**Para Desarrollo:**
```
http://localhost:3000/api/auth/callback/google
http://127.0.0.1:3000/api/auth/callback/google
```

**Para Producción:**
```
https://cultivar-dashboard.vercel.app/api/auth/callback/google
https://tu-dominio.com/api/auth/callback/google
```

### Paso 4.4: Descargar Credenciales
1. Haz clic en **"Crear"**
2. Copia el **Client ID** y **Client Secret**
3. **IMPORTANTE**: Guarda estas credenciales de forma segura

---

## 5. Configuración de Scopes Específicos

### Scopes Requeridos para Google Classroom

Los siguientes scopes deben estar configurados en tu aplicación:

#### Scopes Básicos de Autenticación:
```
openid
email
profile
```

#### Scopes de Google Classroom:
```
https://www.googleapis.com/auth/classroom.courses.readonly
https://www.googleapis.com/auth/classroom.rosters.readonly
https://www.googleapis.com/auth/classroom.coursework.students.readonly
https://www.googleapis.com/auth/classroom.student-submissions.students.readonly
https://www.googleapis.com/auth/classroom.profile.emails
```

#### Scopes Adicionales (opcionales):
```
https://www.googleapis.com/auth/calendar.readonly
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/userinfo.profile
```

### Configuración en NextAuth.js
En tu configuración de NextAuth, asegúrate de incluir estos scopes:

```javascript
// lib/auth.ts o similar
GoogleProvider({
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  authorization: {
    params: {
      scope: [
        "openid",
        "email",
        "profile",
        "https://www.googleapis.com/auth/classroom.courses.readonly",
        "https://www.googleapis.com/auth/classroom.rosters.readonly",
        "https://www.googleapis.com/auth/classroom.coursework.students.readonly",
        "https://www.googleapis.com/auth/classroom.student-submissions.students.readonly",
        "https://www.googleapis.com/auth/classroom.profile.emails"
      ].join(" ")
    }
  }
})
```

---

## 6. Configuración de Seguridad

### 6.1: Dominios Autorizados
En Google Cloud Console, configura los dominios autorizados:

**Desarrollo:**
- `localhost:3000`
- `127.0.0.1:3000`

**Producción:**
- `cultivar-dashboard.vercel.app`
- `tu-dominio-personalizado.com`

### 6.2: Restricciones de API Key (si aplica)
1. Ve a **APIs y servicios** > **Credenciales**
2. Si creaste API Keys, configura restricciones:
   - **Restricciones de aplicación**: Referentes HTTP
   - **Sitios web permitidos**: Agrega tus dominios

### 6.3: Configuración de CORS
Asegúrate que tu aplicación Next.js tenga configurado CORS apropiadamente:

```javascript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: process.env.ALLOWED_ORIGIN || 'http://localhost:3000' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ]
  },
}
```

---

## 7. Variables de Entorno

### Template .env.local

Crea un archivo `.env.local` en la raíz del proyecto con las siguientes variables:

```bash
# =================================
# CONFIGURACIÓN DE AUTENTICACIÓN
# =================================

# NextAuth.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=tu-secret-muy-seguro-aqui-minimo-32-caracteres

# Google OAuth 2.0 Credentials
GOOGLE_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abcdefghijklmnopqrstuvwxyz123456

# =================================
# CONFIGURACIÓN DE GOOGLE APIS
# =================================

# Google Cloud Project ID
GOOGLE_CLOUD_PROJECT_ID=cultivar-dashboard-123456

# Google APIs Configuration (opcional, para uso directo de APIs)
GOOGLE_API_KEY=AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456789

# =================================
# CONFIGURACIÓN DE BASE DE DATOS
# =================================

# Database URL (Prisma)
DATABASE_URL="postgresql://username:password@localhost:5432/cultivar_db?schema=public"

# =================================
# CONFIGURACIÓN DE ENTORNO
# =================================

# Environment
NODE_ENV=development
VERCEL_ENV=development

# Allowed Origins for CORS
ALLOWED_ORIGIN=http://localhost:3000

# =================================
# CONFIGURACIÓN DE LOGGING
# =================================

# Debug mode
DEBUG=true
LOG_LEVEL=info
```

### Variables para Producción (.env)

```bash
# =================================
# CONFIGURACIÓN DE PRODUCCIÓN
# =================================

# NextAuth.js Configuration
NEXTAUTH_URL=https://cultivar-dashboard.vercel.app
NEXTAUTH_SECRET=super-secret-production-key-64-caracteres-minimo-para-seguridad-maxima

# Google OAuth 2.0 Credentials (Mismas que desarrollo)
GOOGLE_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abcdefghijklmnopqrstuvwxyz123456

# Google Cloud Project ID
GOOGLE_CLOUD_PROJECT_ID=cultivar-dashboard-123456

# Database URL (Production)
DATABASE_URL="postgresql://user:pass@prod-host:5432/cultivar_prod?schema=public"

# Environment
NODE_ENV=production
VERCEL_ENV=production

# Allowed Origins for CORS
ALLOWED_ORIGIN=https://cultivar-dashboard.vercel.app

# Logging
DEBUG=false
LOG_LEVEL=warn
```

### Explicación de Variables:

#### Variables de NextAuth:
- **NEXTAUTH_URL**: URL base de tu aplicación
- **NEXTAUTH_SECRET**: Clave secreta para encriptar tokens (mínimo 32 caracteres)

#### Variables de Google OAuth:
- **GOOGLE_CLIENT_ID**: ID del cliente OAuth obtenido de Google Cloud
- **GOOGLE_CLIENT_SECRET**: Secret del cliente OAuth (mantener seguro)

#### Variables de Google Cloud:
- **GOOGLE_CLOUD_PROJECT_ID**: ID del proyecto de Google Cloud
- **GOOGLE_API_KEY**: Clave de API para acceso directo (opcional)

#### Variables de Configuración:
- **NODE_ENV**: Entorno de ejecución (development/production)
- **VERCEL_ENV**: Entorno específico de Vercel
- **ALLOWED_ORIGIN**: Dominio permitido para CORS
- **DATABASE_URL**: String de conexión a la base de datos

---

## 8. Testing y Verificación

### 8.1: Test Básico de OAuth

Crea un archivo de test para verificar la configuración:

```javascript
// lib/test-auth.js
import { getServerSession } from "next-auth/next"
import { authOptions } from "./auth"

export async function testGoogleAuth(req, res) {
  try {
    const session = await getServerSession(req, res, authOptions)

    if (!session) {
      return { status: 'error', message: 'No session found' }
    }

    // Test Google Classroom API access
    const response = await fetch('https://classroom.googleapis.com/v1/courses', {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json'
      }
    })

    if (response.ok) {
      const data = await response.json()
      return {
        status: 'success',
        message: 'Google Classroom API access working',
        coursesCount: data.courses?.length || 0
      }
    } else {
      return {
        status: 'error',
        message: `API Error: ${response.status} ${response.statusText}`
      }
    }

  } catch (error) {
    return {
      status: 'error',
      message: `Test failed: ${error.message}`
    }
  }
}
```

### 8.2: Endpoint de Verificación

```javascript
// pages/api/test-auth.js
import { testGoogleAuth } from '../../lib/test-auth'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const result = await testGoogleAuth(req, res)
  res.status(result.status === 'success' ? 200 : 400).json(result)
}
```

### 8.3: Test Manual
1. Inicia tu aplicación: `npm run dev`
2. Ve a `http://localhost:3000`
3. Intenta iniciar sesión con Google
4. Verifica que aparezcan los permisos solicitados
5. Ve a `/api/test-auth` para verificar acceso a APIs

---

## 9. Troubleshooting

### Error: "redirect_uri_mismatch"
**Causa**: La URL de callback no coincide con las configuradas en Google Cloud.

**Solución**:
1. Ve a Google Cloud Console > APIs y servicios > Credenciales
2. Edita tu OAuth 2.0 client ID
3. Verifica que las URIs de redirección incluyan exactamente:
   - `http://localhost:3000/api/auth/callback/google` (desarrollo)
   - `https://tu-dominio.com/api/auth/callback/google` (producción)

### Error: "access_denied"
**Causa**: Los scopes solicitados no están aprobados o la app está en modo restringido.

**Solución**:
1. Verifica que los scopes estén correctamente configurados en la pantalla de consentimiento
2. Si estás en modo "Testing", asegúrate de que el usuario esté en la lista de usuarios de prueba
3. Para producción, envía la app para revisión de Google

### Error: "insufficient_permissions"
**Causa**: El usuario no ha otorgado los permisos necesarios o los tokens han expirado.

**Solución**:
1. Implementa refresh de tokens en NextAuth
2. Solicita nuevamente autorización al usuario
3. Verifica que los scopes en el código coincidan con los configurados

### Error: "quota_exceeded" o "rate_limit_exceeded"
**Causa**: Has excedido los límites de la API de Google.

**Solución**:
1. Ve a Google Cloud Console > APIs y servicios > Cuotas
2. Revisa el uso actual de las APIs
3. Implementa rate limiting en tu aplicación
4. Considera solicitar aumento de cuotas si es necesario

### Error: "invalid_client"
**Causa**: Las credenciales de OAuth están incorrectas o mal configuradas.

**Solución**:
1. Verifica que `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` sean correctos
2. Asegúrate de que no haya espacios extra en las variables de entorno
3. Confirma que el cliente OAuth esté habilitado en Google Cloud

### Error: "Token has been expired or revoked"
**Causa**: Los tokens de acceso han expirado o sido revocados.

**Solución**:
1. Implementa refresh token logic en NextAuth:
```javascript
callbacks: {
  async jwt({ token, account }) {
    if (account) {
      token.accessToken = account.access_token
      token.refreshToken = account.refresh_token
    }
    return token
  },
  async session({ session, token }) {
    session.accessToken = token.accessToken
    return session
  }
}
```

### Debugging Tips:

#### Habilitar Logs Detallados:
```javascript
// lib/auth.ts
export const authOptions = {
  debug: process.env.NODE_ENV === 'development',
  logger: {
    error(code, metadata) {
      console.error('NextAuth Error:', code, metadata)
    },
    warn(code) {
      console.warn('NextAuth Warning:', code)
    },
    debug(code, metadata) {
      console.log('NextAuth Debug:', code, metadata)
    }
  },
  // ... resto de la configuración
}
```

#### Verificar Variables de Entorno:
```javascript
// Agregar en tu componente de login
console.log('Environment check:', {
  hasClientId: !!process.env.GOOGLE_CLIENT_ID,
  hasClientSecret: !!process.env.GOOGLE_CLIENT_SECRET,
  nextAuthUrl: process.env.NEXTAUTH_URL,
  nodeEnv: process.env.NODE_ENV
})
```

---

## 10. Checklist de Verificación

### Pre-Setup
- [ ] Cuenta de Google con acceso a Google Cloud Console
- [ ] Proyecto Next.js configurado y funcionando
- [ ] NextAuth.js instalado y configurado básicamente

### Google Cloud Console
- [ ] Proyecto creado en Google Cloud Console
- [ ] Facturación configurada (si es necesario)
- [ ] Google Classroom API habilitada
- [ ] Google Calendar API habilitada
- [ ] People API habilitada
- [ ] Pantalla de consentimiento OAuth configurada
- [ ] Usuarios de prueba agregados (para desarrollo)
- [ ] Credenciales OAuth 2.0 creadas
- [ ] URIs de redirección configuradas correctamente

### Configuración Local
- [ ] Archivo `.env.local` creado con todas las variables
- [ ] `GOOGLE_CLIENT_ID` configurado correctamente
- [ ] `GOOGLE_CLIENT_SECRET` configurado correctamente
- [ ] `NEXTAUTH_URL` configurado correctamente
- [ ] `NEXTAUTH_SECRET` generado (mínimo 32 caracteres)

### Configuración de NextAuth
- [ ] Provider de Google configurado con scopes correctos
- [ ] Callbacks configurados para acceso a tokens
- [ ] Páginas personalizadas de auth configuradas (opcional)

### Testing
- [ ] Login con Google funciona en desarrollo
- [ ] Permisos solicitados aparecen correctamente
- [ ] Acceso a Google Classroom API funciona
- [ ] Tokens se almacenan correctamente
- [ ] Refresh de tokens funciona (si implementado)

### Producción
- [ ] Variables de entorno configuradas en plataforma de deploy
- [ ] URLs de producción agregadas a Google Cloud Console
- [ ] Pantalla de consentimiento enviada para revisión (si es necesario)
- [ ] SSL/HTTPS configurado correctamente
- [ ] CORS configurado apropiadamente

### Seguridad
- [ ] Credenciales nunca commiteadas a git
- [ ] `.env` agregado a `.gitignore`
- [ ] Dominios restringidos apropiadamente
- [ ] Rate limiting implementado (recomendado)
- [ ] Logs de seguridad configurados

### Monitoreo
- [ ] Logs de errores configurados
- [ ] Monitoreo de cuotas de API
- [ ] Alertas de errores configuradas (recomendado)

---

## Recursos Adicionales

### Documentación Oficial:
- [Google Cloud Console](https://console.cloud.google.com/)
- [Google Classroom API Documentation](https://developers.google.com/classroom)
- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Google OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)

### Herramientas Útiles:
- [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
- [JWT.io](https://jwt.io/) - Para debugging de tokens
- [Google API Explorer](https://developers.google.com/apis-explorer/)

### Comandos Útiles:
```bash
# Verificar variables de entorno
npm run env-check

# Generar secret seguro para NextAuth
openssl rand -base64 32

# Test de conexión a APIs
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  "https://classroom.googleapis.com/v1/courses"
```

---

**Última actualización**: 25 de septiembre de 2025
**Versión**: 1.0
**Proyecto**: Cultivar Dashboard