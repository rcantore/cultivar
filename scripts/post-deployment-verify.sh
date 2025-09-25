#!/bin/bash
# =================================
# POST-DEPLOYMENT VERIFICATION SCRIPT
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

# Configuración
APP_URL=${1:-$NEXTAUTH_URL}
TIMEOUT=${TIMEOUT:-30}
RETRY_COUNT=${RETRY_COUNT:-5}
RETRY_DELAY=${RETRY_DELAY:-10}

# Variables para tracking
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

test_result() {
    local result=$1
    local message=$2

    TOTAL_TESTS=$((TOTAL_TESTS + 1))

    if [ $result -eq 0 ]; then
        success "$message"
        PASSED_TESTS=$((PASSED_TESTS + 1))
    else
        error "$message"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Función para hacer requests HTTP con retry
http_request() {
    local url=$1
    local expected_status=${2:-200}
    local method=${3:-GET}
    local max_retries=${4:-3}

    for i in $(seq 1 $max_retries); do
        local response=$(curl -s -w "%{http_code}" -X "$method" --max-time $TIMEOUT "$url" -o /tmp/response.html)

        if [ "$response" = "$expected_status" ]; then
            return 0
        fi

        if [ $i -lt $max_retries ]; then
            log "Intento $i/$max_retries falló para $url (código: $response). Reintentando en $RETRY_DELAY segundos..."
            sleep $RETRY_DELAY
        fi
    done

    return 1
}

# 1. Verificar que la aplicación está accesible
test_application_accessibility() {
    log "Verificando accesibilidad de la aplicación..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL de la aplicación no configurada"
        return
    fi

    # Test página principal
    http_request "$APP_URL" 200 GET $RETRY_COUNT
    test_result $? "Página principal accesible ($APP_URL)"

    # Test página de login/auth
    http_request "$APP_URL/auth/signin" 200 GET 3
    test_result $? "Página de autenticación accesible"

    # Test API health check
    http_request "$APP_URL/api/health" 200 GET 3
    test_result $? "API health endpoint funcional"
}

# 2. Verificar endpoints críticos de API
test_critical_api_endpoints() {
    log "Verificando endpoints críticos de API..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando tests de API"
        return
    fi

    # Test NextAuth endpoints
    local endpoints=(
        "/api/auth/providers"
        "/api/auth/session"
        "/api/auth/csrf"
    )

    for endpoint in "${endpoints[@]}"; do
        http_request "$APP_URL$endpoint" 200 GET 2
        test_result $? "Endpoint $endpoint funcional"
    done
}

# 3. Verificar headers de seguridad
test_security_headers() {
    log "Verificando headers de seguridad..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando tests de headers"
        return
    fi

    local headers_response=$(curl -s -I --max-time $TIMEOUT "$APP_URL")

    # Headers críticos que deben estar presentes
    local required_headers=(
        "x-frame-options"
        "x-content-type-options"
        "strict-transport-security"
        "content-security-policy"
        "referrer-policy"
    )

    for header in "${required_headers[@]}"; do
        if echo "$headers_response" | grep -qi "$header"; then
            test_result 0 "Header de seguridad '$header' presente"
        else
            test_result 1 "Header de seguridad '$header' faltante"
        fi
    done

    # Verificar que no hay headers que revelan información sensible
    if echo "$headers_response" | grep -qi "x-powered-by"; then
        test_result 1 "Header 'X-Powered-By' presente (debería estar oculto)"
    else
        test_result 0 "Header 'X-Powered-By' oculto correctamente"
    fi
}

# 4. Verificar que los recursos estáticos se cargan correctamente
test_static_resources() {
    log "Verificando recursos estáticos..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando tests de recursos estáticos"
        return
    fi

    # Verificar favicon
    http_request "$APP_URL/favicon.ico" 200 GET 2
    test_result $? "Favicon accesible"

    # Verificar que _next/static responde (aunque sea con 404 por ahora)
    local static_response=$(curl -s -w "%{http_code}" --max-time $TIMEOUT "$APP_URL/_next/static/" -o /dev/null)
    if [ "$static_response" = "404" ] || [ "$static_response" = "200" ] || [ "$static_response" = "403" ]; then
        test_result 0 "Directorio de assets estáticos configurado"
    else
        test_result 1 "Error en configuración de assets estáticos (código: $static_response)"
    fi
}

# 5. Verificar redirects configurados
test_redirects() {
    log "Verificando redirects configurados..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando tests de redirects"
        return
    fi

    # Test redirect /dashboard -> /
    local redirect_response=$(curl -s -w "%{http_code}" -L --max-time $TIMEOUT "$APP_URL/dashboard" -o /dev/null)
    if [ "$redirect_response" = "200" ]; then
        test_result 0 "Redirect /dashboard -> / funcional"
    else
        test_result 1 "Redirect /dashboard -> / no funcional (código: $redirect_response)"
    fi
}

# 6. Verificar conectividad con servicios externos
test_external_services() {
    log "Verificando conectividad con servicios externos..."

    # Test Google APIs (sin auth, solo conectividad)
    if curl -s --max-time $TIMEOUT "https://www.googleapis.com/" > /dev/null 2>&1; then
        test_result 0 "Conectividad con Google APIs"
    else
        test_result 1 "Sin conectividad con Google APIs"
    fi

    # Test conectividad con Google Classroom API
    if curl -s --max-time $TIMEOUT "https://classroom.googleapis.com/" > /dev/null 2>&1; then
        test_result 0 "Conectividad con Google Classroom API"
    else
        test_result 1 "Sin conectividad con Google Classroom API"
    fi
}

# 7. Verificar cron jobs (si están configurados)
test_cron_jobs() {
    log "Verificando configuración de cron jobs..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando tests de cron jobs"
        return
    fi

    # Los cron jobs de Vercel no se pueden testear directamente,
    # pero podemos verificar que los endpoints existen
    local cron_endpoints=(
        "/api/cron/sync-classrooms"
        "/api/cron/process-notifications"
        "/api/cron/cleanup-logs"
        "/api/cron/health-check"
    )

    for endpoint in "${cron_endpoints[@]}"; do
        # Esperamos un 401 (unauthorized) ya que los cron jobs requieren auth de Vercel
        local response=$(curl -s -w "%{http_code}" --max-time $TIMEOUT "$APP_URL$endpoint" -o /dev/null)
        if [ "$response" = "401" ] || [ "$response" = "405" ] || [ "$response" = "200" ]; then
            test_result 0 "Endpoint cron $endpoint configurado"
        else
            test_result 1 "Endpoint cron $endpoint no accesible (código: $response)"
        fi
    done
}

# 8. Verificar rendimiento básico
test_performance() {
    log "Verificando rendimiento básico..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando tests de rendimiento"
        return
    fi

    # Medir tiempo de respuesta de la página principal
    local start_time=$(date +%s%3N)
    if curl -s --max-time $TIMEOUT "$APP_URL" > /dev/null; then
        local end_time=$(date +%s%3N)
        local response_time=$((end_time - start_time))

        if [ $response_time -lt 3000 ]; then  # menos de 3 segundos
            test_result 0 "Tiempo de respuesta aceptable (${response_time}ms)"
        else
            test_result 1 "Tiempo de respuesta lento (${response_time}ms)"
        fi
    else
        test_result 1 "No se pudo medir tiempo de respuesta"
    fi
}

# 9. Test de smoke para funcionalidad básica
test_smoke_functionality() {
    log "Ejecutando smoke tests de funcionalidad..."

    if [ -z "$APP_URL" ]; then
        test_result 1 "URL no configurada - saltando smoke tests"
        return
    fi

    # Verificar que la página contiene elementos esperados
    local page_content=$(curl -s --max-time $TIMEOUT "$APP_URL")

    # Verificar que contiene elementos básicos de React/Next.js
    if echo "$page_content" | grep -q "__NEXT_DATA__\|_app\|next/script"; then
        test_result 0 "Aplicación Next.js funcionando correctamente"
    else
        test_result 1 "La aplicación no parece estar funcionando como esperado"
    fi

    # Verificar que no hay errores obvios en el HTML
    if echo "$page_content" | grep -qi "error\|exception\|failed"; then
        test_result 1 "Posibles errores detectados en la página"
    else
        test_result 0 "No se detectaron errores obvios en la página"
    fi
}

# Función principal
main() {
    echo "================================================="
    echo "POST-DEPLOYMENT VERIFICATION - CULTIVAR DASHBOARD"
    echo "================================================="

    if [ -z "$APP_URL" ]; then
        error "URL de la aplicación no proporcionada."
        echo "Uso: $0 <URL_DE_LA_APP>"
        echo "   o: export NEXTAUTH_URL=<URL> && $0"
        exit 1
    fi

    log "Verificando deployment en: $APP_URL"
    log "Timeout por request: ${TIMEOUT}s"
    log "Reintentos automáticos: $RETRY_COUNT"

    # Esperar un poco para que el deployment se estabilice
    log "Esperando 10 segundos para que el deployment se estabilice..."
    sleep 10

    # Ejecutar todas las verificaciones
    test_application_accessibility
    test_critical_api_endpoints
    test_security_headers
    test_static_resources
    test_redirects
    test_external_services
    test_cron_jobs
    test_performance
    test_smoke_functionality

    # Mostrar resumen
    echo ""
    echo "================================================="
    echo "RESUMEN DE VERIFICACIÓN POST-DEPLOYMENT"
    echo "================================================="
    echo "URL verificada: $APP_URL"
    echo "Total de tests: $TOTAL_TESTS"
    echo -e "${GREEN}Tests exitosos: $PASSED_TESTS${NC}"

    if [ $FAILED_TESTS -gt 0 ]; then
        echo -e "${RED}Tests fallidos: $FAILED_TESTS${NC}"
    fi
    echo "================================================="

    # Determinar resultado final
    if [ $FAILED_TESTS -eq 0 ]; then
        success "¡Todos los tests post-deployment pasaron! 🚀"
        success "La aplicación está funcionando correctamente en producción."
        exit 0
    else
        error "Algunos tests post-deployment fallaron. 🚨"
        error "Revisar los errores antes de considerar el deployment exitoso."
        exit 1
    fi
}

# Mostrar ayuda
show_help() {
    echo "Uso: $0 <URL_DE_LA_APP> [opciones]"
    echo ""
    echo "Script de verificación post-deployment para Cultivar Dashboard"
    echo ""
    echo "Argumentos:"
    echo "  URL_DE_LA_APP    URL completa de la aplicación desplegada"
    echo ""
    echo "Variables de entorno opcionales:"
    echo "  TIMEOUT         Timeout por request en segundos (default: 30)"
    echo "  RETRY_COUNT     Número de reintentos (default: 5)"
    echo "  RETRY_DELAY     Delay entre reintentos en segundos (default: 10)"
    echo ""
    echo "Ejemplos:"
    echo "  $0 https://tu-app.vercel.app"
    echo "  TIMEOUT=60 $0 https://tu-app.vercel.app"
    echo "  export NEXTAUTH_URL=https://tu-app.vercel.app && $0"
    echo ""
    echo "El script verifica:"
    echo "  - Accesibilidad de la aplicación"
    echo "  - Endpoints críticos de API"
    echo "  - Headers de seguridad"
    echo "  - Recursos estáticos"
    echo "  - Redirects configurados"
    echo "  - Conectividad con servicios externos"
    echo "  - Configuración de cron jobs"
    echo "  - Rendimiento básico"
    echo "  - Funcionalidad general"
}

# Procesar argumentos
case "${1:-}" in
    -h|--help|"")
        show_help
        if [ -z "$1" ] && [ -z "$APP_URL" ]; then
            exit 1
        elif [ "$1" = "-h" ] || [ "$1" = "--help" ]; then
            exit 0
        fi
        ;;
    *)
        APP_URL="$1"
        main
        ;;
esac