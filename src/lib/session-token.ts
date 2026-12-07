export const SESSION_COOKIE = 'sing_session_user';
export const IDLE_TIMEOUT_COOKIE = 'sing_idle_timeout_enabled';
export const SESSION_IDLE_SECONDS = 600; // 10 minutos
export const SESSION_IDLE_MS = SESSION_IDLE_SECONDS * 1000;
export const SESSION_EXTENDED_SECONDS = 30 * 24 * 60 * 60; // 30 días cuando modo espera está desactivado
export const SESSION_EXTENDED_MS = SESSION_EXTENDED_SECONDS * 1000;

export interface SessionPayload {
  id: number;
  name: string;
  email: string;
  role: string;
  mustChangePassword?: boolean;
  exp: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __cisDevSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim() || process.env.APP_KEY?.trim();
  if (configured) return configured;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET o APP_KEY debe configurarse en .env para producción.');
  }

  if (!globalThis.__cisDevSessionSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    globalThis.__cisDevSessionSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return globalThis.__cisDevSessionSecret;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(getSessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(
  user: Omit<SessionPayload, 'exp'>,
  idleMs: number = SESSION_IDLE_MS
): Promise<string> {
  const payload: SessionPayload = {
    id: Number(user.id),
    name: String(user.name || ''),
    email: String(user.email || ''),
    role: String(user.role || 'usuario'),
    mustChangePassword: Boolean(user.mustChangePassword),
    exp: Date.now() + idleMs,
  };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const payloadB64 = bytesToBase64Url(payloadBytes);

  const key = await importHmacKey();
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));

  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  tokenValue?: string | null
): Promise<SessionPayload | null> {
  if (!tokenValue) return null;
  try {
    const parts = tokenValue.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, providedSigB64] = parts;
    if (!payloadB64 || !providedSigB64) return null;

    const key = await importHmacKey();
    const sigBytes = base64UrlToBytes(providedSigB64);
    const dataBytes = new TextEncoder().encode(payloadB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
      dataBytes
    );
    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(jsonStr) as SessionPayload;
    if (!parsed || !parsed.id || !parsed.exp || Date.now() > Number(parsed.exp)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function refreshSessionToken(
  session: SessionPayload,
  idleMs: number = SESSION_IDLE_MS
): Promise<string> {
  return signSessionToken(
    {
      id: session.id,
      name: session.name,
      email: session.email,
      role: session.role,
      mustChangePassword: Boolean(session.mustChangePassword),
    },
    idleMs
  );
}
