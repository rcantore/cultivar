import { logger } from '@/lib/logger';
import { redisManager } from '@/lib/redis-config';

// Tipos para métricas
interface Metric {
  name: string;
  value: number;
  timestamp: number;
  tags?: Record<string, string>;
  type: 'counter' | 'gauge' | 'histogram' | 'timer';
}

interface Alert {
  id: string;
  name: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: number;
  metadata?: Record<string, any>;
  resolved?: boolean;
  resolvedAt?: number;
}

class MetricsCollector {
  private metrics: Map<string, Metric[]> = new Map();
  private alerts: Alert[] = [];
  private readonly maxMetricsPerName = 1000; // Límite para evitar memory leaks

  // Incrementar contador
  increment(name: string, value: number = 1, tags?: Record<string, string>): void {
    this.addMetric({
      name,
      value,
      timestamp: Date.now(),
      tags,
      type: 'counter',
    });
  }

  // Establecer valor de gauge
  gauge(name: string, value: number, tags?: Record<string, string>): void {
    this.addMetric({
      name,
      value,
      timestamp: Date.now(),
      tags,
      type: 'gauge',
    });
  }

  // Registrar tiempo de ejecución
  timing(name: string, duration: number, tags?: Record<string, string>): void {
    this.addMetric({
      name,
      value: duration,
      timestamp: Date.now(),
      tags,
      type: 'timer',
    });
  }

  // Registrar histograma
  histogram(name: string, value: number, tags?: Record<string, string>): void {
    this.addMetric({
      name,
      value,
      timestamp: Date.now(),
      tags,
      type: 'histogram',
    });
  }

  private addMetric(metric: Metric): void {
    const metrics = this.metrics.get(metric.name) || [];
    metrics.push(metric);

    // Mantener solo las métricas más recientes
    if (metrics.length > this.maxMetricsPerName) {
      metrics.splice(0, metrics.length - this.maxMetricsPerName);
    }

    this.metrics.set(metric.name, metrics);

    // Log en desarrollo
    if (process.env.NODE_ENV === 'development') {
      logger.debug(`Metric: ${metric.name} = ${metric.value}`, {
        type: metric.type,
        tags: metric.tags,
      });
    }

    // Persistir métricas importantes en Redis
    this.persistMetric(metric);
  }

  private async persistMetric(metric: Metric): Promise<void> {
    try {
      const redis = await redisManager.connect();
      if (!redis) return;

      // Persistir solo métricas críticas para evitar sobrecarga
      const criticalMetrics = [
        'api.requests',
        'api.errors',
        'db.queries',
        'db.errors',
        'auth.logins',
        'auth.failures',
        'system.memory',
        'system.cpu',
      ];

      if (criticalMetrics.includes(metric.name)) {
        const key = `metrics:${metric.name}:${Date.now()}`;
        await redis.setex(key, 3600, JSON.stringify(metric)); // TTL de 1 hora
      }
    } catch (error) {
      logger.warn('Failed to persist metric', { metric: metric.name, error });
    }
  }

  // Obtener métricas
  getMetrics(name?: string): Metric[] {
    if (name) {
      return this.metrics.get(name) || [];
    }

    const allMetrics: Metric[] = [];
    for (const metrics of this.metrics.values()) {
      allMetrics.push(...metrics);
    }

    return allMetrics.sort((a, b) => b.timestamp - a.timestamp);
  }

  // Obtener estadísticas agregadas
  getStats(name: string, timeWindow: number = 300000): {
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
  } {
    const metrics = this.getMetrics(name);
    const cutoff = Date.now() - timeWindow;
    const recentMetrics = metrics.filter(m => m.timestamp > cutoff);

    if (recentMetrics.length === 0) {
      return { count: 0, sum: 0, avg: 0, min: 0, max: 0 };
    }

    const values = recentMetrics.map(m => m.value);
    const sum = values.reduce((a, b) => a + b, 0);

    return {
      count: recentMetrics.length,
      sum,
      avg: sum / recentMetrics.length,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  // Crear alerta
  createAlert(
    name: string,
    severity: Alert['severity'],
    message: string,
    metadata?: Record<string, any>
  ): void {
    const alert: Alert = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      severity,
      message,
      timestamp: Date.now(),
      metadata,
    };

    this.alerts.push(alert);
    logger.warn(`Alert created: ${name}`, { alert });

    // En producción, aquí se enviaría a un sistema de alertas externo
    if (process.env.NODE_ENV === 'production') {
      this.sendExternalAlert(alert);
    }
  }

  private async sendExternalAlert(alert: Alert): Promise<void> {
    // Aquí se integraría con servicios como Slack, Discord, email, etc.
    logger.info('External alert sent', { alertId: alert.id, name: alert.name });
  }

  // Obtener alertas activas
  getActiveAlerts(): Alert[] {
    return this.alerts.filter(alert => !alert.resolved);
  }

  // Resolver alerta
  resolveAlert(alertId: string): void {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = Date.now();
      logger.info(`Alert resolved: ${alert.name}`, { alertId });
    }
  }

  // Limpiar métricas antiguas
  cleanup(): void {
    const cutoff = Date.now() - 3600000; // 1 hora

    for (const [name, metrics] of this.metrics.entries()) {
      const filtered = metrics.filter(m => m.timestamp > cutoff);
      if (filtered.length < metrics.length) {
        this.metrics.set(name, filtered);
      }
    }

    // Limpiar alertas resueltas antiguas
    this.alerts = this.alerts.filter(
      alert => !alert.resolved || (alert.resolvedAt && alert.resolvedAt > cutoff)
    );
  }
}

// Singleton para métricas globales
export const metricsCollector = new MetricsCollector();

// Sistema de monitoreo de salud
export class HealthMonitor {
  private checks: Map<string, () => Promise<boolean>> = new Map();
  private lastResults: Map<string, { healthy: boolean; timestamp: number; error?: string }> = new Map();

  // Registrar un check de salud
  registerCheck(name: string, checkFn: () => Promise<boolean>): void {
    this.checks.set(name, checkFn);
  }

  // Ejecutar todos los checks
  async runHealthChecks(): Promise<{
    overall: boolean;
    checks: Record<string, { healthy: boolean; timestamp: number; error?: string }>;
  }> {
    const results: Record<string, { healthy: boolean; timestamp: number; error?: string }> = {};
    let overallHealthy = true;

    for (const [name, checkFn] of this.checks.entries()) {
      try {
        const healthy = await checkFn();
        const result = { healthy, timestamp: Date.now() };

        results[name] = result;
        this.lastResults.set(name, result);

        if (!healthy) {
          overallHealthy = false;
          metricsCollector.increment('health.check.failed', 1, { check: name });
        } else {
          metricsCollector.increment('health.check.passed', 1, { check: name });
        }
      } catch (error) {
        const result = {
          healthy: false,
          timestamp: Date.now(),
          error: error instanceof Error ? error.message : 'Unknown error',
        };

        results[name] = result;
        this.lastResults.set(name, result);
        overallHealthy = false;

        metricsCollector.increment('health.check.error', 1, { check: name });
        logger.error(`Health check failed: ${name}`, error as Error);
      }
    }

    metricsCollector.gauge('health.overall', overallHealthy ? 1 : 0);

    return { overall: overallHealthy, checks: results };
  }

  // Obtener últimos resultados
  getLastResults(): Record<string, { healthy: boolean; timestamp: number; error?: string }> {
    const results: Record<string, { healthy: boolean; timestamp: number; error?: string }> = {};
    for (const [name, result] of this.lastResults.entries()) {
      results[name] = result;
    }
    return results;
  }
}

export const healthMonitor = new HealthMonitor();

// Funciones utilitarias para métricas comunes
export const metrics = {
  // API metrics
  apiRequest: (method: string, path: string, status: number, duration: number) => {
    metricsCollector.increment('api.requests', 1, { method, path, status: status.toString() });
    metricsCollector.timing('api.duration', duration, { method, path });

    if (status >= 400) {
      metricsCollector.increment('api.errors', 1, { method, path, status: status.toString() });
    }
  },

  // Database metrics
  dbQuery: (operation: string, table: string, duration: number, success: boolean) => {
    metricsCollector.increment('db.queries', 1, { operation, table });
    metricsCollector.timing('db.duration', duration, { operation, table });

    if (!success) {
      metricsCollector.increment('db.errors', 1, { operation, table });
    }
  },

  // Auth metrics
  authLogin: (provider: string, success: boolean) => {
    metricsCollector.increment('auth.logins', 1, { provider, success: success.toString() });

    if (!success) {
      metricsCollector.increment('auth.failures', 1, { provider });
    }
  },

  // System metrics
  systemMemory: () => {
    const usage = process.memoryUsage();
    metricsCollector.gauge('system.memory.heap_used', usage.heapUsed);
    metricsCollector.gauge('system.memory.heap_total', usage.heapTotal);
    metricsCollector.gauge('system.memory.rss', usage.rss);
  },

  systemUptime: () => {
    metricsCollector.gauge('system.uptime', process.uptime());
  },

  // Cache metrics
  cacheHit: (operation: string) => {
    metricsCollector.increment('cache.hits', 1, { operation });
  },

  cacheMiss: (operation: string) => {
    metricsCollector.increment('cache.misses', 1, { operation });
  },
};

// Configurar monitoreo automático
export function setupMonitoring(): void {
  // Registrar health checks básicos
  healthMonitor.registerCheck('database', async () => {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      await prisma.$connect();
      await prisma.$disconnect();
      return true;
    } catch {
      return false;
    }
  });

  healthMonitor.registerCheck('redis', async () => {
    try {
      const redis = await redisManager.connect();
      if (!redis) return false;
      await redis.ping();
      return true;
    } catch {
      return false;
    }
  });

  // Métricas del sistema cada minuto
  setInterval(() => {
    metrics.systemMemory();
    metrics.systemUptime();
    metricsCollector.cleanup();
  }, 60000);

  // Health checks cada 5 minutos
  setInterval(async () => {
    await healthMonitor.runHealthChecks();
  }, 300000);

  logger.info('Monitoring system configured');
}

// Middleware para métricas de API
export function createMetricsMiddleware() {
  return async (req: Request, startTime: number) => {
    const url = new URL(req.url);
    const duration = Date.now() - startTime;

    // Esta función será llamada después de que la respuesta esté disponible
    return (status: number) => {
      metrics.apiRequest(req.method, url.pathname, status, duration);
    };
  };
}

export default metricsCollector;