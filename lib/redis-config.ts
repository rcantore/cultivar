import { Redis } from 'ioredis';

// Configuración de Redis para producción y desarrollo
interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
  tls?: object;
  retryDelayOnFailover: number;
  maxRetriesPerRequest: number;
  enableOfflineQueue: boolean;
  lazyConnect: boolean;
  keepAlive: number;
  commandTimeout: number;
  connectTimeout: number;
}

// Configuración base para desarrollo
const developmentConfig: RedisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  enableOfflineQueue: false,
  lazyConnect: true,
  keepAlive: 30000,
  commandTimeout: 5000,
  connectTimeout: 10000,
};

// Configuración para producción (Upstash)
const productionConfig: RedisConfig = {
  host: process.env.REDIS_HOST || '',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || '',
  db: parseInt(process.env.REDIS_DB || '0'),
  tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
  retryDelayOnFailover: 1000,
  maxRetriesPerRequest: 5,
  enableOfflineQueue: false,
  lazyConnect: true,
  keepAlive: 60000,
  commandTimeout: 10000,
  connectTimeout: 15000,
};

// Función para obtener la configuración según el entorno
export function getRedisConfig(): RedisConfig {
  const isProduction = process.env.NODE_ENV === 'production';
  const config = isProduction ? productionConfig : developmentConfig;

  // Validar configuración requerida para producción
  if (isProduction) {
    if (!config.host || !config.password) {
      throw new Error('Redis configuration is incomplete for production environment');
    }
  }

  return config;
}

// Interfaz para estrategias de fallback
interface FallbackStrategy {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: any, ttl?: number): Promise<boolean>;
  delete(key: string): Promise<boolean>;
  exists(key: string): Promise<boolean>;
  clear(): Promise<void>;
}

// Implementación de memoria como fallback
class MemoryFallback implements FallbackStrategy {
  private cache = new Map<string, { value: any; expires?: number }>();
  private timers = new Map<string, NodeJS.Timeout>();

  async get<T>(key: string): Promise<T | null> {
    const item = this.cache.get(key);
    if (!item) return null;

    if (item.expires && Date.now() > item.expires) {
      this.delete(key);
      return null;
    }

    return item.value;
  }

  async set(key: string, value: any, ttl?: number): Promise<boolean> {
    const expires = ttl ? Date.now() + (ttl * 1000) : undefined;
    this.cache.set(key, { value, expires });

    // Limpiar timer existente
    const existingTimer = this.timers.get(key);
    if (existingTimer) clearTimeout(existingTimer);

    // Configurar nuevo timer si hay TTL
    if (ttl) {
      const timer = setTimeout(() => {
        this.delete(key);
      }, ttl * 1000);
      this.timers.set(key, timer);
    }

    return true;
  }

  async delete(key: string): Promise<boolean> {
    const existed = this.cache.has(key);
    this.cache.delete(key);

    const timer = this.timers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(key);
    }

    return existed;
  }

  async exists(key: string): Promise<boolean> {
    const item = this.cache.get(key);
    if (!item) return false;

    if (item.expires && Date.now() > item.expires) {
      this.delete(key);
      return false;
    }

    return true;
  }

  async clear(): Promise<void> {
    // Limpiar todos los timers
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }

    this.cache.clear();
    this.timers.clear();
  }
}

// Clase singleton para manejar la conexión Redis
class RedisManager {
  private static instance: RedisManager;
  private redis: Redis | null = null;
  private isConnected = false;
  private connectionPromise: Promise<void> | null = null;
  private fallbackStrategy: FallbackStrategy;
  private useFallback = false;
  private connectionAttempts = 0;
  private maxConnectionAttempts = 3;
  private lastConnectionAttempt = 0;
  private connectionCooldown = 30000; // 30 segundos

  private constructor() {
    this.fallbackStrategy = new MemoryFallback();
  }

  public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
  }

  public async connect(): Promise<Redis | null> {
    // Si está usando fallback o aún está en cooldown, no intentar reconectar
    if (this.useFallback && Date.now() - this.lastConnectionAttempt < this.connectionCooldown) {
      return null;
    }

    if (this.redis && this.isConnected) {
      return this.redis;
    }

    if (this.connectionPromise) {
      await this.connectionPromise;
      return this.redis;
    }

    this.connectionPromise = this.establishConnection();
    await this.connectionPromise;
    return this.redis;
  }

  private async establishConnection(): Promise<void> {
    try {
      this.lastConnectionAttempt = Date.now();
      this.connectionAttempts++;

      const config = getRedisConfig();

      // Usar URL de Upstash si está disponible (más simple)
      if (process.env.UPSTASH_REDIS_REST_URL && process.env.NODE_ENV === 'production') {
        console.log(`🔄 Conectando a Upstash Redis (intento ${this.connectionAttempts}/${this.maxConnectionAttempts})...`);

        // Para Upstash, usar la URL directamente
        this.redis = new Redis(process.env.UPSTASH_REDIS_REST_URL);
      } else {
        console.log(`🔄 Conectando a Redis con configuración tradicional (intento ${this.connectionAttempts}/${this.maxConnectionAttempts})...`);
        this.redis = new Redis(config);
      }

      // Event handlers
      this.redis.on('connect', () => {
        console.log('✅ Redis conectado exitosamente');
        this.isConnected = true;
        this.useFallback = false;
        this.connectionAttempts = 0; // Reset counter on successful connection
      });

      this.redis.on('error', (error) => {
        console.error('❌ Error de conexión Redis:', error);
        this.isConnected = false;
        this.handleRedisFailure();
      });

      this.redis.on('close', () => {
        console.log('⚠️ Conexión Redis cerrada');
        this.isConnected = false;
      });

      this.redis.on('reconnecting', (delay) => {
        console.log(`🔄 Reconectando Redis en ${delay}ms...`);
      });

      // Probar la conexión
      await this.redis.ping();
      console.log('🏓 Redis ping exitoso');
      this.connectionAttempts = 0; // Reset on success

    } catch (error) {
      console.error('❌ Error al conectar con Redis:', error);
      this.redis = null;
      this.isConnected = false;
      this.handleRedisFailure();

      // En desarrollo, siempre usar fallback
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ Redis no disponible en desarrollo, usando fallback de memoria...');
        this.useFallback = true;
        return;
      }

      // En producción, usar fallback después de varios intentos fallidos
      if (this.connectionAttempts >= this.maxConnectionAttempts) {
        console.warn('⚠️ Máximos intentos de conexión alcanzados, usando fallback de memoria...');
        this.useFallback = true;
        return;
      }

      throw error;
    }
  }

  private handleRedisFailure(): void {
    if (this.connectionAttempts >= this.maxConnectionAttempts) {
      console.warn('🔄 Cambiando a modo fallback debido a fallos repetidos de Redis');
      this.useFallback = true;
    }
  }

  public getClient(): Redis | null {
    return this.redis;
  }

  public isRedisConnected(): boolean {
    return this.isConnected && !this.useFallback;
  }

  public isFallbackActive(): boolean {
    return this.useFallback;
  }

  public async disconnect(): Promise<void> {
    if (this.redis) {
      await this.redis.disconnect();
      this.redis = null;
      this.isConnected = false;
      this.connectionPromise = null;
    }

    // También limpiar el fallback
    await this.fallbackStrategy.clear();
  }

  // Método para ejecutar comandos con fallback automático
  public async safeExecute<T>(
    command: (redis: Redis) => Promise<T>,
    fallbackCommand?: (fallback: FallbackStrategy) => Promise<T>,
    defaultValue?: T
  ): Promise<T | null> {
    // Si ya estamos en modo fallback, usar directamente el fallback
    if (this.useFallback) {
      if (fallbackCommand) {
        try {
          console.log('🔄 Usando estrategia de fallback...');
          return await fallbackCommand(this.fallbackStrategy);
        } catch (error) {
          console.warn('⚠️ Fallback command failed:', error);
          return defaultValue || null;
        }
      }
      return defaultValue || null;
    }

    // Intentar usar Redis primero
    try {
      const client = await this.connect();
      if (!client) {
        throw new Error('Redis client not available');
      }
      return await command(client);
    } catch (error) {
      console.warn('⚠️ Redis command failed:', error);
      this.handleRedisFailure();

      // Si hay comando de fallback, usarlo
      if (fallbackCommand) {
        try {
          console.log('🔄 Usando estrategia de fallback debido a error...');
          return await fallbackCommand(this.fallbackStrategy);
        } catch (fallbackError) {
          console.warn('⚠️ Fallback command also failed:', fallbackError);
        }
      }

      return defaultValue || null;
    }
  }

  // Método para forzar el uso del fallback (útil para testing)
  public forceFallback(): void {
    this.useFallback = true;
    console.log('🔄 Fallback forzado activado');
  }

  // Método para intentar reconectar manualmente
  public async attemptReconnection(): Promise<boolean> {
    if (!this.useFallback) return true;

    console.log('🔄 Intentando reconexión manual a Redis...');
    this.useFallback = false;
    this.connectionAttempts = 0;
    this.lastConnectionAttempt = 0;

    try {
      const client = await this.connect();
      return client !== null;
    } catch (error) {
      console.error('❌ Reconexión manual falló:', error);
      return false;
    }
  }

  // Status completo del Redis manager
  public getStatus(): {
    connected: boolean;
    fallbackActive: boolean;
    connectionAttempts: number;
    lastAttempt: number;
    cooldownRemaining: number;
  } {
    const now = Date.now();
    const cooldownRemaining = Math.max(0, this.connectionCooldown - (now - this.lastConnectionAttempt));

    return {
      connected: this.isConnected,
      fallbackActive: this.useFallback,
      connectionAttempts: this.connectionAttempts,
      lastAttempt: this.lastConnectionAttempt,
      cooldownRemaining,
    };
  }
}

// Export de funciones utilitarias
export const redisManager = RedisManager.getInstance();

// Funciones helper para operaciones comunes con fallback automático
export async function setCache(key: string, value: any, ttl?: number): Promise<boolean> {
  const result = await redisManager.safeExecute(
    // Comando Redis
    async (redis) => {
      const serializedValue = JSON.stringify(value);
      if (ttl) {
        return await redis.setex(key, ttl, serializedValue);
      } else {
        return await redis.set(key, serializedValue);
      }
    },
    // Comando fallback
    async (fallback) => {
      return await fallback.set(key, value, ttl);
    },
    // Valor por defecto
    false
  );
  return !!result;
}

export async function getCache<T>(key: string): Promise<T | null> {
  return await redisManager.safeExecute(
    // Comando Redis
    async (redis) => {
      const value = await redis.get(key);
      return value ? JSON.parse(value) : null;
    },
    // Comando fallback
    async (fallback) => {
      return await fallback.get<T>(key);
    },
    // Valor por defecto
    null
  );
}

export async function deleteCache(key: string): Promise<boolean> {
  const result = await redisManager.safeExecute(
    // Comando Redis
    async (redis) => {
      return await redis.del(key);
    },
    // Comando fallback
    async (fallback) => {
      return await fallback.delete(key);
    },
    // Valor por defecto
    false
  );
  return !!result;
}

export async function existsCache(key: string): Promise<boolean> {
  const result = await redisManager.safeExecute(
    // Comando Redis
    async (redis) => {
      return await redis.exists(key);
    },
    // Comando fallback
    async (fallback) => {
      return await fallback.exists(key);
    },
    // Valor por defecto
    false
  );
  return !!result;
}

// Funciones para patrones de cache más complejos
export async function getCacheOrSet<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl?: number
): Promise<T> {
  // Intentar obtener del cache primero
  const cached = await getCache<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Si no está en cache, obtener el valor
  const value = await fetcher();

  // Guardar en cache para la próxima vez
  await setCache(key, value, ttl);

  return value;
}

export async function invalidatePattern(pattern: string): Promise<number> {
  const result = await redisManager.safeExecute(
    // Comando Redis
    async (redis) => {
      const keys = await redis.keys(pattern);
      if (keys.length === 0) return 0;
      return await redis.del(...keys);
    },
    // Comando fallback (limitado para patrones simples)
    async (fallback) => {
      // En fallback de memoria, solo podemos simular la invalidación por patrón
      // Esta implementación es básica y funciona solo para patrones simples
      console.warn('⚠️ invalidatePattern con fallback tiene funcionalidad limitada');

      // Por ahora, retornar 0 ya que no podemos implementar keys() en memoria fácilmente
      // En una implementación completa, podríamos mantener un índice de keys
      return 0;
    },
    // Valor por defecto
    0
  );
  return result || 0;
}

// Health check mejorado para Redis con información de fallback
export async function redisHealthCheck(): Promise<{
  connected: boolean;
  fallbackActive: boolean;
  latency?: number;
  error?: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
}> {
  const startTime = Date.now();
  const status = redisManager.getStatus();

  try {
    if (status.fallbackActive) {
      return {
        connected: false,
        fallbackActive: true,
        status: 'degraded',
        error: 'Using memory fallback',
      };
    }

    const client = await redisManager.connect();
    if (!client) {
      return {
        connected: false,
        fallbackActive: status.fallbackActive,
        status: 'unhealthy',
        error: 'Redis client not available',
      };
    }

    await client.ping();
    const latency = Date.now() - startTime;

    return {
      connected: true,
      fallbackActive: false,
      latency,
      status: 'healthy',
    };
  } catch (error) {
    return {
      connected: false,
      fallbackActive: status.fallbackActive,
      status: status.fallbackActive ? 'degraded' : 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Nueva función para obtener estadísticas completas
export function getRedisStats() {
  return redisManager.getStatus();
}

// Nueva función para forzar reconexión manual
export async function forceRedisReconnection(): Promise<boolean> {
  console.log('🔄 Forzando reconexión a Redis...');
  return await redisManager.attemptReconnection();
}

export default redisManager;