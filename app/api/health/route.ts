import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { redisHealthCheck, getRedisStats } from '@/lib/redis-config';

const prisma = new PrismaClient();

// Health check endpoint para monitoreo de producción
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  const checks: any = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
    services: {},
  };

  let overallStatus = 'healthy';

  try {
    // Check 1: Database connection
    console.log('🔍 Checking database connection...');
    const dbStartTime = Date.now();

    try {
      await prisma.$connect();
      await prisma.user.count();
      await prisma.$disconnect();

      checks.services.database = {
        status: 'healthy',
        latency: Date.now() - dbStartTime,
        message: 'Database connection successful',
      };
    } catch (error) {
      console.error('❌ Database health check failed:', error);
      checks.services.database = {
        status: 'unhealthy',
        latency: Date.now() - dbStartTime,
        error: error instanceof Error ? error.message : 'Unknown database error',
      };
      overallStatus = 'unhealthy';
    }

    // Check 2: Redis connection with fallback information
    console.log('🔍 Checking Redis connection...');
    const redisCheck = await redisHealthCheck();
    const redisStats = getRedisStats();

    checks.services.redis = {
      status: redisCheck.status,
      connected: redisCheck.connected,
      fallbackActive: redisCheck.fallbackActive,
      latency: redisCheck.latency,
      message: redisCheck.connected
        ? 'Redis connection successful'
        : redisCheck.fallbackActive
        ? 'Redis unavailable, using memory fallback'
        : `Redis unavailable: ${redisCheck.error}`,
      connectionAttempts: redisStats.connectionAttempts,
      cooldownRemaining: redisStats.cooldownRemaining,
    };

    // Redis degradado o fallback activo afecta el status general
    if (redisCheck.status === 'degraded' && overallStatus === 'healthy') {
      overallStatus = 'degraded';
    } else if (redisCheck.status === 'unhealthy' && !redisCheck.fallbackActive) {
      // Solo considerar unhealthy si no hay fallback disponible
      overallStatus = 'unhealthy';
    }

    // Check 3: Environment variables
    console.log('🔍 Checking environment configuration...');
    const requiredEnvVars = [
      'DATABASE_URL',
      'NEXTAUTH_URL',
      'NEXTAUTH_SECRET',
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
    ];

    const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

    checks.services.environment = {
      status: missingEnvVars.length === 0 ? 'healthy' : 'unhealthy',
      message: missingEnvVars.length === 0
        ? 'All required environment variables are set'
        : `Missing environment variables: ${missingEnvVars.join(', ')}`,
      missingVariables: missingEnvVars,
    };

    if (missingEnvVars.length > 0) {
      overallStatus = 'unhealthy';
    }

    // Check 4: External APIs (Google)
    console.log('🔍 Checking external API connectivity...');
    try {
      const googleApiCheck = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer invalid-token', // Solo para verificar conectividad
        },
      });

      // Esperamos un 401 porque el token es inválido, pero significa que podemos conectar
      checks.services.googleApi = {
        status: googleApiCheck.status === 401 ? 'healthy' : 'degraded',
        message: googleApiCheck.status === 401
          ? 'Google API is reachable'
          : `Unexpected response: ${googleApiCheck.status}`,
      };
    } catch (error) {
      console.warn('⚠️ Google API connectivity check failed:', error);
      checks.services.googleApi = {
        status: 'degraded',
        message: 'Cannot reach Google API',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    // Check 5: System resources (basic)
    checks.services.system = {
      status: 'healthy',
      uptime: process.uptime(),
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      },
      nodeVersion: process.version,
    };

    // Finalizar
    checks.status = overallStatus;
    checks.totalLatency = Date.now() - startTime;

    console.log(`✅ Health check completed: ${overallStatus} (${checks.totalLatency}ms)`);

    // Determinar status code
    let statusCode = 200;
    if (overallStatus === 'degraded') {
      statusCode = 200; // Funcional pero con problemas menores
    } else if (overallStatus === 'unhealthy') {
      statusCode = 503; // Servicio no disponible
    }

    return NextResponse.json(checks, { status: statusCode });

  } catch (error) {
    console.error('❌ Health check failed with unexpected error:', error);

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unexpected health check error',
      totalLatency: Date.now() - startTime,
    }, { status: 500 });
  }
}

// Endpoint específico para verificaciones rápidas (uptime monitors)
export async function HEAD(request: NextRequest) {
  try {
    // Verificación básica muy rápida
    await prisma.$connect();
    await prisma.$disconnect();

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    return new NextResponse(null, { status: 503 });
  }
}