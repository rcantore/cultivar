/**
 * Redis Client Configuration
 * Cliente de Redis con configuración optimizada y fallback a base de datos
 */

import Redis from 'ioredis';

// Configuración del cliente Redis
interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  retryDelayOnFailover: number;
  maxRetriesPerRequest: number;
  lazyConnect: boolean;
}

// Configuración por defecto
const DEFAULT_REDIS_CONFIG: RedisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
};

// Cliente Redis global
let redisClient: Redis | null = null;
let isRedisAvailable = false;

/**
 * Crea y configura el cliente Redis
 */
function createRedisClient(): Redis {
  const client = new Redis(DEFAULT_REDIS_CONFIG);

  client.on('connect', () => {
    console.log('Redis client connected');
    isRedisAvailable = true;
  });

  client.on('ready', () => {
    console.log('Redis client ready');
    isRedisAvailable = true;
  });

  client.on('error', (error) => {
    console.error('Redis client error:', error.message);
    isRedisAvailable = false;
  });

  client.on('close', () => {
    console.warn('Redis connection closed');
    isRedisAvailable = false;
  });

  client.on('reconnecting', () => {
    console.log('Redis client reconnecting...');
  });

  return client;
}

/**
 * Obtiene el cliente Redis (singleton)
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
}

/**
 * Verifica si Redis está disponible
 */
export function isRedisConnected(): boolean {
  return isRedisAvailable && redisClient?.status === 'ready';
}

/**
 * Cierra la conexión Redis
 */
export async function closeRedisConnection(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    isRedisAvailable = false;
  }
}

/**
 * Verifica el estado de la conexión Redis
 */
export async function pingRedis(): Promise<boolean> {
  try {
    if (!isRedisConnected()) {
      return false;
    }

    const client = getRedisClient();
    const response = await client.ping();
    return response === 'PONG';
  } catch (error) {
    console.error('Redis ping failed:', error);
    return false;
  }
}