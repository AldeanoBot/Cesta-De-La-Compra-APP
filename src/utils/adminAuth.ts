import crypto from 'node:crypto';

export interface ScryptCredential {
  salt: Buffer;
  hash: Buffer;
}

export interface RateLimitEntry {
  failures: number;
  resetAt: number;
}

export interface AdminAuthStoreConfig {
  tokenTtlMs?: number;
  rateWindowMs?: number;
  maxAttempts?: number;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function hashPasscodeScrypt(passcode: string): ScryptCredential {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(passcode, salt, 64);
  return { salt, hash };
}

export function verifyPasscodeScrypt(passcode: string, credential: ScryptCredential): boolean {
  if (!passcode) return false;
  const candidateHash = crypto.scryptSync(passcode, credential.salt, 64);
  if (candidateHash.length !== credential.hash.length) return false;
  return crypto.timingSafeEqual(candidateHash, credential.hash);
}

export function timingSafeCompareStrings(expected: string, candidate: string): boolean {
  if (!expected || !candidate) return false;
  const expectedDigest = sha256Buffer(expected);
  const candidateDigest = sha256Buffer(candidate);
  return crypto.timingSafeEqual(expectedDigest, candidateDigest);
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9_-]{24,})$/i);
  return match ? match[1] : null;
}

export function createAdminAuthManager(
  getEnvPasscode: () => string | undefined,
  config: AdminAuthStoreConfig = {}
) {
  const tokenTtlMs = config.tokenTtlMs ?? 2 * 60 * 60 * 1000;
  const rateWindowMs = config.rateWindowMs ?? 5 * 60 * 1000;
  const maxAttempts = config.maxAttempts ?? 10;

  let claimedCredential: ScryptCredential | null = null;
  const activeTokens = new Map<string, number>();
  const attemptBuckets = new Map<string, RateLimitEntry>();

  const pruneExpiredTokens = (now = Date.now()) => {
    for (const [token, expiresAt] of activeTokens.entries()) {
      if (expiresAt <= now) {
        activeTokens.delete(token);
      }
    }
  };

  const getActiveEnvPasscode = (): string | null => {
    const raw = getEnvPasscode()?.trim();
    return raw ? raw : null;
  };

  const isConfigured = (): boolean => {
    return Boolean(getActiveEnvPasscode() || claimedCredential);
  };

  const issueToken = (now = Date.now()): string => {
    pruneExpiredTokens(now);
    const token = crypto.randomBytes(32).toString('base64url');
    activeTokens.set(token, now + tokenTtlMs);
    return token;
  };

  const verifyToken = (token: string | null | undefined, now = Date.now()): boolean => {
    if (!token) return false;
    pruneExpiredTokens(now);
    const expiresAt = activeTokens.get(token);
    if (!expiresAt || expiresAt <= now) {
      activeTokens.delete(token);
      return false;
    }
    return true;
  };

  const revokeToken = (token: string | null | undefined): void => {
    if (token) {
      activeTokens.delete(token);
    }
  };

  const isRateLimited = (clientKey: string, now = Date.now()): boolean => {
    const entry = attemptBuckets.get(clientKey);
    if (!entry) return false;
    if (entry.resetAt <= now) {
      attemptBuckets.delete(clientKey);
      return false;
    }
    return entry.failures >= maxAttempts;
  };

  const recordFailure = (clientKey: string, now = Date.now()): void => {
    const entry = attemptBuckets.get(clientKey);
    if (!entry || entry.resetAt <= now) {
      attemptBuckets.set(clientKey, { failures: 1, resetAt: now + rateWindowMs });
      return;
    }
    entry.failures += 1;
  };

  const clearFailures = (clientKey: string): void => {
    attemptBuckets.delete(clientKey);
  };

  const claimInitialPasscode = (
    rawPasscode: string
  ): { ok: true; token: string } | { ok: false; status: number; error: string } => {
    if (isConfigured()) {
      return {
        ok: false,
        status: 409,
        error: 'El acceso de administrador ya está configurado. Inicia sesión con tu contraseña.',
      };
    }
    const passcode = rawPasscode.trim();
    if (passcode.length < 4 || passcode.length > 128) {
      return {
        ok: false,
        status: 400,
        error: 'La contraseña de administrador debe tener al menos 4 caracteres.',
      };
    }
    claimedCredential = hashPasscodeScrypt(passcode);
    return { ok: true, token: issueToken() };
  };

  const loginWithPasscode = (
    rawPasscode: string,
    clientKey = 'default'
  ): { ok: true; token: string } | { ok: false; status: number; error: string } => {
    if (isRateLimited(clientKey)) {
      return {
        ok: false,
        status: 429,
        error: 'Demasiados intentos fallidos. Espera unos minutos antes de volver a probar.',
      };
    }

    if (!isConfigured()) {
      return {
        ok: false,
        status: 409,
        error: 'Aún no se ha configurado la contraseña de administrador.',
      };
    }

    const passcode = rawPasscode.trim();
    const envPass = getActiveEnvPasscode();
    const matches = envPass
      ? timingSafeCompareStrings(envPass, passcode)
      : claimedCredential
        ? verifyPasscodeScrypt(passcode, claimedCredential)
        : false;

    if (!matches) {
      recordFailure(clientKey);
      return {
        ok: false,
        status: 401,
        error: 'Contraseña incorrecta. Revisa los dígitos e inténtalo de nuevo.',
      };
    }

    clearFailures(clientKey);
    return { ok: true, token: issueToken() };
  };

  return {
    isConfigured,
    claimInitialPasscode,
    loginWithPasscode,
    verifyToken,
    revokeToken,
  };
}
