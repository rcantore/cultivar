# Quick Start: Google OAuth 2.0 para Cultivar Dashboard

Esta es una guía rápida para configurar Google OAuth 2.0. Para la guía completa, consulta [GOOGLE_CLOUD_SETUP.md](./GOOGLE_CLOUD_SETUP.md).

## 🚀 Setup en 15 minutos

### 1. Google Cloud Console (5 minutos)
1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea proyecto: `cultivar-dashboard`
3. Habilita APIs:
   - Google Classroom API
   - People API
   - Google Calendar API

### 2. OAuth Configuration (5 minutos)
1. **APIs y servicios** > **Pantalla de consentimiento OAuth**
2. Selecciona **"Externo"**
3. Completa información básica:
   ```
   Nombre: Cultivar Dashboard
   Email soporte: tu-email@ejemplo.com
   ```
4. Agrega scopes:
   ```
   openid, email, profile
   https://www.googleapis.com/auth/classroom.courses.readonly
   https://www.googleapis.com/auth/classroom.rosters.readonly
   https://www.googleapis.com/auth/classroom.coursework.students.readonly
   https://www.googleapis.com/auth/classroom.student-submissions.students.readonly
   ```

### 3. Crear Credenciales (3 minutos)
1. **APIs y servicios** > **Credenciales**
2. **Crear credenciales** > **ID de cliente OAuth 2.0**
3. Tipo: **Aplicación web**
4. URIs de redirección:
   ```
   http://localhost:3000/api/auth/callback/google
   ```
5. Guarda `Client ID` y `Client Secret`

### 4. Variables de Entorno (2 minutos)
Crea `.env.local`:
```bash
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=tu-secret-de-32-caracteres-minimo
GOOGLE_CLIENT_ID=tu-client-id-de-google
GOOGLE_CLIENT_SECRET=tu-client-secret-de-google
DATABASE_URL="postgresql://user:pass@localhost:5432/cultivar"
```

## 🧪 Test Rápido
```bash
npm run dev
# Ve a http://localhost:3000
# Prueba login con Google
```

## 🔧 Troubleshooting Rápido

### Error: "redirect_uri_mismatch"
- Verifica URI en Google Cloud: `http://localhost:3000/api/auth/callback/google`

### Error: "access_denied"
- Agrega tu email en "Usuarios de prueba" en Google Cloud

### Error: "invalid_client"
- Verifica `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `.env.local`

## 📚 Recursos
- [Guía Completa](./GOOGLE_CLOUD_SETUP.md)
- [Checklist de Verificación](./VERIFICATION_CHECKLIST.md)
- [Google Cloud Console](https://console.cloud.google.com/)
- [NextAuth.js Docs](https://next-auth.js.org/)