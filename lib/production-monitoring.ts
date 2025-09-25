import { logger } from '@/lib/logger';
import { metricsCollector, HealthMonitor } from '@/lib/monitoring';
import { redisHealthCheck, getRedisStats } from '@/lib/redis-config';
import { PrismaClient } from '@prisma/client';

// Configuración de métricas específicas para producción
export interface ProductionMetricsConfig {
  enableDetailedMetrics: boolean;
  metricsRetentionHours: number;
  alertThresholds: {
    errorRatePercent: number;
    responseTimeMs: number;
    memoryUsageMB: number;
    dbConnectionTimeout: number;
  };
  enableExternalAlerts: boolean;
  alertChannels: {
    email?: string;
    webhook?: string;
    slack?: string;
  };
}

// Configuración por defecto para producción
const defaultProductionConfig: ProductionMetricsConfig = {
  enableDetailedMetrics: true,
  metricsRetentionHours: 24,
  alertThresholds: {
    errorRatePercent: 5, // 5% de error rate
    responseTimeMs: 5000, // 5 segundos
    memoryUsageMB: 512, // 512 MB
    dbConnectionTimeout: 10000, // 10 segundos
  },
  enableExternalAlerts: process.env.NODE_ENV === 'production',
  alertChannels: {
    webhook: process.env.ALERT_WEBHOOK_URL,
    email: process.env.ALERT_EMAIL,
  },
};

export class ProductionMonitor {
  private config: ProductionMetricsConfig;
  private healthMonitor: HealthMonitor;
  private prisma: PrismaClient;
  private isShuttingDown = false;

  constructor(config: Partial<ProductionMetricsConfig> = {}) {
    this.config = { ...defaultProductionConfig, ...config };
    this.healthMonitor = new HealthMonitor();
    this.prisma = new PrismaClient();

    this.setupHealthChecks();
    this.setupPeriodicMetrics();
    this.setupGracefulShutdown();
  }

  // Configurar health checks específicos para producción
  private setupHealthChecks(): void {
    // Database health check
    this.healthMonitor.registerCheck('database', async () => {
      try {
        const startTime = Date.now();
        await this.prisma.$queryRaw`SELECT 1`;
        const duration = Date.now() - startTime;

        metricsCollector.timing('db.health_check.duration', duration);

        if (duration > this.config.alertThresholds.dbConnectionTimeout) {
          metricsCollector.createAlert(
            'database_slow_response',
            'medium',
            `Database response time (${duration}ms) exceeded threshold (${this.config.alertThresholds.dbConnectionTimeout}ms)`,
            { duration, threshold: this.config.alertThresholds.dbConnectionTimeout }
          );
        }

        return true;
      } catch (error) {
        metricsCollector.increment('db.health_check.errors');
        logger.error('Database health check failed', { error });
        return false;
      }
    });

    // Redis health check
    this.healthMonitor.registerCheck('redis', async () => {
      try {
        const redisHealth = await redisHealthCheck();
        metricsCollector.gauge('redis.status', redisHealth.connected ? 1 : 0);

        if (redisHealth.latency) {
          metricsCollector.timing('redis.ping.duration', redisHealth.latency);
        }

        // Redis en fallback no es crítico, pero sí importante
        if (redisHealth.fallbackActive) {
          metricsCollector.createAlert(
            'redis_fallback_active',
            'low',
            'Redis is using memory fallback strategy',
            { status: redisHealth.status }
          );
        }

        return redisHealth.status !== 'unhealthy';
      } catch (error) {
        metricsCollector.increment('redis.health_check.errors');
        logger.error('Redis health check failed', { error });
        return false;
      }
    });

    // Memory health check
    this.healthMonitor.registerCheck('memory', async () => {
      const memoryUsage = process.memoryUsage();
      const heapUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);

      metricsCollector.gauge('system.memory.heap_used_mb', heapUsedMB);
      metricsCollector.gauge('system.memory.heap_total_mb', Math.round(memoryUsage.heapTotal / 1024 / 1024));
      metricsCollector.gauge('system.memory.external_mb', Math.round(memoryUsage.external / 1024 / 1024));

      if (heapUsedMB > this.config.alertThresholds.memoryUsageMB) {
        metricsCollector.createAlert(
          'high_memory_usage',
          'medium',
          `Memory usage (${heapUsedMB}MB) exceeded threshold (${this.config.alertThresholds.memoryUsageMB}MB)`,
          { current: heapUsedMB, threshold: this.config.alertThresholds.memoryUsageMB }
        );
      }

      return heapUsedMB < this.config.alertThresholds.memoryUsageMB * 1.5; // Fail if 50% above threshold
    });

    // External APIs health check
    this.healthMonitor.registerCheck('google_apis', async () => {
      try {
        const response = await fetch('https://www.googleapis.com/', {
          method: 'HEAD',
          signal: AbortSignal.timeout(5000), // 5 second timeout
        });

        metricsCollector.gauge('external.google_apis.status', response.ok ? 1 : 0);
        return response.ok;
      } catch (error) {
        metricsCollector.increment('external.google_apis.errors');
        metricsCollector.gauge('external.google_apis.status', 0);
        return false;
      }
    });
  }

  // Configurar métricas periódicas
  private setupPeriodicMetrics(): void {
    // Ejecutar health checks cada 30 segundos
    setInterval(async () => {
      if (this.isShuttingDown) return;

      try {
        const healthResults = await this.healthMonitor.runHealthChecks();

        metricsCollector.gauge('system.overall_health', healthResults.overall ? 1 : 0);

        // Log health status
        logger.info('Health check completed', {
          overall: healthResults.overall,
          checks: Object.keys(healthResults.checks).map(name => ({
            name,
            healthy: healthResults.checks[name].healthy,
          })),
        });

        // Crear alertas si hay servicios críticos fallando
        if (!healthResults.overall) {
          const failedChecks = Object.entries(healthResults.checks)
            .filter(([_, result]) => !result.healthy)
            .map(([name]) => name);

          metricsCollector.createAlert(
            'system_health_degraded',
            'high',
            `System health degraded. Failed checks: ${failedChecks.join(', ')}`,
            { failedChecks, healthResults }
          );
        }

      } catch (error) {
        logger.error('Periodic health check failed', { error });
      }
    }, 30000); // 30 segundos

    // Limpiar métricas antiguas cada 5 minutos
    setInterval(() => {
      if (this.isShuttingDown) return;
      metricsCollector.cleanup();
    }, 300000); // 5 minutos

    // Reportar estadísticas cada 1 minuto
    setInterval(() => {
      if (this.isShuttingDown) return;
      this.reportSystemStats();
    }, 60000); // 1 minuto
  }

  // Reportar estadísticas del sistema
  private reportSystemStats(): void {
    try {
      // Node.js stats
      const uptime = process.uptime();
      metricsCollector.gauge('system.uptime_seconds', uptime);

      // Event loop lag aproximado
      const start = process.hrtime.bigint();
      setImmediate(() => {
        const lag = Number(process.hrtime.bigint() - start) / 1e6; // ms
        metricsCollector.gauge('system.event_loop_lag_ms', lag);
      });

      // Active handles y requests
      const handles = (process as any)._getActiveHandles?.()?.length ?? 0;
      const requests = (process as any)._getActiveRequests?.()?.length ?? 0;

      metricsCollector.gauge('system.active_handles', handles);
      metricsCollector.gauge('system.active_requests', requests);

      // Redis stats si está disponible
      const redisStats = getRedisStats();
      if (redisStats) {
        metricsCollector.gauge('redis.connection_attempts', redisStats.connectionAttempts);
        metricsCollector.gauge('redis.fallback_active', redisStats.fallbackActive ? 1 : 0);

        if (redisStats.cooldownRemaining > 0) {
          metricsCollector.gauge('redis.cooldown_remaining_ms', redisStats.cooldownRemaining);
        }
      }

    } catch (error) {
      logger.error('Failed to report system stats', { error });
    }
  }

  // Middleware para tracking de requests
  public trackRequest = (req: any, res: any, next: any) => {
    const startTime = process.hrtime.bigint();
    const method = req.method;
    const route = req.route?.path || req.url;

    // Track request
    metricsCollector.increment('api.requests.total');
    metricsCollector.increment(`api.requests.method.${method.toLowerCase()}`);

    // Track response
    const originalEnd = res.end;
    res.end = function(...args: any[]) {
      const duration = Number(process.hrtime.bigint() - startTime) / 1e6; // ms
      const statusCode = res.statusCode;

      // Timing metrics
      metricsCollector.timing('api.response_time', duration);
      metricsCollector.timing(`api.response_time.${method.toLowerCase()}`, duration);

      // Status code metrics
      metricsCollector.increment(`api.responses.status.${statusCode}`);

      if (statusCode >= 400) {
        metricsCollector.increment('api.responses.errors');

        if (statusCode >= 500) {
          metricsCollector.increment('api.responses.server_errors');

          // Alert for server errors
          metricsCollector.createAlert(
            'server_error',
            'medium',
            `Server error ${statusCode} on ${method} ${route}`,
            { method, route, statusCode, duration }
          );
        }
      } else {
        metricsCollector.increment('api.responses.success');
      }

      // Alert for slow responses
      if (duration > this.config.alertThresholds.responseTimeMs) {
        metricsCollector.createAlert(
          'slow_response',
          'low',
          `Slow response (${Math.round(duration)}ms) on ${method} ${route}`,
          { method, route, duration, threshold: this.config.alertThresholds.responseTimeMs }
        );
      }

      // Check error rate
      this.checkErrorRate();

      originalEnd.apply(this, args);
    };

    next();
  };

  // Verificar tasa de errores
  private checkErrorRate(): void {
    try {
      const totalRequests = metricsCollector.getStats('api.requests.total', 300000); // 5 minutos
      const errors = metricsCollector.getStats('api.responses.errors', 300000);

      if (totalRequests.count > 20) { // Solo si hay suficientes requests
        const errorRate = (errors.sum / totalRequests.sum) * 100;

        metricsCollector.gauge('api.error_rate_percent', errorRate);

        if (errorRate > this.config.alertThresholds.errorRatePercent) {
          metricsCollector.createAlert(
            'high_error_rate',
            'high',
            `Error rate (${errorRate.toFixed(2)}%) exceeded threshold (${this.config.alertThresholds.errorRatePercent}%)`,
            {
              currentRate: errorRate,
              threshold: this.config.alertThresholds.errorRatePercent,
              totalRequests: totalRequests.sum,
              errors: errors.sum,
              timeWindow: '5 minutes'
            }
          );
        }
      }
    } catch (error) {
      logger.error('Failed to check error rate', { error });
    }
  }

  // Configurar graceful shutdown
  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}, starting graceful shutdown...`);
      this.isShuttingDown = true;

      try {
        // Disconnect from database
        await this.prisma.$disconnect();
        logger.info('Database disconnected');

        // Final metrics cleanup
        metricsCollector.cleanup();

        // Create shutdown metric
        metricsCollector.increment('system.shutdowns', 1, { signal });

        logger.info('Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        logger.error('Error during graceful shutdown', { error });
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', { error });
      metricsCollector.increment('system.uncaught_exceptions');

      metricsCollector.createAlert(
        'uncaught_exception',
        'critical',
        'Uncaught exception occurred',
        { error: error.message, stack: error.stack }
      );
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled rejection', { reason, promise });
      metricsCollector.increment('system.unhandled_rejections');

      metricsCollector.createAlert(
        'unhandled_rejection',
        'critical',
        'Unhandled promise rejection',
        { reason }
      );
    });
  }

  // Obtener métricas para dashboard/API
  public getMetrics() {
    return {
      systemHealth: this.healthMonitor.runHealthChecks(),
      metrics: metricsCollector.getMetrics(),
      alerts: metricsCollector.getActiveAlerts(),
      stats: {
        errorRate: metricsCollector.getStats('api.error_rate_percent'),
        responseTime: metricsCollector.getStats('api.response_time'),
        requests: metricsCollector.getStats('api.requests.total'),
        memory: metricsCollector.getStats('system.memory.heap_used_mb'),
      },
    };
  }

  // Envío de alertas externas (webhook, email, etc.)
  private async sendExternalAlert(alert: any): Promise<void> {
    if (!this.config.enableExternalAlerts) return;

    try {
      // Webhook
      if (this.config.alertChannels.webhook) {
        await fetch(this.config.alertChannels.webhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `🚨 Alert: ${alert.name}`,
            alert,
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV,
          }),
        });
      }

      // Email (usando SendGrid si está configurado)
      if (this.config.alertChannels.email && process.env.SENDGRID_API_KEY) {
        // Implementar envío de email
        logger.info('Email alert would be sent here', { alert });
      }

      logger.info('External alert sent successfully', { alertId: alert.id });
    } catch (error) {
      logger.error('Failed to send external alert', { error, alert });
    }
  }

  // Método para testing/debugging
  public forceAlert(name: string, severity: 'low' | 'medium' | 'high' | 'critical'): void {
    metricsCollector.createAlert(
      name,
      severity,
      `Test alert: ${name}`,
      { test: true, timestamp: Date.now() }
    );
  }
}

// Singleton para producción
export const productionMonitor = new ProductionMonitor();

// Función helper para inicializar monitoring
export function initializeProductionMonitoring(): ProductionMonitor {
  logger.info('Production monitoring initialized', {
    environment: process.env.NODE_ENV,
    enableDetailedMetrics: productionMonitor['config'].enableDetailedMetrics,
  });

  return productionMonitor;
}

// Export de funciones utilitarias
export { metricsCollector } from '@/lib/monitoring';