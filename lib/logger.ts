// Sistema de logging estructurado para producción
interface LogLevel {
  ERROR: 0;
  WARN: 1;
  INFO: 2;
  DEBUG: 3;
}

const LOG_LEVELS: LogLevel = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
};

type LogLevelString = keyof LogLevel;

interface LogEntry {
  timestamp: string;
  level: LogLevelString;
  message: string;
  context?: string;
  metadata?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  request?: {
    method: string;
    url: string;
    ip: string;
    userAgent: string;
    userId?: string;
  };
  performance?: {
    duration: number;
    memory: number;
  };
}

class Logger {
  private currentLevel: number;
  private context?: string;

  constructor(context?: string) {
    this.context = context;
    const envLevel = process.env.LOG_LEVEL?.toUpperCase() as LogLevelString;
    this.currentLevel = LOG_LEVELS[envLevel] ?? LOG_LEVELS.INFO;
  }

  private shouldLog(level: LogLevelString): boolean {
    return LOG_LEVELS[level] <= this.currentLevel;
  }

  private createLogEntry(
    level: LogLevelString,
    message: string,
    metadata?: Record<string, any>
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: this.context,
    };

    if (metadata) {
      entry.metadata = this.sanitizeMetadata(metadata);
    }

    return entry;
  }

  private sanitizeMetadata(metadata: any): any {
    // Remover información sensible de los logs
    const sensitiveKeys = [
      'password',
      'secret',
      'token',
      'key',
      'authorization',
      'cookie',
      'session',
    ];

    const sanitize = (obj: any): any => {
      if (obj === null || obj === undefined) return obj;

      if (Array.isArray(obj)) {
        return obj.map(sanitize);
      }

      if (typeof obj === 'object') {
        const sanitized: any = {};
        for (const [key, value] of Object.entries(obj)) {
          const lowerKey = key.toLowerCase();
          if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
            sanitized[key] = '[REDACTED]';
          } else {
            sanitized[key] = sanitize(value);
          }
        }
        return sanitized;
      }

      return obj;
    };

    return sanitize(metadata);
  }

  private output(entry: LogEntry): void {
    const logString = JSON.stringify(entry);

    // En producción, usar console methods específicos para mejor agregación
    switch (entry.level) {
      case 'ERROR':
        console.error(logString);
        break;
      case 'WARN':
        console.warn(logString);
        break;
      case 'INFO':
        console.info(logString);
        break;
      case 'DEBUG':
        console.debug(logString);
        break;
      default:
        console.log(logString);
    }

    // En desarrollo, también mostrar formato legible
    if (process.env.NODE_ENV === 'development') {
      const colorMap = {
        ERROR: '\x1b[31m', // Rojo
        WARN: '\x1b[33m',  // Amarillo
        INFO: '\x1b[36m',  // Cyan
        DEBUG: '\x1b[35m', // Magenta
      };

      const color = colorMap[entry.level] || '\x1b[0m';
      const reset = '\x1b[0m';

      console.log(
        `${color}[${entry.timestamp}] ${entry.level}${reset} ${entry.context ? `(${entry.context})` : ''}: ${entry.message}`
      );
    }
  }

  error(message: string, error?: Error, metadata?: Record<string, any>): void {
    if (!this.shouldLog('ERROR')) return;

    const entry = this.createLogEntry('ERROR', message, metadata);

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    this.output(entry);
  }

  warn(message: string, metadata?: Record<string, any>): void {
    if (!this.shouldLog('WARN')) return;
    this.output(this.createLogEntry('WARN', message, metadata));
  }

  info(message: string, metadata?: Record<string, any>): void {
    if (!this.shouldLog('INFO')) return;
    this.output(this.createLogEntry('INFO', message, metadata));
  }

  debug(message: string, metadata?: Record<string, any>): void {
    if (!this.shouldLog('DEBUG')) return;
    this.output(this.createLogEntry('DEBUG', message, metadata));
  }

  // Método especial para logs de requests HTTP
  request(
    message: string,
    request: {
      method: string;
      url: string;
      ip: string;
      userAgent: string;
      userId?: string;
    },
    metadata?: Record<string, any>
  ): void {
    if (!this.shouldLog('INFO')) return;

    const entry = this.createLogEntry('INFO', message, metadata);
    entry.request = request;
    this.output(entry);
  }

  // Método para logs de performance
  performance(
    message: string,
    duration: number,
    metadata?: Record<string, any>
  ): void {
    if (!this.shouldLog('INFO')) return;

    const entry = this.createLogEntry('INFO', message, metadata);
    entry.performance = {
      duration,
      memory: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    };
    this.output(entry);
  }

  // Crear un logger hijo con contexto adicional
  child(context: string): Logger {
    const childContext = this.context ? `${this.context}:${context}` : context;
    return new Logger(childContext);
  }
}

// Logger principal
export const logger = new Logger();

// Loggers específicos por dominio
export const dbLogger = new Logger('DB');
export const authLogger = new Logger('AUTH');
export const apiLogger = new Logger('API');
export const securityLogger = new Logger('SECURITY');
export const syncLogger = new Logger('SYNC');

// Función para crear middleware de logging para APIs
export function createRequestLogger(context: string = 'API') {
  const requestLogger = new Logger(context);

  return function logRequest(
    req: Request,
    userId?: string,
    startTime?: number
  ) {
    const url = new URL(req.url);

    requestLogger.request(
      'HTTP Request',
      {
        method: req.method,
        url: url.pathname + url.search,
        ip: req.headers.get('x-forwarded-for') || 'unknown',
        userAgent: req.headers.get('user-agent') || 'unknown',
        userId,
      },
      {
        duration: startTime ? Date.now() - startTime : undefined,
      }
    );
  };
}

// Función para capturar errores no manejados
export function setupGlobalErrorHandling(): void {
  if (typeof window === 'undefined') {
    // Node.js environment
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', error);
      // En producción, podríamos querer terminar el proceso
      if (process.env.NODE_ENV === 'production') {
        process.exit(1);
      }
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection', reason as Error, {
        promise: promise.toString(),
      });
    });
  } else {
    // Browser environment
    window.addEventListener('error', (event) => {
      logger.error('Global Error', event.error, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      logger.error('Unhandled Promise Rejection', event.reason);
    });
  }
}

// Función para performance monitoring
export class PerformanceMonitor {
  private startTime: number;
  private logger: Logger;
  private operation: string;

  constructor(operation: string, context?: string) {
    this.operation = operation;
    this.startTime = Date.now();
    this.logger = context ? new Logger(context) : logger;
  }

  finish(metadata?: Record<string, any>): void {
    const duration = Date.now() - this.startTime;
    this.logger.performance(
      `Operation completed: ${this.operation}`,
      duration,
      metadata
    );
  }

  static start(operation: string, context?: string): PerformanceMonitor {
    return new PerformanceMonitor(operation, context);
  }
}

// Función helper para medir tiempo de ejecución
export async function measureTime<T>(
  operation: string,
  fn: () => Promise<T>,
  context?: string
): Promise<T> {
  const monitor = PerformanceMonitor.start(operation, context);
  try {
    const result = await fn();
    monitor.finish({ success: true });
    return result;
  } catch (error) {
    monitor.finish({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
    throw error;
  }
}

// Configuración de logging para diferentes entornos
export function configureLogging(): void {
  // Configurar el nivel de logging basado en el entorno
  if (process.env.NODE_ENV === 'production') {
    // En producción, nivel INFO por defecto
    process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'INFO';
  } else {
    // En desarrollo, nivel DEBUG por defecto
    process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'DEBUG';
  }

  // Configurar manejo global de errores
  setupGlobalErrorHandling();

  logger.info('Logging system configured', {
    level: process.env.LOG_LEVEL,
    environment: process.env.NODE_ENV,
  });
}

export default Logger;