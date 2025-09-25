#!/bin/bash
# =================================
# SCRIPT DE MIGRACIÓN DE PRODUCCIÓN
# PROYECTO CULTIVAR DASHBOARD
# =================================

set -e

# Colors para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

success() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] SUCCESS: $1${NC}"
}

warning() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

# Crear backup antes de migrar
create_backup() {
    log "Creando backup de la base de datos..."

    local timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_file="backup_${timestamp}.sql"

    if command -v pg_dump &> /dev/null; then
        pg_dump "$DATABASE_URL" > "backups/${backup_file}" || error "Error al crear backup"
        success "Backup creado: backups/${backup_file}"
    else
        warning "pg_dump no está disponible, saltando backup automático"
        warning "Se recomienda crear un backup manual antes de continuar"
        read -p "¿Desea continuar sin backup automático? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            error "Operación cancelada por el usuario"
        fi
    fi
}

# Verificar estado de la base de datos antes de migrar
check_pre_migration_state() {
    log "Verificando estado pre-migración..."

    # Verificar conexión
    if ! npx prisma db push --preview-feature --accept-data-loss --dry-run &> /dev/null; then
        warning "Se detectaron cambios que requieren atención manual"
    fi

    # Mostrar estado actual
    log "Estado actual de la base de datos:"
    npx prisma db status || warning "No se pudo obtener el estado de la base de datos"
}

# Ejecutar migraciones de forma segura
safe_migration() {
    log "Ejecutando migraciones de forma segura..."

    # Generar cliente actualizado
    log "Regenerando cliente de Prisma..."
    npx prisma generate || error "Error al generar cliente"

    # Aplicar migraciones
    log "Aplicando migraciones..."

    if [ "$FORCE_MIGRATION" = "true" ]; then
        warning "MODO FORZADO: Se aplicarán migraciones sin confirmación"
        npx prisma db push --accept-data-loss || error "Error en migración forzada"
    else
        npx prisma db push || error "Error en migración"
    fi

    success "Migraciones aplicadas correctamente"
}

# Verificar estado post-migración
verify_post_migration() {
    log "Verificando estado post-migración..."

    # Verificar schema
    npx prisma validate || error "El schema no es válido después de la migración"

    # Verificar conexión y consultas básicas
    log "Verificando funcionalidad básica..."

    # Test de conexión con Node.js
    node -e "
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        async function test() {
            try {
                await prisma.\$connect();
                console.log('✅ Conexión exitosa');

                // Verificar que las tablas principales existen
                const userCount = await prisma.user.count();
                console.log(\`✅ Tabla users accesible: \${userCount} registros\`);

                await prisma.\$disconnect();
                console.log('✅ Desconexión exitosa');
            } catch (error) {
                console.error('❌ Error:', error.message);
                process.exit(1);
            }
        }

        test();
    " || error "Error en verificación post-migración"

    success "Verificación post-migración completada"
}

# Función principal
main() {
    log "Iniciando proceso de migración de producción..."

    # Verificar variables de entorno
    if [ -z "$DATABASE_URL" ]; then
        error "DATABASE_URL no está configurada"
    fi

    if [ "$NODE_ENV" != "production" ]; then
        warning "NODE_ENV no está configurado como 'production'"
    fi

    # Crear directorio de backups si no existe
    mkdir -p backups

    # Verificar que estamos en el directorio correcto
    if [ ! -f "package.json" ] || [ ! -f "prisma/schema.prisma" ]; then
        error "Este script debe ejecutarse desde la raíz del proyecto"
    fi

    # Preguntar confirmación
    echo "================================================="
    echo "MIGRACIÓN DE PRODUCCIÓN - CULTIVAR DASHBOARD"
    echo "================================================="
    echo "Base de datos: $DATABASE_URL"
    echo "Entorno: $NODE_ENV"
    echo "Fecha: $(date)"
    echo "================================================="

    if [ "$SKIP_CONFIRMATION" != "true" ]; then
        read -p "¿Está seguro que desea continuar? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            error "Operación cancelada por el usuario"
        fi
    fi

    # Ejecutar proceso completo
    create_backup
    check_pre_migration_state
    safe_migration
    verify_post_migration

    success "¡Migración de producción completada exitosamente!"
    log "La base de datos está actualizada y lista para uso"
}

# Mostrar ayuda
show_help() {
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Opciones:"
    echo "  -f, --force              Ejecutar migración forzada (acepta pérdida de datos)"
    echo "  -s, --skip-confirmation  Saltar confirmación interactiva"
    echo "  -h, --help              Mostrar esta ayuda"
    echo ""
    echo "Variables de entorno:"
    echo "  DATABASE_URL            URL de conexión a la base de datos (requerido)"
    echo "  NODE_ENV               Entorno de ejecución"
    echo ""
    echo "Ejemplo:"
    echo "  $0"
    echo "  $0 --skip-confirmation"
    echo "  $0 --force --skip-confirmation"
}

# Procesar argumentos
while [[ $# -gt 0 ]]; do
    case $1 in
        -f|--force)
            export FORCE_MIGRATION=true
            shift
            ;;
        -s|--skip-confirmation)
            export SKIP_CONFIRMATION=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            error "Opción desconocida: $1"
            ;;
    esac
done

# Ejecutar solo si se llama directamente
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main
fi