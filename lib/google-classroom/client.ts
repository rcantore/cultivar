/**
 * Google Classroom API Client
 * Configuración del cliente con autenticación OAuth y manejo de errores
 */

import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { Session } from 'next-auth';
import { getToken } from 'next-auth/jwt';
import { NextRequest } from 'next/server';

// Tipos para el cliente de Classroom
export interface ClassroomClientConfig {
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  expiryDate?: number;
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerSecond: number;
  burstLimit: number;
}

// Configuración de rate limiting
const RATE_LIMIT_CONFIG: RateLimitConfig = {
  requestsPerMinute: 100,
  requestsPerSecond: 10,
  burstLimit: 20
};

// Queue para rate limiting
class RateLimiter {
  private requests: number[] = [];
  private readonly windowMs = 60000; // 1 minuto
  private readonly maxRequests: number;

  constructor(maxRequests: number) {
    this.maxRequests = maxRequests;
  }

  async waitForAvailability(): Promise<void> {
    const now = Date.now();

    // Limpiar requests antiguos
    this.requests = this.requests.filter(time => now - time < this.windowMs);

    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = Math.min(...this.requests);
      const waitTime = this.windowMs - (now - oldestRequest) + 100; // +100ms de margen
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return this.waitForAvailability();
    }

    this.requests.push(now);
  }
}

// Instancia global del rate limiter
const rateLimiter = new RateLimiter(RATE_LIMIT_CONFIG.requestsPerMinute);

/**
 * Crea un cliente OAuth2 configurado
 */
function createOAuth2Client(): OAuth2Client {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.NEXTAUTH_URL + '/api/auth/callback/google'
  );
}

/**
 * Configura las credenciales del cliente OAuth2
 */
async function setClientCredentials(
  oauth2Client: OAuth2Client,
  config: ClassroomClientConfig
): Promise<void> {
  oauth2Client.setCredentials({
    access_token: config.accessToken,
    refresh_token: config.refreshToken,
    token_type: config.tokenType || 'Bearer',
    expiry_date: config.expiryDate,
  });
}

/**
 * Refresca el token de acceso si es necesario
 */
async function refreshAccessTokenIfNeeded(
  oauth2Client: OAuth2Client
): Promise<void> {
  try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    oauth2Client.setCredentials(credentials);
  } catch (error) {
    console.error('Error refreshing access token:', error);
    throw new Error('Failed to refresh access token');
  }
}

/**
 * Crea un cliente de Google Classroom autenticado
 */
export async function createClassroomClient(
  config: ClassroomClientConfig
): Promise<{
  classroom: any;
  oauth2Client: OAuth2Client;
}> {
  const oauth2Client = createOAuth2Client();

  await setClientCredentials(oauth2Client, config);

  // Verificar y refrescar token si es necesario
  const tokenInfo = oauth2Client.credentials;
  if (tokenInfo.expiry_date && Date.now() >= tokenInfo.expiry_date) {
    await refreshAccessTokenIfNeeded(oauth2Client);
  }

  const classroom = google.classroom({
    version: 'v1',
    auth: oauth2Client,
  });

  return { classroom, oauth2Client };
}

/**
 * Crea un cliente de Classroom desde una sesión de NextAuth
 */
export async function createClassroomClientFromSession(
  session: Session
): Promise<{
  classroom: any;
  oauth2Client: OAuth2Client;
} | null> {
  if (!session?.user?.email) {
    throw new Error('No valid session found');
  }

  // Obtener el token de acceso desde la sesión
  const account = (session as any).account;
  if (!account?.access_token) {
    throw new Error('No access token found in session');
  }

  const config: ClassroomClientConfig = {
    accessToken: account.access_token,
    refreshToken: account.refresh_token,
    tokenType: account.token_type,
    expiryDate: account.expires_at ? account.expires_at * 1000 : undefined,
  };

  return createClassroomClient(config);
}

/**
 * Crea un cliente de Classroom desde un NextRequest
 */
export async function createClassroomClientFromRequest(
  req: NextRequest
): Promise<{
  classroom: any;
  oauth2Client: OAuth2Client;
} | null> {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  if (!token) {
    return null;
  }

  const config: ClassroomClientConfig = {
    accessToken: token.access_token as string,
    refreshToken: token.refresh_token as string,
    tokenType: token.token_type as string,
    expiryDate: token.expires_at ? (token.expires_at as number) * 1000 : undefined,
  };

  return createClassroomClient(config);
}

/**
 * Wrapper para requests con rate limiting y retry logic
 */
export async function makeClassroomRequest<T>(
  requestFn: () => Promise<T>,
  retries = 3,
  backoffMs = 1000
): Promise<T> {
  // Aplicar rate limiting
  await rateLimiter.waitForAvailability();

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await requestFn();
      return result;
    } catch (error: any) {
      console.error(`Classroom API request attempt ${attempt} failed:`, error.message);

      // No reintentar errores de autenticación
      if (error.status === 401 || error.status === 403) {
        throw error;
      }

      // Si es el último intento, lanzar el error
      if (attempt === retries) {
        throw error;
      }

      // Backoff exponencial
      const delay = backoffMs * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw new Error('All retry attempts failed');
}

/**
 * Verifica si el usuario tiene los scopes necesarios para Classroom
 */
export function hasRequiredClassroomScopes(tokenInfo: any): boolean {
  const requiredScopes = [
    'https://www.googleapis.com/auth/classroom.courses.readonly',
    'https://www.googleapis.com/auth/classroom.rosters.readonly',
    'https://www.googleapis.com/auth/classroom.coursework.students.readonly',
    'https://www.googleapis.com/auth/classroom.student-submissions.students.readonly'
  ];

  const userScopes = tokenInfo.scope?.split(' ') || [];

  return requiredScopes.every(scope => userScopes.includes(scope));
}

/**
 * Obtiene información sobre los límites de la API
 */
export function getApiLimits() {
  return {
    ...RATE_LIMIT_CONFIG,
    quotaUser: process.env.GOOGLE_CLOUD_PROJECT_ID,
    timeout: parseInt(process.env.GOOGLE_API_TIMEOUT || '10000'),
  };
}

/**
 * Maneja errores de la API de Google Classroom
 */
export function handleClassroomError(error: any): Error {
  if (error.response?.data?.error) {
    const apiError = error.response.data.error;
    return new Error(`Google Classroom API Error: ${apiError.message} (${apiError.status})`);
  }

  if (error.message) {
    return new Error(`Classroom API Error: ${error.message}`);
  }

  return new Error('Unknown Classroom API Error');
}