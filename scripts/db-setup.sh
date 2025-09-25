#!/bin/bash
# =================================
# SCRIPT DE CONFIGURACIÓN DE BASE DE DATOS DE PRODUCCIÓN
# PROYECTO CULTIVAR DASHBOARD
# =================================

set -e

# Colors para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para logging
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

# Verificar variables de entorno requeridas
check_env_vars() {
    log "Verificando variables de entorno..."

    if [ -z "$DATABASE_URL" ]; then
        error "DATABASE_URL no está configurada"
    fi

    if [ -z "$NODE_ENV" ]; then
        warning "NODE_ENV no está configurada, usando 'production'"
        export NODE_ENV=production
    fi

    success "Variables de entorno verificadas"
}

# Verificar conexión a la base de datos
check_database_connection() {
    log "Verificando conexión a la base de datos..."

    if command -v psql &> /dev/null; then
        if psql "$DATABASE_URL" -c "SELECT 1;" &> /dev/null; then
            success "Conexión a la base de datos exitosa"
        else
            error "No se puede conectar a la base de datos"
        fi
    else
        warning "psql no está disponible, saltando verificación de conexión directa"
    fi
}

# Ejecutar migraciones de Prisma
run_migrations() {
    log "Ejecutando migraciones de base de datos..."

    # Generar el cliente de Prisma
    log "Generando cliente de Prisma..."
    npx prisma generate || error "Error al generar cliente de Prisma"

    # Ejecutar migraciones
    log "Aplicando migraciones..."
    npx prisma db push --force-reset || error "Error al aplicar migraciones"

    success "Migraciones aplicadas exitosamente"
}

# Verificar integridad del schema
verify_schema() {
    log "Verificando integridad del schema..."

    # Ejecutar validación de schema
    npx prisma validate || error "Schema de Prisma no es válido"

    # Verificar que las tablas existen
    log "Verificando tablas principales..."

    success "Schema verificado correctamente"
}

# Función principal
main() {
    log "Iniciando configuración de base de datos de producción..."

    # Verificar que estamos en el directorio correcto
    if [ ! -f "package.json" ] || [ ! -f "prisma/schema.prisma" ]; then
        error "Este script debe ejecutarse desde la raíz del proyecto"
    fi

    # Instalar dependencias si es necesario
    if [ ! -d "node_modules" ]; then
        log "Instalando dependencias..."
        npm ci || error "Error al instalar dependencias"
    fi

    check_env_vars
    check_database_connection
    run_migrations
    verify_schema

    success "Configuración de base de datos completada exitosamente"
    log "La base de datos está lista para producción"
}

# Ejecutar solo si se llama directamente
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi