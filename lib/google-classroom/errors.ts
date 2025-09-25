/**
 * Error Handling para Google Classroom API
 * Clases de error personalizadas y utilidades de manejo de errores
 */

// ============================================================================
// CLASES DE ERROR PERSONALIZADAS
// ============================================================================

/**
 * Error base para todos los errores de Google Classroom
 */
export class ClassroomError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: any;

  constructor(message: string, code: string, statusCode: number = 500, details?: any) {
    super(message);
    this.name = 'ClassroomError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;

    // Mantener el stack trace en Node.js
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ClassroomError);
    }
  }
}

/**
 * Error de autenticación con Google
 */
export class ClassroomAuthError extends ClassroomError {
  constructor(message: string, details?: any) {
    super(message, 'CLASSROOM_AUTH_ERROR', 401, details);
    this.name = 'ClassroomAuthError';
  }
}

/**
 * Error de autorización (permisos insuficientes)
 */
export class ClassroomPermissionError extends ClassroomError {
  constructor(message: string, requiredScopes?: string[], details?: any) {
    super(message, 'CLASSROOM_PERMISSION_ERROR', 403, { requiredScopes, ...details });
    this.name = 'ClassroomPermissionError';
  }
}

/**
 * Error de límite de tasa (rate limiting)
 */
export class ClassroomRateLimitError extends ClassroomError {
  public readonly retryAfter?: number;

  constructor(message: string, retryAfter?: number, details?: any) {
    super(message, 'CLASSROOM_RATE_LIMIT_ERROR', 429, details);
    this.name = 'ClassroomRateLimitError';
    this.retryAfter = retryAfter;
  }
}

/**
 * Error de cuota excedida
 */
export class ClassroomQuotaError extends ClassroomError {
  constructor(message: string, details?: any) {
    super(message, 'CLASSROOM_QUOTA_ERROR', 429, details);
    this.name = 'ClassroomQuotaError';
  }
}

/**
 * Error de recurso no encontrado
 */
export class ClassroomNotFoundError extends ClassroomError {
  public readonly resource: string;
  public readonly resourceId: string;

  constructor(resource: string, resourceId: string, details?: any) {
    const message = `${resource} with ID ${resourceId} not found`;
    super(message, 'CLASSROOM_NOT_FOUND_ERROR', 404, details);
    this.name = 'ClassroomNotFoundError';
    this.resource = resource;
    this.resourceId = resourceId;
  }
}

/**
 * Error de validación de datos
 */
export class ClassroomValidationError extends ClassroomError {
  public readonly field: string;
  public readonly value: any;

  constructor(field: string, value: any, message: string, details?: any) {
    super(message, 'CLASSROOM_VALIDATION_ERROR', 400, details);
    this.name = 'ClassroomValidationError';
    this.field = field;
    this.value = value;
  }
}

/**
 * Error de sincronización
 */
export class ClassroomSyncError extends ClassroomError {
  public readonly syncType: string;
  public readonly failedItems: any[];

  constructor(syncType: string, message: string, failedItems: any[] = [], details?: any) {
    super(message, 'CLASSROOM_SYNC_ERROR', 422, details);
    this.name = 'ClassroomSyncError';
    this.syncType = syncType;
    this.failedItems = failedItems;
  }
}

/**
 * Error de configuración
 */
export class ClassroomConfigError extends ClassroomError {
  public readonly configKey: string;

  constructor(configKey: string, message: string, details?: any) {
    super(message, 'CLASSROOM_CONFIG_ERROR', 500, details);
    this.name = 'ClassroomConfigError';
    this.configKey = configKey;
  }
}

// ============================================================================
// UTILIDADES DE MANEJO DE ERRORES
// ============================================================================

/**
 * Convierte errores de Google API a nuestros errores personalizados
 */
export function handleGoogleApiError(error: any): ClassroomError {
  // Error de la respuesta HTTP
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;

    switch (status) {
      case 401:
        return new ClassroomAuthError(
          data?.error?.message || 'Authentication failed',
          {
            originalError: error.message,
            status,
            data
          }
        );

      case 403:
        const requiredScopes = extractRequiredScopes(data);
        return new ClassroomPermissionError(
          data?.error?.message || 'Permission denied',
          requiredScopes,
          {
            originalError: error.message,
            status,
            data
          }
        );

      case 404:
        return new ClassroomNotFoundError(
          'resource',
          'unknown',
          {
            originalError: error.message,
            status,
            data
          }
        );

      case 429:
        const retryAfter = parseRetryAfter(error.response.headers);

        if (data?.error?.message?.includes('quota')) {
          return new ClassroomQuotaError(
            data.error.message,
            {
              originalError: error.message,
              status,
              data,
              retryAfter
            }
          );
        }

        return new ClassroomRateLimitError(
          data?.error?.message || 'Rate limit exceeded',
          retryAfter,
          {
            originalError: error.message,
            status,
            data
          }
        );

      case 400:
        return new ClassroomValidationError(
          'unknown',
          'unknown',
          data?.error?.message || 'Validation failed',
          {
            originalError: error.message,
            status,
            data
          }
        );

      default:
        return new ClassroomError(
          data?.error?.message || error.message || 'Unknown API error',
          'CLASSROOM_API_ERROR',
          status,
          {
            originalError: error.message,
            status,
            data
          }
        );
    }
  }

  // Error de configuración o red
  if (error.code) {
    switch (error.code) {
      case 'ECONNREFUSED':
      case 'ENOTFOUND':
      case 'ETIMEDOUT':
        return new ClassroomError(
          'Network connection failed',
          'CLASSROOM_NETWORK_ERROR',
          503,
          { originalError: error.message, code: error.code }
        );

      case 'INVALID_CLIENT':
        return new ClassroomConfigError(
          'GOOGLE_CLIENT_ID',
          'Invalid Google Client ID configuration',
          { originalError: error.message }
        );

      case 'INVALID_GRANT':
        return new ClassroomAuthError(
          'Invalid or expired token',
          { originalError: error.message, code: error.code }
        );

      default:
        return new ClassroomError(
          error.message || 'Unknown error',
          error.code,
          500,
          { originalError: error.message }
        );
    }
  }

  // Error genérico
  return new ClassroomError(
    error.message || 'Unknown error occurred',
    'CLASSROOM_UNKNOWN_ERROR',
    500,
    { originalError: error.message }
  );
}

/**
 * Extrae los scopes requeridos del mensaje de error de Google
 */
function extractRequiredScopes(errorData: any): string[] | undefined {
  if (!errorData?.error?.message) return undefined;

  const message = errorData.error.message;
  const scopePattern = /https:\/\/www\.googleapis\.com\/auth\/[\w.-]+/g;
  const matches = message.match(scopePattern);

  return matches || undefined;
}

/**
 * Parsea el header Retry-After
 */
function parseRetryAfter(headers: any): number | undefined {
  const retryAfter = headers?.['retry-after'];
  if (!retryAfter) return undefined;

  // Si es un número (segundos)
  if (/^\d+$/.test(retryAfter)) {
    return parseInt(retryAfter, 10) * 1000; // Convertir a milisegundos
  }

  // Si es una fecha HTTP
  try {
    const date = new Date(retryAfter);
    const now = new Date();
    return Math.max(0, date.getTime() - now.getTime());
  } catch {
    return undefined;
  }
}

/**
 * Verifica si un error es recoverable (se puede reintentar)
 */
export function isRecoverableError(error: ClassroomError): boolean {
  // Errores que se pueden reintentar
  const recoverableCodes = [
    'CLASSROOM_NETWORK_ERROR',
    'CLASSROOM_RATE_LIMIT_ERROR',
    'CLASSROOM_QUOTA_ERROR'
  ];

  // Errores HTTP que se pueden reintentar
  const recoverableStatusCodes = [408, 429, 500, 502, 503, 504];

  return recoverableCodes.includes(error.code) ||
         recoverableStatusCodes.includes(error.statusCode);
}

/**
 * Calcula el delay para reintentos con backoff exponencial
 */
export function calculateRetryDelay(
  attempt: number,
  baseDelay: number = 1000,
  maxDelay: number = 30000,
  jitter: boolean = true
): number {
  // Backoff exponencial
  let delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);

  // Agregar jitter para evitar el "thundering herd"
  if (jitter) {
    delay = delay * (0.5 + Math.random() * 0.5);
  }

  return Math.floor(delay);
}

/**
 * Logger personalizado para errores de Classroom
 */
export function logClassroomError(error: ClassroomError, context?: any): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    error: {
      name: error.name,
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      details: error.details
    },
    context,
    stack: error.stack
  };

  // En producción, enviarías esto a un servicio de logging como Winston, Sentry, etc.
  console.error('Classroom Error:', JSON.stringify(logEntry, null, 2));

  // Ejemplo de integración con Sentry (comentado)
  // if (process.env.NODE_ENV === 'production') {
  //   Sentry.captureException(error, {
  //     tags: {
  //       component: 'google-classroom',
  //       code: error.code
  //     },
  //     extra: {
  //       details: error.details,
  //       context
  //     }
  //   });
  // }
}

/**
 * Wrapper para ejecutar funciones con manejo de errores
 */
export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context?: string
): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    const classroomError = error instanceof ClassroomError
      ? error
      : handleGoogleApiError(error);

    logClassroomError(classroomError, { context });
    throw classroomError;
  }
}

/**
 * Crea un resumen de errores para reportes
 */
export function createErrorSummary(errors: ClassroomError[]): {
  total: number;
  byCode: Record<string, number>;
  byStatusCode: Record<string, number>;
  recoverableCount: number;
  criticalCount: number;
} {
  const summary = {
    total: errors.length,
    byCode: {} as Record<string, number>,
    byStatusCode: {} as Record<string, number>,
    recoverableCount: 0,
    criticalCount: 0
  };

  for (const error of errors) {
    // Contar por código
    summary.byCode[error.code] = (summary.byCode[error.code] || 0) + 1;

    // Contar por status code
    const statusCode = error.statusCode.toString();
    summary.byStatusCode[statusCode] = (summary.byStatusCode[statusCode] || 0) + 1;

    // Clasificar por recuperabilidad
    if (isRecoverableError(error)) {
      summary.recoverableCount++;
    } else {
      summary.criticalCount++;
    }
  }

  return summary;
}