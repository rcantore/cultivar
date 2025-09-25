#!/bin/bash
# =================================
# PRE-DEPLOYMENT CHECKS SCRIPT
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
    return 1
}

success() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] SUCCESS: $1${NC}"
}

warning() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

# Variables para tracking de checks
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0
WARNING_CHECKS=0

check_result() {
    local result=$1
    local message=$2
    local type=${3:-"error"} # error, warning

    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))

    if [ $result -eq 0 ]; then
        success "$message"
        PASSED_CHECKS=$((PASSED_CHECKS + 1))
    else
        if [ "$type" = "warning" ]; then
            warning "$message"
            WARNING_CHECKS=$((WARNING_CHECKS + 1))
        else
            error "$message"
            FAILED_CHECKS=$((FAILED_CHECKS + 1))
        fi
    fi
}

# 1. Verificar estructura del proyecto
check_project_structure() {
    log "Verificando estructura del proyecto..."

    # Archivos esenciales
    [ -f "package.json" ]
    check_result $? "package.json existe"

    [ -f "next.config.js" ]
    check_result $? "next.config.js existe"

    [ -f "prisma/schema.prisma" ]
    check_result $? "prisma/schema.prisma existe"

    [ -f "vercel.json" ]
    check_result $? "vercel.json existe"

    [ -d "app" ]
    check_result $? "directorio app/ existe"

    [ -d "lib" ]
    check_result $? "directorio lib/ existe"

    # Archivos de configuración
    [ -f ".env.production.template" ]
    check_result $? "template de variables de producción existe"

    [ -f "middleware.ts" ]
    check_result $? "middleware.ts existe" "warning"
}

# 2. Verificar variables de entorno críticas
check_environment_variables() {
    log "Verificando variables de entorno críticas..."

    # Variables críticas para producción
    local required_vars=(
        "DATABASE_URL"
        "NEXTAUTH_SECRET"
        "NEXTAUTH_URL"
        "GOOGLE_CLIENT_ID"
        "GOOGLE_CLIENT_SECRET"
    )

    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            check_result 1 "Variable $var está configurada"
        else
            check_result 0 "Variable $var está configurada"
        fi
    done

    # Variables recomendadas
    local recommended_vars=(
        "UPSTASH_REDIS_REST_URL"
        "UPSTASH_REDIS_REST_TOKEN"
        "SENDGRID_API_KEY"
        "LOG_LEVEL"
    )

    for var in "${recommended_vars[@]}"; do
        if [ -z "${!var}" ]; then
            check_result 1 "Variable recomendada $var está configurada" "warning"
        else
            check_result 0 "Variable recomendada $var está configurada"
        fi
    done

    # Verificar NODE_ENV
    if [ "$NODE_ENV" = "production" ]; then
        check_result 0 "NODE_ENV configurado correctamente para producción"
    else
        check_result 1 "NODE_ENV debe ser 'production'" "warning"
    fi
}

# 3. Verificar dependencias y build
check_dependencies_and_build() {
    log "Verificando dependencias..."

    # Verificar que node_modules existe
    [ -d "node_modules" ]
    check_result $? "node_modules/ existe"

    # Verificar vulnerabilidades críticas
    if command -v npm &> /dev/null; then
        npm audit --audit-level critical --quiet > /dev/null 2>&1
        check_result $? "Sin vulnerabilidades críticas en dependencias" "warning"
    fi

    # Test de build
    log "Ejecutando test build..."
    if npm run build > /tmp/build.log 2>&1; then
        check_result 0 "Build de Next.js exitoso"
    else
        check_result 1 "Build de Next.js falló. Ver /tmp/build.log"
        cat /tmp/build.log
    fi
}

# 4. Verificar conexión a base de datos
check_database_connection() {
    log "Verificando conexión a base de datos..."

    if [ -z "$DATABASE_URL" ]; then
        check_result 1 "DATABASE_URL no configurada - saltando tests de BD"
        return
    fi

    # Test de conexión con Prisma
    if npx prisma db push --preview-feature --dry-run > /dev/null 2>&1; then
        check_result 0 "Conexión a base de datos exitosa"
    else
        check_result 1 "Error de conexión a base de datos"
    fi

    # Verificar schema
    if npx prisma validate > /dev/null 2>&1; then
        check_result 0 "Schema de Prisma válido"
    else
        check_result 1 "Schema de Prisma inválido"
    fi
}

# 5. Verificar conexión a Redis (opcional)
check_redis_connection() {
    log "Verificando conexión a Redis..."

    if [ -z "$UPSTASH_REDIS_REST_URL" ] || [ -z "$UPSTASH_REDIS_REST_TOKEN" ]; then
        check_result 1 "Redis no configurado - funcionalidad limitada" "warning"
        return
    fi

    # Test básico de conexión a Redis
    local test_key="health_check_$(date +%s)"
    local test_value="OK"

    # Usar curl para test de Upstash Redis REST API
    if curl -s -X SET "$UPSTASH_REDIS_REST_URL/set/$test_key/$test_value" \
        -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" > /dev/null; then
        check_result 0 "Conexión a Redis exitosa"

        # Cleanup
        curl -s -X DEL "$UPSTASH_REDIS_REST_URL/del/$test_key" \
            -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" > /dev/null
    else
        check_result 1 "Error de conexión a Redis" "warning"
    fi
}

# 6. Verificar configuraciones de seguridad
check_security_config() {
    log "Verificando configuraciones de seguridad..."

    # NEXTAUTH_SECRET debe tener longitud mínima
    if [ -n "$NEXTAUTH_SECRET" ] && [ ${#NEXTAUTH_SECRET} -ge 32 ]; then
        check_result 0 "NEXTAUTH_SECRET tiene longitud adecuada (≥32 chars)"
    else
        check_result 1 "NEXTAUTH_SECRET muy corto o inexistente"
    fi

    # Verificar que NEXTAUTH_URL usa HTTPS
    if [[ "$NEXTAUTH_URL" =~ ^https:// ]]; then
        check_result 0 "NEXTAUTH_URL usa HTTPS"
    else
        check_result 1 "NEXTAUTH_URL debe usar HTTPS en producción"
    fi

    # Verificar headers de seguridad en vercel.json
    if grep -q "Content-Security-Policy" vercel.json; then
        check_result 0 "Headers de seguridad configurados"
    else
        check_result 1 "Headers de seguridad faltantes en vercel.json"
    fi
}

# 7. Verificar configuración de Google OAuth
check_google_oauth() {
    log "Verificando configuración de Google OAuth..."

    if [ -n "$GOOGLE_CLIENT_ID" ] && [ -n "$GOOGLE_CLIENT_SECRET" ]; then
        # Verificar formato básico del client ID
        if [[ "$GOOGLE_CLIENT_ID" =~ \.apps\.googleusercontent\.com$ ]]; then
            check_result 0 "GOOGLE_CLIENT_ID tiene formato correcto"
        else
            check_result 1 "GOOGLE_CLIENT_ID no tiene formato estándar"
        fi

        check_result 0 "Credenciales de Google OAuth configuradas"
    else
        check_result 1 "Credenciales de Google OAuth faltantes"
    fi

    # Verificar que GOOGLE_CLOUD_PROJECT_ID está configurado
    if [ -n "$GOOGLE_CLOUD_PROJECT_ID" ]; then
        check_result 0 "GOOGLE_CLOUD_PROJECT_ID configurado"
    else
        check_result 1 "GOOGLE_CLOUD_PROJECT_ID faltante" "warning"
    fi
}

# 8. Verificar configuración de Vercel
check_vercel_config() {
    log "Verificando configuración de Vercel..."

    # Verificar sintaxis JSON de vercel.json
    if jq empty vercel.json > /dev/null 2>&1; then
        check_result 0 "vercel.json es JSON válido"
    else
        check_result 1 "vercel.json tiene sintaxis JSON inválida"
    fi

    # Verificar configuraciones específicas
    if jq -e '.crons' vercel.json > /dev/null 2>&1; then
        check_result 0 "Cron jobs configurados"
    else
        check_result 1 "Cron jobs no configurados" "warning"
    fi

    if jq -e '.headers' vercel.json > /dev/null 2>&1; then
        check_result 0 "Headers HTTP configurados"
    else
        check_result 1 "Headers HTTP no configurados"
    fi
}

# 9. Verificar linting y types
check_code_quality() {
    log "Verificando calidad de código..."

    # Type checking
    if npm run type-check > /dev/null 2>&1; then
        check_result 0 "Type checking exitoso"
    else
        check_result 1 "Errores de TypeScript encontrados"
    fi

    # Linting
    if npm run lint > /dev/null 2>&1; then
        check_result 0 "Linting exitoso"
    else
        check_result 1 "Errores de linting encontrados" "warning"
    fi
}

# Función principal
main() {
    echo "================================================="
    echo "PRE-DEPLOYMENT CHECKS - CULTIVAR DASHBOARD"
    echo "================================================="
    log "Iniciando verificaciones pre-deployment..."

    # Verificar que estamos en el directorio correcto
    if [ ! -f "package.json" ]; then
        error "Este script debe ejecutarse desde la raíz del proyecto"
        exit 1
    fi

    # Ejecutar todas las verificaciones
    check_project_structure
    check_environment_variables
    check_dependencies_and_build
    check_database_connection
    check_redis_connection
    check_security_config
    check_google_oauth
    check_vercel_config
    check_code_quality

    # Mostrar resumen
    echo ""
    echo "================================================="
    echo "RESUMEN DE VERIFICACIONES"
    echo "================================================="
    echo "Total de verificaciones: $TOTAL_CHECKS"
    echo -e "${GREEN}Exitosas: $PASSED_CHECKS${NC}"

    if [ $WARNING_CHECKS -gt 0 ]; then
        echo -e "${YELLOW}Advertencias: $WARNING_CHECKS${NC}"
    fi

    if [ $FAILED_CHECKS -gt 0 ]; then
        echo -e "${RED}Fallidas: $FAILED_CHECKS${NC}"
    fi
    echo "================================================="

    # Determinar resultado final
    if [ $FAILED_CHECKS -eq 0 ]; then
        if [ $WARNING_CHECKS -eq 0 ]; then
            success "¡Todas las verificaciones pasaron! Listo para deployment."
            exit 0
        else
            warning "Verificaciones completadas con advertencias. Revisar antes de deployment."
            exit 2
        fi
    else
        error "Algunas verificaciones críticas fallaron. Corregir antes de deployment."
        exit 1
    fi
}

# Mostrar ayuda
show_help() {
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Script de verificaciones pre-deployment para Cultivar Dashboard"
    echo ""
    echo "Opciones:"
    echo "  -h, --help    Mostrar esta ayuda"
    echo ""
    echo "El script verifica:"
    echo "  - Estructura del proyecto"
    echo "  - Variables de entorno"
    echo "  - Build y dependencias"
    echo "  - Conexiones a servicios externos"
    echo "  - Configuraciones de seguridad"
    echo "  - Calidad de código"
    echo ""
    echo "Códigos de salida:"
    echo "  0: Todas las verificaciones exitosas"
    echo "  1: Verificaciones críticas fallaron"
    echo "  2: Verificaciones exitosas con advertencias"
}

# Procesar argumentos
case "${1:-}" in
    -h|--help)
        show_help
        exit 0
        ;;
    "")
        main
        ;;
    *)
        echo "Opción desconocida: $1"
        show_help
        exit 1
        ;;
esac