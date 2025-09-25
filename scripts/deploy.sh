#!/bin/bash
# =================================
# DEPLOYMENT ORCHESTRATION SCRIPT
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

# Configuración por defecto
SKIP_CHECKS=${SKIP_CHECKS:-false}
SKIP_BUILD=${SKIP_BUILD:-false}
SKIP_MIGRATION=${SKIP_MIGRATION:-false}
SKIP_VERIFICATION=${SKIP_VERIFICATION:-false}
ENVIRONMENT=${ENVIRONMENT:-production}
DEPLOYMENT_METHOD=${DEPLOYMENT_METHOD:-vercel}

# Función para mostrar progreso
show_progress() {
    local step=$1
    local total=$2
    local message=$3

    echo ""
    echo "================================================="
    echo "PASO $step/$total: $message"
    echo "================================================="
}

# Verificar que estamos en el directorio correcto
check_project_root() {
    if [ ! -f "package.json" ] || [ ! -f "vercel.json" ]; then
        error "Este script debe ejecutarse desde la raíz del proyecto Cultivar Dashboard"
    fi

    log "Proyecto detectado: $(jq -r '.name' package.json)"
}

# Pre-deployment checks
run_pre_checks() {
    show_progress 1 6 "VERIFICACIONES PRE-DEPLOYMENT"

    if [ "$SKIP_CHECKS" = "true" ]; then
        warning "Saltando verificaciones pre-deployment (--skip-checks)"
        return
    fi

    if [ -f "scripts/pre-deployment-checks.sh" ]; then
        log "Ejecutando verificaciones pre-deployment..."
        ./scripts/pre-deployment-checks.sh

        local check_result=$?
        if [ $check_result -eq 0 ]; then
            success "Todas las verificaciones pre-deployment pasaron"
        elif [ $check_result -eq 2 ]; then
            warning "Verificaciones pre-deployment completadas con advertencias"
            if [ "$FORCE_DEPLOY" != "true" ]; then
                read -p "¿Desea continuar con el deployment? (y/N): " -n 1 -r
                echo
                if [[ ! $REPLY =~ ^[Yy]$ ]]; then
                    error "Deployment cancelado por el usuario"
                fi
            fi
        else
            error "Verificaciones pre-deployment fallaron. Use --force para continuar."
        fi
    else
        warning "Script de pre-deployment checks no encontrado"
    fi
}

# Build y test
run_build_and_test() {
    show_progress 2 6 "BUILD Y TESTING"

    if [ "$SKIP_BUILD" = "true" ]; then
        warning "Saltando build y testing (--skip-build)"
        return
    fi

    log "Instalando dependencias..."
    npm ci --production=false

    log "Ejecutando type checking..."
    npm run type-check

    log "Ejecutando linting..."
    npm run lint

    log "Generando cliente Prisma..."
    npm run db:generate

    if [ "$SKIP_BUILD" != "true" ]; then
        log "Ejecutando build de producción..."
        npm run build
        success "Build completado exitosamente"
    fi
}

# Database migration
run_database_migration() {
    show_progress 3 6 "MIGRACIÓN DE BASE DE DATOS"

    if [ "$SKIP_MIGRATION" = "true" ]; then
        warning "Saltando migración de base de datos (--skip-migration)"
        return
    fi

    if [ -z "$DATABASE_URL" ]; then
        warning "DATABASE_URL no configurada, saltando migración"
        return
    fi

    if [ -f "scripts/migrate-production.sh" ]; then
        log "Ejecutando migración de base de datos..."

        local migration_args=""
        if [ "$FORCE_MIGRATION" = "true" ]; then
            migration_args="--force"
        fi

        if [ "$SKIP_CONFIRMATION" = "true" ]; then
            migration_args="$migration_args --skip-confirmation"
        fi

        ./scripts/migrate-production.sh $migration_args
        success "Migración de base de datos completada"
    else
        warning "Script de migración no encontrado"
    fi
}

# Deploy to platform
deploy_to_platform() {
    show_progress 4 6 "DEPLOYMENT A $DEPLOYMENT_METHOD"

    case $DEPLOYMENT_METHOD in
        vercel)
            deploy_to_vercel
            ;;
        docker)
            deploy_to_docker
            ;;
        *)
            error "Método de deployment no soportado: $DEPLOYMENT_METHOD"
            ;;
    esac
}

# Deploy específico para Vercel
deploy_to_vercel() {
    log "Iniciando deployment en Vercel..."

    # Verificar que Vercel CLI está instalado
    if ! command -v vercel &> /dev/null; then
        error "Vercel CLI no está instalado. Instalar con: npm i -g vercel"
    fi

    # Verificar que estamos autenticados
    if ! vercel whoami > /dev/null 2>&1; then
        error "No estás autenticado en Vercel. Ejecutar: vercel login"
    fi

    # Configurar argumentos para Vercel
    local vercel_args="--yes"

    if [ "$ENVIRONMENT" = "production" ]; then
        vercel_args="$vercel_args --prod"
    fi

    if [ "$SKIP_CONFIRMATION" = "true" ]; then
        vercel_args="$vercel_args --confirm"
    fi

    # Ejecutar deployment
    log "Ejecutando: vercel deploy $vercel_args"

    if vercel deploy $vercel_args; then
        success "Deployment en Vercel completado"

        # Obtener URL del deployment
        DEPLOYMENT_URL=$(vercel ls --meta | grep -E "https://.*\.vercel\.app" | head -1 | awk '{print $2}')
        if [ -n "$DEPLOYMENT_URL" ]; then
            log "URL del deployment: $DEPLOYMENT_URL"
            export APP_URL="$DEPLOYMENT_URL"
        fi
    else
        error "Error durante el deployment en Vercel"
    fi
}

# Deploy específico para Docker (básico)
deploy_to_docker() {
    log "Preparando deployment con Docker..."

    if [ ! -f "Dockerfile" ]; then
        error "Dockerfile no encontrado"
    fi

    log "Construyendo imagen Docker..."
    docker build -t cultivar-dashboard:latest .

    log "Imagen Docker construida exitosamente"
    warning "Deployment manual requerido para Docker. Imagen lista: cultivar-dashboard:latest"
}

# Wait for deployment
wait_for_deployment() {
    show_progress 5 6 "ESPERANDO DEPLOYMENT"

    if [ -z "$APP_URL" ] && [ -z "$DEPLOYMENT_URL" ]; then
        warning "URL de deployment no disponible, saltando verificación de espera"
        return
    fi

    local target_url="${APP_URL:-$DEPLOYMENT_URL}"
    log "Esperando que el deployment esté disponible en: $target_url"

    local max_attempts=12
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        log "Intento $attempt/$max_attempts - Verificando disponibilidad..."

        if curl -s --max-time 10 "$target_url" > /dev/null 2>&1; then
            success "Deployment disponible"
            return
        fi

        sleep 15
        attempt=$((attempt + 1))
    done

    warning "El deployment no respondió en el tiempo esperado"
}

# Post-deployment verification
run_post_verification() {
    show_progress 6 6 "VERIFICACIÓN POST-DEPLOYMENT"

    if [ "$SKIP_VERIFICATION" = "true" ]; then
        warning "Saltando verificación post-deployment (--skip-verification)"
        return
    fi

    local target_url="${APP_URL:-$DEPLOYMENT_URL:-$NEXTAUTH_URL}"

    if [ -z "$target_url" ]; then
        warning "URL de verificación no disponible, saltando verificación post-deployment"
        return
    fi

    if [ -f "scripts/post-deployment-verify.sh" ]; then
        log "Ejecutando verificación post-deployment..."
        ./scripts/post-deployment-verify.sh "$target_url"

        if [ $? -eq 0 ]; then
            success "Verificación post-deployment exitosa"
        else
            error "Verificación post-deployment falló"
        fi
    else
        warning "Script de verificación post-deployment no encontrado"
    fi
}

# Rollback function
rollback_deployment() {
    warning "Iniciando rollback..."

    case $DEPLOYMENT_METHOD in
        vercel)
            log "Para rollback en Vercel, usar: vercel rollback [deployment-url]"
            ;;
        *)
            warning "Rollback automático no implementado para $DEPLOYMENT_METHOD"
            ;;
    esac
}

# Función principal
main() {
    echo "================================================="
    echo "CULTIVAR DASHBOARD - DEPLOYMENT AUTOMATION"
    echo "================================================="
    echo "Entorno: $ENVIRONMENT"
    echo "Método: $DEPLOYMENT_METHOD"
    echo "Fecha: $(date)"
    echo "================================================="

    # Verificar proyecto
    check_project_root

    # Trap para cleanup en caso de error
    trap 'error "Deployment falló. Revisar logs para más detalles."' ERR

    # Ejecutar proceso completo
    run_pre_checks
    run_build_and_test
    run_database_migration
    deploy_to_platform
    wait_for_deployment
    run_post_verification

    # Éxito
    echo ""
    echo "================================================="
    echo "🚀 DEPLOYMENT COMPLETADO EXITOSAMENTE"
    echo "================================================="
    success "Cultivar Dashboard desplegado correctamente"

    if [ -n "${APP_URL:-$DEPLOYMENT_URL}" ]; then
        success "URL: ${APP_URL:-$DEPLOYMENT_URL}"
    fi

    echo "Timestamp: $(date)"
    echo "Entorno: $ENVIRONMENT"
    echo "Método: $DEPLOYMENT_METHOD"
    echo "================================================="
}

# Función de ayuda
show_help() {
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Script orquestador de deployment para Cultivar Dashboard"
    echo ""
    echo "Opciones:"
    echo "  --skip-checks           Saltar verificaciones pre-deployment"
    echo "  --skip-build            Saltar build y testing"
    echo "  --skip-migration        Saltar migración de base de datos"
    echo "  --skip-verification     Saltar verificación post-deployment"
    echo "  --force                 Forzar deployment aunque fallen algunos checks"
    echo "  --force-migration       Forzar migración aceptando pérdida de datos"
    echo "  --skip-confirmation     No pedir confirmaciones interactivas"
    echo "  --method METHOD         Método de deployment (vercel, docker)"
    echo "  --environment ENV       Entorno objetivo (production, staging)"
    echo "  -h, --help             Mostrar esta ayuda"
    echo ""
    echo "Variables de entorno:"
    echo "  DATABASE_URL           URL de base de datos para migración"
    echo "  NEXTAUTH_URL          URL base para verificaciones"
    echo "  VERCEL_TOKEN          Token de Vercel para CI/CD"
    echo ""
    echo "Ejemplos:"
    echo "  $0                                    # Deployment completo"
    echo "  $0 --skip-checks --skip-migration    # Solo build y deploy"
    echo "  $0 --force --skip-confirmation       # Deployment automatizado"
    echo "  $0 --method docker                   # Deployment con Docker"
}

# Procesar argumentos
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-checks)
            export SKIP_CHECKS=true
            shift
            ;;
        --skip-build)
            export SKIP_BUILD=true
            shift
            ;;
        --skip-migration)
            export SKIP_MIGRATION=true
            shift
            ;;
        --skip-verification)
            export SKIP_VERIFICATION=true
            shift
            ;;
        --force)
            export FORCE_DEPLOY=true
            shift
            ;;
        --force-migration)
            export FORCE_MIGRATION=true
            shift
            ;;
        --skip-confirmation)
            export SKIP_CONFIRMATION=true
            shift
            ;;
        --method)
            DEPLOYMENT_METHOD="$2"
            shift 2
            ;;
        --environment)
            ENVIRONMENT="$2"
            shift 2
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