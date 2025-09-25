# Comandos de Migración para Cultivar Dashboard

## Configuración Inicial

### 1. Variables de Entorno
Crear archivo `.env` en la raíz del proyecto con:

```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/cultivar_dashboard?schema=public"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key-here"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Google Classroom API
GOOGLE_CLASSROOM_SCOPE="https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.students.readonly"
```

### 2. Instalación de Dependencias
Si no están instaladas, ejecutar:

```bash
npm install @prisma/client prisma
```

### 3. Generar Cliente Prisma
```bash
npx prisma generate
```

## Comandos de Migración

### Desarrollo - Primera Migración
```bash
# Crear y aplicar migración inicial
npx prisma migrate dev --name init

# O usar push para desarrollo rápido (no recomendado para producción)
npx prisma db push
```

### Producción
```bash
# Aplicar migraciones pendientes
npx prisma migrate deploy
```

### Comandos Útiles

#### Resetear Base de Datos (CUIDADO - Borra todos los datos)
```bash
npx prisma migrate reset
```

#### Ver Estado de Migraciones
```bash
npx prisma migrate status
```

#### Abrir Prisma Studio (Interfaz gráfica)
```bash
npx prisma studio
```

#### Generar Migración sin Aplicar
```bash
npx prisma migrate dev --create-only --name your-migration-name
```

#### Aplicar Migración Específica
```bash
npx prisma migrate resolve --applied "migration-name"
```

## Comandos de Seeding (Opcional)

### Crear archivo de seed
```bash
# Crear prisma/seed.ts
touch prisma/seed.ts
```

### Ejecutar seed
```bash
npx prisma db seed
```

## Configuración en package.json

Agregar estos scripts si no existen:

```json
{
  "scripts": {
    "db:migrate": "prisma migrate dev",
    "db:reset": "prisma migrate reset",
    "db:deploy": "prisma migrate deploy",
    "db:status": "prisma migrate status",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:studio": "prisma studio",
    "db:seed": "prisma db seed"
  },
  "prisma": {
    "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
  }
}
```

## Notas Importantes

1. **Desarrollo**: Usar `prisma migrate dev` para cambios en el schema
2. **Producción**: Usar `prisma migrate deploy` para aplicar migraciones
3. **Backup**: Siempre hacer backup antes de migraciones en producción
4. **Indices**: Los índices están definidos en el schema para optimizar consultas frecuentes
5. **Cascade**: Las relaciones tienen `onDelete: Cascade` donde corresponde para mantener integridad