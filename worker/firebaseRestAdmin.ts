import { CourseSubject, SUBJECT_ORDER, UserRole } from '../src/types/exam';
import type { HkicoGroup } from '../src/types/knowledgeGraph';
import {
  BLUEPRINT_LIMITS,
  DEFAULT_STUDENT_PASSWORD,
  getSchoolYearStartYear,
  getSubjectByGrade,
  normalizeEmail,
  normalizePhone,
  normalizeStudentCode,
  pickDefaultAvatarId,
} from '../src/utils/accountValidation';
import {
  generateSelfRegistrationCode,
  type SelfRegistrationInput,
  validateSelfRegistrationInput,
} from '../src/utils/selfRegistration';

export interface WorkerRuntimeEnv {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_DATABASE_ID: string;
  FIREBASE_WEB_API_KEY?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  ADMIN_DEFAULT_PASSWORD?: string;
  GEMINI_API_KEY?: string;
}

export interface AuthExecutionContext {
  token: string;
  projectId: string;
  databaseId: string;
  isServiceAccount: boolean;
  webApiKey: string;
}

interface ServiceAccountJson {
  project_id?: string;
  client_email: string;
  private_key: string;
}

export interface ActorIdentity {
  uid: string;
  role: UserRole;
  accountCode: string;
  email: string;
}

export interface CreateAccountPayload {
  role: UserRole;
  accountCode: string;
  password?: string;
  fullName: string;
  contactEmail?: string;
  phone?: string;
  school?: string;
  grade?: string;
  classId?: string;
  allowedSubjects?: CourseSubject[];
  preferredSubject?: CourseSubject;
  linkedStudentUid?: string;
  linkedStudentUids?: string[];
  linkedStudentCode?: string;
  notes?: string;
}

export interface VerifiedIdToken {
  uid: string;
  email: string;
  role?: string;
  accountCode?: string;
  isAnonymous: boolean;
}

const DEFAULT_PROJECT_ID = 'jittery-torch-jbcxw';
const DEFAULT_DATABASE_ID = 'ai-studio-hkicoblocklyaren-cdfdcff4-5f23-40b4-a853-9f72bcf05b57';

// --- Base64URL & Web Crypto Helpers ---

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeJsonBase64Url(obj: unknown): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(obj)));
}

function decodeBase64UrlBytes(b64u: string): Uint8Array<ArrayBuffer> {
  const padded = b64u.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const buf = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const text = new TextDecoder().decode(decodeBase64UrlBytes(segment));
  return JSON.parse(text) as T;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// --- Service Account OAuth2 Token ---

let cachedAccessToken: { token: string; clientEmail: string; expiresAtMs: number } | null = null;

function parseServiceAccount(env: WorkerRuntimeEnv): {
  ok: true;
  sa: ServiceAccountJson;
  projectId: string;
  databaseId: string;
} | { ok: false; errorVi: string } {
  const raw = env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) {
    return {
      ok: false,
      errorVi: 'Chưa cấu hình Secret FIREBASE_SERVICE_ACCOUNT_JSON.',
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ServiceAccountJson>;
    if (!parsed.client_email || !parsed.private_key) {
      return {
        ok: false,
        errorVi: 'FIREBASE_SERVICE_ACCOUNT_JSON thiếu client_email hoặc private_key.',
      };
    }
    return {
      ok: true,
      sa: parsed as ServiceAccountJson,
      projectId: env.FIREBASE_PROJECT_ID || parsed.project_id || DEFAULT_PROJECT_ID,
      databaseId: env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID,
    };
  } catch {
    return {
      ok: false,
      errorVi: 'FIREBASE_SERVICE_ACCOUNT_JSON không đúng định dạng JSON.',
    };
  }
}

async function getGoogleAccessToken(env: WorkerRuntimeEnv): Promise<AuthExecutionContext> {
  const parsed = parseServiceAccount(env);
  if (!parsed.ok) {
    throw new Error(parsed.errorVi);
  }
  const { sa, projectId, databaseId } = parsed;
  const webApiKey = env.FIREBASE_WEB_API_KEY?.trim() || '';
  const nowMs = Date.now();
  if (
    cachedAccessToken &&
    cachedAccessToken.clientEmail === sa.client_email &&
    cachedAccessToken.expiresAtMs > nowMs + 60_000
  ) {
    return {
      token: cachedAccessToken.token,
      projectId,
      databaseId,
      isServiceAccount: true,
      webApiKey,
    };
  }

  const nowSec = Math.floor(nowMs / 1000);
  const header = encodeJsonBase64Url({ alg: 'RS256', typ: 'JWT' });
  const claim = encodeJsonBase64Url({
    iss: sa.client_email,
    scope:
      'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: nowSec,
    exp: nowSec + 3600,
  });
  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${toBase64Url(new Uint8Array(sig))}`;

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Không thể lấy Google Access Token (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const tokenData = (await resp.json()) as { access_token: string; expires_in?: number };
  cachedAccessToken = {
    token: tokenData.access_token,
    clientEmail: sa.client_email,
    expiresAtMs: nowMs + (tokenData.expires_in ?? 3600) * 1000,
  };
  return {
    token: tokenData.access_token,
    projectId,
    databaseId,
    isServiceAccount: true,
    webApiKey,
  };
}

// --- Verify Firebase Client ID Token (JWK Web Crypto) ---

const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let cachedJwks: { keys: Array<JsonWebKey & { kid?: string }>; expiresAtMs: number } | null = null;

async function getFirebaseJwks(): Promise<Array<JsonWebKey & { kid?: string }>> {
  const now = Date.now();
  if (cachedJwks && cachedJwks.expiresAtMs > now + 10_000) {
    return cachedJwks.keys;
  }
  const resp = await fetch(FIREBASE_JWKS_URL);
  if (!resp.ok) throw new Error(`JWK fetch failed (${resp.status})`);
  const cc = resp.headers.get('cache-control') || '';
  const m = /max-age=(\d+)/i.exec(cc);
  const ttlMs = m ? Math.max(60, Number(m[1])) * 1000 : 3600_000;
  const data = (await resp.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedJwks = { keys, expiresAtMs: now + ttlMs };
  return keys;
}

export async function verifyFirebaseIdToken(
  env: WorkerRuntimeEnv,
  authHeader: string | null
): Promise<VerifiedIdToken | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(parts[0]);
    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      role?: string;
      accountCode?: string;
      firebase?: { sign_in_provider?: string };
    }>(parts[1]);

    if (header.alg !== 'RS256' || !header.kid) return null;
    const jwks = await getFirebaseJwks();
    const jwk = jwks.find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigOk = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      decodeBase64UrlBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!sigOk) return null;

    const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || payload.sub.length > 128) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 30) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      role: typeof payload.role === 'string' ? payload.role : undefined,
      accountCode:
        typeof payload.accountCode === 'string' ? payload.accountCode : undefined,
      isAnonymous: payload.firebase?.sign_in_provider === 'anonymous',
    };
  } catch {
    return null;
  }
}

// --- Firestore REST v1 Helpers ---

type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields?: Record<string, FsValue> } };

function toFsValue(val: unknown): FsValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((v) => toFsValue(v)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFsValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFsFields(obj: Record<string, unknown>): Record<string, FsValue> {
  const fields: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = toFsValue(v);
  }
  return fields;
}

function fromFsValue(v: FsValue): unknown {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(fromFsValue);
  if ('mapValue' in v) return fromFsFields(v.mapValue.fields ?? {});
  return null;
}

function fromFsFields(fields: Record<string, FsValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = fromFsValue(v);
  }
  return out;
}

function fsBaseUrl(projectId: string, databaseId: string): string {
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents`;
}

function fsDocResourceName(projectId: string, databaseId: string, docPath: string): string {
  return `projects/${projectId}/databases/${databaseId}/documents/${docPath}`;
}

async function fsGetPublicDoc(
  projectId: string,
  databaseId: string,
  apiKey: string,
  docPath: string
): Promise<{ exists: boolean; data: Record<string, unknown> }> {
  const resp = await fetch(
    `${fsBaseUrl(projectId, databaseId)}/${docPath}?key=${encodeURIComponent(apiKey)}`
  );
  if (resp.status === 404 || !resp.ok) {
    return { exists: false, data: {} };
  }
  const docJson = (await resp.json()) as { fields?: Record<string, FsValue> };
  return { exists: true, data: fromFsFields(docJson.fields ?? {}) };
}

async function fsGetDoc(
  authCtx: { token: string; projectId: string; databaseId: string },
  docPath: string
): Promise<{ exists: boolean; id: string; data: Record<string, unknown> }> {
  const resp = await fetch(`${fsBaseUrl(authCtx.projectId, authCtx.databaseId)}/${docPath}`, {
    headers: { Authorization: `Bearer ${authCtx.token}` },
  });
  if (resp.status === 404) {
    return { exists: false, id: docPath.split('/').pop() ?? '', data: {} };
  }
  if (!resp.ok) {
    throw new Error(`Firestore GET ${docPath} failed (${resp.status})`);
  }
  const docJson = (await resp.json()) as {
    name?: string;
    fields?: Record<string, FsValue>;
  };
  return {
    exists: true,
    id: docJson.name?.split('/').pop() ?? docPath.split('/').pop() ?? '',
    data: fromFsFields(docJson.fields ?? {}),
  };
}

async function fsQueryEqual(
  authCtx: { token: string; projectId: string; databaseId: string },
  collectionId: string,
  filters: Array<{ field: string; value: string }>,
  limitCount = 1
): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
  const whereClause =
    filters.length === 1
      ? {
          fieldFilter: {
            field: { fieldPath: filters[0].field },
            op: 'EQUAL',
            value: { stringValue: filters[0].value },
          },
        }
      : {
          compositeFilter: {
            op: 'AND',
            filters: filters.map((f) => ({
              fieldFilter: {
                field: { fieldPath: f.field },
                op: 'EQUAL',
                value: { stringValue: f.value },
              },
            })),
          },
        };

  const resp = await fetch(
    `${fsBaseUrl(authCtx.projectId, authCtx.databaseId)}:runQuery`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authCtx.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId }],
          where: whereClause,
          limit: limitCount,
        },
      }),
    }
  );
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore runQuery ${collectionId} failed (${resp.status}): ${errText}`);
  }
  const rows = (await resp.json()) as Array<{
    document?: { name?: string; fields?: Record<string, FsValue> };
  }>;
  return rows
    .filter((r) => Boolean(r.document))
    .map((r) => ({
      id: r.document!.name?.split('/').pop() ?? '',
      data: fromFsFields(r.document!.fields ?? {}),
    }));
}

type FsWriteOp =
  | { type: 'set'; docPath: string; data: Record<string, unknown> }
  | { type: 'update'; docPath: string; data: Record<string, unknown> }
  | { type: 'delete'; docPath: string };

async function fsCommit(
  authCtx: { token: string; projectId: string; databaseId: string },
  ops: FsWriteOp[]
): Promise<void> {
  if (ops.length === 0) return;
  const writes = ops.map((op) => {
    const name = fsDocResourceName(authCtx.projectId, authCtx.databaseId, op.docPath);
    if (op.type === 'delete') {
      return { delete: name };
    }
    if (op.type === 'update') {
      return {
        update: {
          name,
          fields: toFsFields(op.data),
        },
        updateMask: {
          fieldPaths: Object.keys(op.data),
        },
      };
    }
    return {
      update: {
        name,
        fields: toFsFields(op.data),
      },
    };
  });

  const resp = await fetch(
    `https://firestore.googleapis.com/v1/projects/${authCtx.projectId}/databases/${authCtx.databaseId}/documents:commit`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authCtx.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ writes }),
    }
  );
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore commit failed (${resp.status}): ${errText.slice(0, 250)}`);
  }
}

// --- Firebase Identity Toolkit Admin REST Helpers (Service Account) ---

function authBaseUrl(projectId: string): string {
  return `https://identitytoolkit.googleapis.com/v1/projects/${projectId}`;
}

async function authLookupByEmail(
  authCtx: { token: string; projectId: string },
  email: string
): Promise<{ localId: string; email: string } | null> {
  const resp = await fetch(`${authBaseUrl(authCtx.projectId)}/accounts:lookup`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authCtx.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: [email] }),
  });
  if (!resp.ok) return null;
  const data = (await resp.json()) as {
    users?: Array<{ localId?: string; email?: string }>;
  };
  const found = data.users?.[0];
  if (!found?.localId) return null;
  return { localId: found.localId, email: found.email ?? email };
}

async function authCreateUser(
  authCtx: { token: string; projectId: string },
  params: { email: string; password: string; displayName: string }
): Promise<string> {
  const resp = await fetch(`${authBaseUrl(authCtx.projectId)}/accounts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authCtx.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      password: params.password,
      displayName: params.displayName,
      emailVerified: true,
      disabled: false,
    }),
  });
  const data = (await resp.json()) as {
    localId?: string;
    error?: { message?: string };
  };
  if (!resp.ok || !data.localId) {
    throw new Error(data.error?.message || `Auth createUser failed (${resp.status})`);
  }
  return data.localId;
}

async function authUpdateUser(
  authCtx: { token: string; projectId: string },
  params: {
    uid: string;
    password?: string;
    displayName?: string;
    disabled?: boolean;
    customClaims?: Record<string, unknown>;
  }
): Promise<void> {
  const body: Record<string, unknown> = { localId: params.uid };
  if (params.password !== undefined) body.password = params.password;
  if (params.displayName !== undefined) body.displayName = params.displayName;
  if (params.disabled !== undefined) body.disableUser = params.disabled;
  if (params.customClaims !== undefined) {
    body.customAttributes = JSON.stringify(params.customClaims);
  }

  const resp = await fetch(`${authBaseUrl(authCtx.projectId)}/accounts:update`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authCtx.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(data.error?.message || `Auth updateUser failed (${resp.status})`);
  }
}

async function authDeleteUser(
  authCtx: { token: string; projectId: string },
  uid: string
): Promise<void> {
  await fetch(`${authBaseUrl(authCtx.projectId)}/accounts:delete`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authCtx.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ localId: uid }),
  }).catch(() => {});
}

// --- Firebase Identity Toolkit Web REST Helpers (Zero-Key Fallback) ---

async function webAuthSignUp(
  apiKey: string,
  email: string,
  password: string,
  displayName: string
): Promise<{ uid: string; idToken: string }> {
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = (await resp.json()) as {
    localId?: string;
    idToken?: string;
    error?: { message?: string };
  };
  if (!resp.ok || !data.localId || !data.idToken) {
    throw new Error(data.error?.message || `AUTH_SIGNUP_${resp.status}`);
  }
  if (displayName) {
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: data.idToken,
          displayName,
          returnSecureToken: false,
        }),
      }
    ).catch(() => {});
  }
  return { uid: data.localId, idToken: data.idToken };
}

async function webAuthSignIn(
  apiKey: string,
  email: string,
  password: string
): Promise<{ uid: string; idToken: string }> {
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = (await resp.json()) as {
    localId?: string;
    idToken?: string;
    error?: { message?: string };
  };
  if (!resp.ok || !data.localId || !data.idToken) {
    throw new Error(data.error?.message || `AUTH_SIGNIN_${resp.status}`);
  }
  return { uid: data.localId, idToken: data.idToken };
}

async function webAuthDeleteSelf(apiKey: string, idToken: string): Promise<void> {
  await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  ).catch(() => {});
}

// --- Business Operations ---

export function accountCodeToAuthEmail(rawCode: string): string {
  const code = normalizeStudentCode(rawCode);
  return code ? `${code.toLowerCase()}@hkico.local` : '';
}

export function isValidAccountCode(rawCode: string): boolean {
  const code = normalizeStudentCode(rawCode);
  return /^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code);
}

function sanitizeSubjects(raw: unknown, fallbackGrade?: string): CourseSubject[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter(
      (s): s is CourseSubject =>
        typeof s === 'string' && (SUBJECT_ORDER as readonly string[]).includes(s)
    );
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  if (fallbackGrade) return [getSubjectByGrade(fallbackGrade)];
  return ['scratch', 'blockly', 'python'];
}

export async function getWorkerBackendStatus(env: WorkerRuntimeEnv) {
  const parsed = parseServiceAccount(env);
  const webApiKey = env.FIREBASE_WEB_API_KEY?.trim() || '';
  const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const databaseId = env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID;

  if (!parsed.ok) {
    return {
      adminSdkReady: Boolean(webApiKey),
      mode: webApiKey ? 'web_api' : 'unconfigured',
      errorVi: webApiKey ? null : parsed.errorVi,
      projectId,
      databaseId,
      hasSuperadmin: false,
    };
  }
  try {
    const authCtx = await getGoogleAccessToken(env);
    const admins = await fsQueryEqual(
      authCtx,
      'users',
      [{ field: 'role', value: 'superadmin' }],
      1
    );
    return {
      adminSdkReady: true,
      mode: 'service_account',
      errorVi: null,
      projectId: authCtx.projectId,
      databaseId: authCtx.databaseId,
      hasSuperadmin: admins.length > 0,
    };
  } catch (error) {
    return {
      adminSdkReady: Boolean(webApiKey),
      mode: webApiKey ? 'web_api' : 'error',
      errorVi: webApiKey
        ? null
        : error instanceof Error
        ? error.message
        : 'Lỗi kết nối Firebase Admin REST.',
      projectId,
      databaseId,
      hasSuperadmin: false,
    };
  }
}

export async function resolveLoginCodeStatus(
  env: WorkerRuntimeEnv,
  rawCode: string
): Promise<
  | {
      ok: true;
      accountCode: string;
      authEmail: string;
      exists: boolean;
      suspended: boolean;
    }
  | { ok: false; errorVi: string }
> {
  const accountCode = normalizeStudentCode(rawCode);
  if (!isValidAccountCode(accountCode)) {
    return {
      ok: false,
      errorVi: 'Mã tài khoản không hợp lệ (ví dụ: HS-001, GV-001, PH-001, ADMIN).',
    };
  }
  const authEmail = accountCodeToAuthEmail(accountCode);
  const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const databaseId = env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID;
  const webApiKey = env.FIREBASE_WEB_API_KEY?.trim() || '';
  const parsed = parseServiceAccount(env);

  if (!parsed.ok) {
    if (webApiKey) {
      const lookup = await fsGetPublicDoc(
        projectId,
        databaseId,
        webApiKey,
        `account_login_lookup/${accountCode}`
      ).catch(() => ({ exists: false, data: {} as Record<string, unknown> }));
      if (lookup.exists) {
        return {
          ok: true,
          accountCode,
          authEmail: String(lookup.data.authEmail ?? authEmail),
          exists: true,
          suspended: lookup.data.suspended === true,
        };
      }
    }
    return { ok: true, accountCode, authEmail, exists: true, suspended: false };
  }

  try {
    const authCtx = await getGoogleAccessToken(env);
    const matches = await fsQueryEqual(
      authCtx,
      'users',
      [{ field: 'accountCode', value: accountCode }],
      1
    );
    if (matches.length === 0) {
      const lookup = await fsGetDoc(authCtx, `account_login_lookup/${accountCode}`).catch(
        () => ({ exists: false, id: '', data: {} as Record<string, unknown> })
      );
      if (lookup.exists) {
        return {
          ok: true,
          accountCode,
          authEmail: String(lookup.data.authEmail ?? authEmail),
          exists: true,
          suspended: lookup.data.suspended === true,
        };
      }
      return { ok: true, accountCode, authEmail, exists: false, suspended: false };
    }
    const data = matches[0].data;
    return {
      ok: true,
      accountCode,
      authEmail: String(data.authEmail ?? authEmail),
      exists: true,
      suspended: data.status === 'suspended',
    };
  } catch {
    return { ok: true, accountCode, authEmail, exists: true, suspended: false };
  }
}

export async function bootstrapDefaultAdminIfEmpty(env: WorkerRuntimeEnv): Promise<{
  ok: boolean;
  created?: boolean;
  accountCode: string;
  defaultPassword?: string;
  errorVi?: string;
}> {
  const accountCode = 'ADMIN';
  const authEmail = accountCodeToAuthEmail(accountCode);
  const defaultPassword = env.ADMIN_DEFAULT_PASSWORD?.trim() || 'Teky@2026';
  const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const databaseId = env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID;
  const webApiKey = env.FIREBASE_WEB_API_KEY?.trim() || '';

  const parsed = parseServiceAccount(env);
  if (parsed.ok) {
    try {
      const authCtx = await getGoogleAccessToken(env);
      const admins = await fsQueryEqual(
        authCtx,
        'users',
        [{ field: 'role', value: 'superadmin' }],
        1
      );
      if (admins.length > 0) {
        return { ok: true, created: false, accountCode };
      }

      const existingAuth = await authLookupByEmail(authCtx, authEmail);
      let uid = existingAuth?.localId ?? '';
      if (uid) {
        await authUpdateUser(authCtx, {
          uid,
          password: defaultPassword,
          displayName: 'Quản trị viên Hệ thống',
          disabled: false,
          customClaims: { role: 'superadmin', accountCode },
        });
      } else {
        uid = await authCreateUser(authCtx, {
          email: authEmail,
          password: defaultPassword,
          displayName: 'Quản trị viên Hệ thống',
        });
        await authUpdateUser(authCtx, {
          uid,
          customClaims: { role: 'superadmin', accountCode },
        });
      }

      const now = new Date();
      await fsCommit(authCtx, [
        {
          type: 'set',
          docPath: 'system_meta/bootstrap',
          data: { initializedAt: now, adminUid: uid },
        },
        {
          type: 'set',
          docPath: `account_login_lookup/${accountCode}`,
          data: { authEmail, suspended: false, role: 'superadmin' },
        },
        {
          type: 'set',
          docPath: `users/${uid}`,
          data: {
            uid,
            role: 'superadmin',
            accountCode,
            studentCode: accountCode,
            authEmail,
            email: authEmail,
            contactEmail: 'nluan5517@gmail.com',
            fullName: 'Quản trị viên Hệ thống',
            phone: '',
            school: 'HKICO Arena',
            grade: '',
            classId: '',
            classCode: '',
            teacherUid: '',
            allowedSubjects: [...SUBJECT_ORDER],
            preferredSubject: 'blockly',
            avatarId: 'cat',
            status: 'active',
            createdByUid: 'system_bootstrap',
            createdAt: now,
            updatedAt: now,
          },
        },
      ]);

      return { ok: true, created: true, accountCode, defaultPassword };
    } catch (error) {
      return {
        ok: false,
        accountCode,
        errorVi: error instanceof Error ? error.message : 'Lỗi khởi tạo ADMIN.',
      };
    }
  }

  // Zero-Key Web API Mode
  if (!webApiKey) {
    return { ok: false, accountCode, errorVi: parsed.errorVi };
  }

  let uid = '';
  let idToken = '';
  try {
    const signed = await webAuthSignUp(
      webApiKey,
      authEmail,
      defaultPassword,
      'Quản trị viên Hệ thống'
    );
    uid = signed.uid;
    idToken = signed.idToken;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('OPERATION_NOT_ALLOWED')) {
      return {
        ok: false,
        accountCode,
        errorVi: 'Chưa bật Email/Password trong Firebase Authentication -> Sign-in method.',
      };
    }
    if (msg.includes('EMAIL_EXISTS')) {
      try {
        const signedIn = await webAuthSignIn(webApiKey, authEmail, defaultPassword);
        uid = signedIn.uid;
        idToken = signedIn.idToken;
      } catch {
        return {
          ok: true,
          created: false,
          accountCode,
        };
      }
    } else {
      return {
        ok: false,
        accountCode,
        errorVi: msg || 'Không thể khởi tạo tài khoản ADMIN.',
      };
    }
  }

  const userCtx = { token: idToken, projectId, databaseId };
  try {
    const bootSnap = await fsGetDoc(userCtx, 'system_meta/bootstrap');
    if (bootSnap.exists) {
      return { ok: true, created: false, accountCode };
    }
    const now = new Date();
    await fsCommit(userCtx, [
      {
        type: 'set',
        docPath: 'system_meta/bootstrap',
        data: { initializedAt: now, adminUid: uid },
      },
      {
        type: 'set',
        docPath: `account_login_lookup/${accountCode}`,
        data: { authEmail, suspended: false, role: 'superadmin' },
      },
      {
        type: 'set',
        docPath: `users/${uid}`,
        data: {
          uid,
          role: 'superadmin',
          accountCode,
          studentCode: accountCode,
          authEmail,
          email: authEmail,
          contactEmail: 'nluan5517@gmail.com',
          fullName: 'Quản trị viên Hệ thống',
          phone: '',
          school: 'HKICO Arena',
          grade: '',
          classId: '',
          classCode: '',
          teacherUid: '',
          allowedSubjects: [...SUBJECT_ORDER],
          preferredSubject: 'blockly',
          avatarId: 'cat',
          status: 'active',
          createdByUid: 'system_bootstrap',
          createdAt: now,
          updatedAt: now,
        },
      },
    ]);
    return { ok: true, created: true, accountCode, defaultPassword };
  } catch (error) {
    return {
      ok: false,
      accountCode,
      errorVi:
        error instanceof Error
          ? `Lỗi ghi hồ sơ ADMIN lên Firestore: ${error.message}`
          : 'Lỗi ghi hồ sơ ADMIN lên Firestore.',
    };
  }
}

export async function resolveActorFromAuthHeader(
  env: WorkerRuntimeEnv,
  authHeader: string | null
): Promise<
  | {
      ok: true;
      actor: ActorIdentity;
      authCtx: AuthExecutionContext;
      profile: Record<string, unknown>;
    }
  | {
      ok: false;
      status: number;
      reason?: 'missing' | 'suspended' | 'unauthorized' | 'unavailable';
      errorVi: string;
    }
> {
  const decoded = await verifyFirebaseIdToken(env, authHeader);
  if (!decoded || decoded.isAnonymous) {
    return {
      ok: false,
      status: 401,
      reason: 'unauthorized',
      errorVi: 'Phiên đăng nhập không hợp lệ.',
    };
  }

  const bearerToken = authHeader!.slice('Bearer '.length).trim();
  const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const databaseId = env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID;
  const webApiKey = env.FIREBASE_WEB_API_KEY?.trim() || '';

  let authCtx: AuthExecutionContext;
  const parsed = parseServiceAccount(env);
  if (parsed.ok) {
    try {
      authCtx = await getGoogleAccessToken(env);
    } catch (error) {
      if (!webApiKey) {
        return {
          ok: false,
          status: 503,
          errorVi: error instanceof Error ? error.message : 'Lỗi Service Account.',
        };
      }
      authCtx = {
        token: bearerToken,
        projectId,
        databaseId,
        isServiceAccount: false,
        webApiKey,
      };
    }
  } else {
    if (!webApiKey) {
      return { ok: false, status: 503, errorVi: parsed.errorVi };
    }
    authCtx = {
      token: bearerToken,
      projectId,
      databaseId,
      isServiceAccount: false,
      webApiKey,
    };
  }

  try {
    let canonicalUid = decoded.uid;
    const linkDoc = await fsGetDoc(authCtx, `auth_links/${decoded.uid}`).catch(() => ({
      exists: false,
      id: '',
      data: {} as Record<string, unknown>,
    }));
    if (linkDoc.exists && typeof linkDoc.data.profileUid === 'string' && linkDoc.data.profileUid) {
      canonicalUid = linkDoc.data.profileUid;
    }
    const userDoc = await fsGetDoc(authCtx, `users/${canonicalUid}`);
    if (!userDoc.exists) {
      return {
        ok: false,
        status: 403,
        reason: 'missing',
        errorVi: 'Tài khoản chưa có hồ sơ trên hệ thống.',
      };
    }
    const data = userDoc.data;
    if (data.status === 'suspended') {
      return {
        ok: false,
        status: 403,
        reason: 'suspended',
        errorVi: 'Tài khoản đang bị tạm khóa.',
      };
    }
    const role = (
      data.role === 'superadmin' ||
      data.role === 'teacher' ||
      data.role === 'parent' ||
      data.role === 'student'
        ? data.role
        : 'student'
    ) as UserRole;
    const accountCode = normalizeStudentCode(
      String(data.accountCode ?? data.studentCode ?? decoded.accountCode ?? '')
    );
    return {
      ok: true,
      actor: {
        uid: canonicalUid,
        role,
        accountCode,
        email: String(data.authEmail ?? decoded.email ?? ''),
      },
      authCtx,
      profile: data,
    };
  } catch (error) {
    return {
      ok: false,
      status: 500,
      reason: 'unavailable',
      errorVi: error instanceof Error ? error.message : 'Lỗi xác thực tài khoản.',
    };
  }
}

export async function createUnifiedAccount(
  authCtx: AuthExecutionContext,
  actor: ActorIdentity,
  raw: CreateAccountPayload
): Promise<
  | { ok: true; uid: string; accountCode: string; password: string; role: UserRole }
  | { ok: false; status: number; errorVi: string }
> {
  const targetRole: UserRole =
    raw.role === 'superadmin' ||
    raw.role === 'teacher' ||
    raw.role === 'parent' ||
    raw.role === 'student'
      ? raw.role
      : 'student';

  if (actor.role === 'student' || actor.role === 'parent') {
    return { ok: false, status: 403, errorVi: 'Không có quyền tạo tài khoản.' };
  }
  if (actor.role === 'teacher' && targetRole !== 'student' && targetRole !== 'parent') {
    return {
      ok: false,
      status: 403,
      errorVi: 'Giáo viên chỉ được tạo tài khoản Học sinh hoặc Phụ huynh.',
    };
  }

  const accountCode = normalizeStudentCode(raw.accountCode || '');
  if (!isValidAccountCode(accountCode)) {
    return {
      ok: false,
      status: 400,
      errorVi: 'Mã tài khoản phải từ 3–32 ký tự chữ/số (ví dụ: HS-001, GV-001).',
    };
  }

  const fullName = String(raw.fullName ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  if (fullName.length < 2) {
    return { ok: false, status: 400, errorVi: 'Họ và tên cần tối thiểu 2 ký tự.' };
  }

  const password = String(raw.password ?? '').trim() || DEFAULT_STUDENT_PASSWORD;
  if (password.length < 6 || password.length > 64) {
    return { ok: false, status: 400, errorVi: 'Mật khẩu phải từ 6 đến 64 ký tự.' };
  }

  const authEmail = accountCodeToAuthEmail(accountCode);
  const contactEmail = normalizeEmail(raw.contactEmail);
  const phone = normalizePhone(raw.phone);
  const school = String(raw.school ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  const notes = String(raw.notes ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.notesMaxLength);
  const grade =
    targetRole === 'student'
      ? String(raw.grade ?? 'Lớp 5').trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength)
      : '';

  if (authCtx.isServiceAccount) {
    const dupUsers = await fsQueryEqual(
      authCtx,
      'users',
      [{ field: 'accountCode', value: accountCode }],
      1
    );
    if (dupUsers.length > 0) {
      return {
        ok: false,
        status: 409,
        errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trên hệ thống.`,
      };
    }
    const existingAuth = await authLookupByEmail(authCtx, authEmail);
    if (existingAuth) {
      return {
        ok: false,
        status: 409,
        errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trong Firebase Auth.`,
      };
    }
  } else {
    if (actor.role === 'superadmin') {
      const dupUsers = await fsQueryEqual(
        authCtx,
        'users',
        [{ field: 'accountCode', value: accountCode }],
        1
      ).catch(() => []);
      if (dupUsers.length > 0) {
        return {
          ok: false,
          status: 409,
          errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trên hệ thống.`,
        };
      }
    } else {
      const existingLookup = await fsGetDoc(
        authCtx,
        `account_login_lookup/${accountCode}`
      ).catch(() => ({ exists: false, id: '', data: {} as Record<string, unknown> }));
      if (existingLookup.exists) {
        return {
          ok: false,
          status: 409,
          errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trên hệ thống.`,
        };
      }
    }
  }

  let classId = String(raw.classId ?? '').trim();
  let classCode = '';
  let teacherUid = actor.role === 'teacher' ? actor.uid : '';
  let classSubject: CourseSubject | null = null;

  if (classId) {
    const clsDoc = await fsGetDoc(authCtx, `classes/${classId}`);
    if (!clsDoc.exists) {
      return { ok: false, status: 404, errorVi: 'Không tìm thấy lớp học được chọn.' };
    }
    const clsTeacherUid = String(
      clsDoc.data.teacherUid ?? clsDoc.data.teacherId ?? clsDoc.data.createdByUid ?? ''
    );
    if (actor.role === 'teacher' && clsTeacherUid !== actor.uid) {
      return { ok: false, status: 403, errorVi: 'Bạn không phụ trách lớp học này.' };
    }
    classCode = String(clsDoc.data.classCode ?? '');
    teacherUid = clsTeacherUid || teacherUid;
    if (
      clsDoc.data.subject === 'scratch' ||
      clsDoc.data.subject === 'blockly' ||
      clsDoc.data.subject === 'python'
    ) {
      classSubject = clsDoc.data.subject;
    }
  } else if (targetRole !== 'student') {
    classId = '';
  }

  let linkedStudentUid = String(raw.linkedStudentUid ?? '').trim();
  const rawLinkedUids = Array.isArray(raw.linkedStudentUids)
    ? Array.from(
        new Set(
          raw.linkedStudentUids
            .map((x) => String(x ?? '').trim())
            .filter(Boolean)
        )
      ).slice(0, 10)
    : [];
  if (!linkedStudentUid && rawLinkedUids.length > 0) {
    linkedStudentUid = rawLinkedUids[0];
  }
  const linkedStudentUids: string[] = [];
  let linkedStudentCode = normalizeStudentCode(raw.linkedStudentCode ?? '');
  let parentGrade = '';
  let parentAllowedSubjects: CourseSubject[] = ['scratch', 'blockly', 'python'];
  let parentClassId = '';
  let parentClassCode = '';
  let parentTeacherUid = teacherUid;

  if (targetRole === 'parent') {
    const candidateUids = Array.from(
      new Set([linkedStudentUid, ...rawLinkedUids].filter(Boolean))
    ).slice(0, 10);
    let primaryStudentData: Record<string, unknown> | null = null;
    const collectedSubjects = new Set<CourseSubject>();

    if (candidateUids.length > 0) {
      for (const sUid of candidateUids) {
        const sDoc = await fsGetDoc(authCtx, `users/${sUid}`);
        if (!sDoc.exists || sDoc.data.role !== 'student') continue;
        const stTeacherUid = String(sDoc.data.teacherUid ?? '');
        if (
          actor.role === 'teacher' &&
          stTeacherUid !== actor.uid &&
          sDoc.data.createdByUid !== actor.uid
        ) {
          return {
            ok: false,
            status: 403,
            errorVi: 'Bạn chỉ có thể tạo tài khoản Phụ huynh cho học sinh thuộc lớp mình.',
          };
        }
        linkedStudentUids.push(sUid);
        if (!primaryStudentData) {
          primaryStudentData = sDoc.data;
          linkedStudentUid = sUid;
        }
        if (Array.isArray(sDoc.data.allowedSubjects)) {
          for (const sub of sanitizeSubjects(sDoc.data.allowedSubjects)) {
            collectedSubjects.add(sub);
          }
        }
      }
    } else if (linkedStudentCode) {
      const found = await fsQueryEqual(
        authCtx,
        'users',
        [
          { field: 'accountCode', value: linkedStudentCode },
          { field: 'role', value: 'student' },
        ],
        1
      );
      if (found.length > 0) {
        linkedStudentUid = found[0].id;
        primaryStudentData = found[0].data;
        const stTeacherUid = String(primaryStudentData.teacherUid ?? '');
        if (
          actor.role === 'teacher' &&
          stTeacherUid !== actor.uid &&
          primaryStudentData.createdByUid !== actor.uid
        ) {
          return {
            ok: false,
            status: 403,
            errorVi: 'Bạn chỉ có thể tạo tài khoản Phụ huynh cho học sinh thuộc lớp mình.',
          };
        }
        linkedStudentUids.push(linkedStudentUid);
        if (Array.isArray(primaryStudentData.allowedSubjects)) {
          for (const sub of sanitizeSubjects(primaryStudentData.allowedSubjects)) {
            collectedSubjects.add(sub);
          }
        }
      }
    }
    if (!primaryStudentData || primaryStudentData.role !== 'student') {
      return {
        ok: false,
        status: 400,
        errorVi: 'Cần chọn hoặc nhập đúng Mã học sinh để gắn Phụ huynh.',
      };
    }
    linkedStudentCode = normalizeStudentCode(
      String(primaryStudentData.accountCode ?? primaryStudentData.studentCode ?? '')
    );
    parentGrade = String(primaryStudentData.grade ?? '');
    parentClassId = String(primaryStudentData.classId ?? '');
    parentClassCode = String(primaryStudentData.classCode ?? '');
    parentTeacherUid = String(primaryStudentData.teacherUid ?? '') || parentTeacherUid;
    if (collectedSubjects.size > 0) {
      parentAllowedSubjects = Array.from(collectedSubjects);
    }
  }

  const allowedSubjects =
    targetRole === 'superadmin'
      ? [...SUBJECT_ORDER]
      : targetRole === 'parent'
      ? parentAllowedSubjects
      : classSubject
      ? [classSubject]
      : sanitizeSubjects(raw.allowedSubjects, grade);
  const preferredSubject: CourseSubject =
    raw.preferredSubject && allowedSubjects.includes(raw.preferredSubject)
      ? raw.preferredSubject
      : allowedSubjects[0] ?? 'blockly';
  const avatarId = pickDefaultAvatarId(accountCode);
  const gradeBaseYear = getSchoolYearStartYear();
  const now = new Date();

  let createdUid = '';
  let createdUserIdToken = '';
  let effectiveAuthEmail = authEmail;
  let effectiveAuthVersion = 1;
  try {
    if (authCtx.isServiceAccount) {
      createdUid = await authCreateUser(authCtx, {
        email: effectiveAuthEmail,
        password,
        displayName: fullName,
      });
      await authUpdateUser(authCtx, {
        uid: createdUid,
        customClaims: {
          role: targetRole,
          accountCode,
          classId: targetRole === 'parent' ? parentClassId : classId,
          linkedStudentUid: targetRole === 'parent' ? linkedStudentUid : '',
        },
      });
    } else {
      const baseLocal = accountCode.toLowerCase();
      const candidates = [
        { email: `${baseLocal}@hkico.local`, version: 1 },
        { email: `${baseLocal}.v2@hkico.local`, version: 2 },
        { email: `${baseLocal}.v3@hkico.local`, version: 3 },
        { email: `${baseLocal}.v4@hkico.local`, version: 4 },
        { email: `${baseLocal}.v5@hkico.local`, version: 5 },
        {
          email: `${baseLocal}.${Date.now().toString(36)}@hkico.local`,
          version: Math.floor(Date.now() / 1000),
        },
      ];
      let lastSignUpErr: unknown = null;
      for (const candidate of candidates) {
        try {
          const signed = await webAuthSignUp(
            authCtx.webApiKey,
            candidate.email,
            password,
            fullName
          );
          createdUid = signed.uid;
          createdUserIdToken = signed.idToken;
          effectiveAuthEmail = candidate.email;
          effectiveAuthVersion = candidate.version;
          lastSignUpErr = null;
          break;
        } catch (err) {
          lastSignUpErr = err;
          const errMsg = err instanceof Error ? err.message : String(err);
          if (!errMsg.includes('EMAIL_EXISTS')) {
            throw err;
          }
        }
      }
      if (!createdUid && lastSignUpErr) {
        throw lastSignUpErr;
      }
    }

    const ops: FsWriteOp[] = [
      {
        type: 'set',
        docPath: `account_login_lookup/${accountCode}`,
        data: {
          authEmail: effectiveAuthEmail,
          suspended: false,
          role: targetRole,
          ownerUid: createdUid,
        },
      },
      {
        type: 'set',
        docPath: `users/${createdUid}`,
        data: {
          uid: createdUid,
          role: targetRole,
          accountCode,
          studentCode: accountCode,
          authEmail: effectiveAuthEmail,
          email: effectiveAuthEmail,
          authVersion: effectiveAuthVersion,
          contactEmail,
          fullName,
          phone,
          school,
          grade: targetRole === 'parent' ? parentGrade : grade,
          gradeBaseYear,
          classId: targetRole === 'parent' ? parentClassId : classId,
          classCode: targetRole === 'parent' ? parentClassCode : classCode,
          teacherUid: targetRole === 'parent' ? parentTeacherUid : teacherUid,
          allowedSubjects,
          preferredSubject,
          linkedStudentUid: targetRole === 'parent' ? linkedStudentUid : '',
          linkedStudentUids: targetRole === 'parent' ? linkedStudentUids : [],
          linkedStudentCode: targetRole === 'parent' ? linkedStudentCode : '',
          notes,
          avatarId,
          status: 'active',
          createdByUid: actor.uid,
          createdAt: now,
          updatedAt: now,
        },
      },
    ];

    if (targetRole === 'student' && classId) {
      ops.push({
        type: 'set',
        docPath: `classes/${classId}/members/${createdUid}`,
        data: {
          uid: createdUid,
          accountId: createdUid,
          accountCode,
          studentCode: accountCode,
          fullName,
          school,
          grade,
          gradeBaseYear,
          avatarId,
          classId,
          classCode,
          joinedAt: now,
        },
      });
    }

    await fsCommit(authCtx, ops);
    return {
      ok: true,
      uid: createdUid,
      accountCode,
      password,
      role: targetRole,
    };
  } catch (error) {
    if (createdUid) {
      if (authCtx.isServiceAccount) {
        await authDeleteUser(authCtx, createdUid);
      } else if (createdUserIdToken) {
        await webAuthDeleteSelf(authCtx.webApiKey, createdUserIdToken);
      }
    }
    const msg = error instanceof Error ? error.message : '';
    if (msg.includes('EMAIL_EXISTS')) {
      return {
        ok: false,
        status: 409,
        errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trên hệ thống.`,
      };
    }
    return {
      ok: false,
      status: 500,
      errorVi: msg
        ? `Không thể tạo tài khoản "${accountCode}": ${msg}`
        : `Không thể tạo tài khoản "${accountCode}".`,
    };
  }
}

export async function updateUnifiedAccount(
  authCtx: AuthExecutionContext,
  actor: ActorIdentity,
  targetUid: string,
  patch: {
    fullName?: string;
    contactEmail?: string;
    phone?: string;
    school?: string;
    grade?: string;
    classId?: string;
    allowedSubjects?: CourseSubject[];
    preferredSubject?: CourseSubject;
    status?: 'active' | 'suspended';
    linkedStudentUid?: string;
    linkedStudentUids?: string[];
    notes?: string;
  }
): Promise<{ ok: true } | { ok: false; status: number; errorVi: string }> {
  if (actor.role === 'student' || actor.role === 'parent') {
    return { ok: false, status: 403, errorVi: 'Không đủ quyền cập nhật tài khoản.' };
  }
  const targetDoc = await fsGetDoc(authCtx, `users/${targetUid}`);
  if (!targetDoc.exists) {
    return { ok: false, status: 404, errorVi: 'Không tìm thấy tài khoản.' };
  }
  const existing = targetDoc.data;
  const targetRole = String(existing.role ?? 'student') as UserRole;
  const targetOwner = String(existing.teacherUid ?? existing.createdByUid ?? '');

  if (
    actor.role === 'teacher' &&
    (targetRole === 'teacher' || targetRole === 'superadmin' || targetOwner !== actor.uid)
  ) {
    return {
      ok: false,
      status: 403,
      errorVi: 'Giáo viên chỉ được cập nhật học sinh hoặc phụ huynh thuộc lớp mình.',
    };
  }

  const now = new Date();
  const updates: Record<string, unknown> = { updatedAt: now };
  const nextFullName =
    typeof patch.fullName === 'string' && patch.fullName.trim().length >= 2
      ? patch.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength)
      : String(existing.fullName ?? '');
  if (typeof patch.fullName === 'string') updates.fullName = nextFullName;
  if (typeof patch.contactEmail === 'string') {
    updates.contactEmail = normalizeEmail(patch.contactEmail);
  }
  if (typeof patch.phone === 'string') updates.phone = normalizePhone(patch.phone);
  if (typeof patch.school === 'string') {
    updates.school = patch.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  }
  if (typeof patch.grade === 'string') {
    updates.grade = patch.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength);
  }
  if (typeof patch.notes === 'string') {
    updates.notes = patch.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength);
  }

  const nextStatus =
    patch.status === 'suspended' || patch.status === 'active'
      ? patch.status
      : ((existing.status as 'active' | 'suspended') ?? 'active');
  if (patch.status) {
    if (targetUid === actor.uid && nextStatus === 'suspended') {
      return { ok: false, status: 400, errorVi: 'Không thể tự khóa tài khoản đang đăng nhập.' };
    }
    updates.status = nextStatus;
  }

  if (Array.isArray(patch.allowedSubjects) && targetRole !== 'superadmin') {
    const cleanSubs = sanitizeSubjects(patch.allowedSubjects);
    updates.allowedSubjects = cleanSubs;
    if (!cleanSubs.includes((patch.preferredSubject ?? existing.preferredSubject) as CourseSubject)) {
      updates.preferredSubject = cleanSubs[0];
    }
  }
  if (patch.preferredSubject) updates.preferredSubject = patch.preferredSubject;

  const prevClassId = String(existing.classId ?? '');
  let nextClassId = prevClassId;
  let nextClassCode = String(existing.classCode ?? '');

  if (typeof patch.classId === 'string' && targetRole === 'student') {
    nextClassId = patch.classId.trim();
    if (nextClassId) {
      const clsDoc = await fsGetDoc(authCtx, `classes/${nextClassId}`);
      if (!clsDoc.exists) {
        return { ok: false, status: 404, errorVi: 'Lớp học đích không tồn tại.' };
      }
      const clsTeacherUid = String(clsDoc.data.teacherUid ?? clsDoc.data.teacherId ?? '');
      if (actor.role === 'teacher' && clsTeacherUid !== actor.uid) {
        return { ok: false, status: 403, errorVi: 'Bạn không phụ trách lớp học đích.' };
      }
      nextClassCode = String(clsDoc.data.classCode ?? '');
      if (clsTeacherUid) updates.teacherUid = clsTeacherUid;
      if (
        clsDoc.data.subject === 'scratch' ||
        clsDoc.data.subject === 'blockly' ||
        clsDoc.data.subject === 'python'
      ) {
        updates.allowedSubjects = [clsDoc.data.subject];
        updates.preferredSubject = clsDoc.data.subject;
      }
    } else {
      nextClassCode = '';
    }
    updates.classId = nextClassId;
    updates.classCode = nextClassCode;
  }

  let nextLinkedStudentUid = String(existing.linkedStudentUid ?? '');
  let linkedChanged = false;
  if (
    targetRole === 'parent' &&
    (Array.isArray(patch.linkedStudentUids) || typeof patch.linkedStudentUid === 'string')
  ) {
    const rawList: string[] = [];
    if (Array.isArray(patch.linkedStudentUids)) {
      for (const item of patch.linkedStudentUids) {
        const clean = String(item ?? '').trim();
        if (clean) rawList.push(clean);
      }
    }
    if (typeof patch.linkedStudentUid === 'string' && patch.linkedStudentUid.trim()) {
      rawList.unshift(patch.linkedStudentUid.trim());
    }
    const uniqueCandidateUids = Array.from(new Set(rawList)).slice(0, 10);
    const verifiedUids: string[] = [];
    let primaryStudentData: Record<string, unknown> | null = null;
    for (const sUid of uniqueCandidateUids) {
      const sDoc = await fsGetDoc(authCtx, `users/${sUid}`);
      if (!sDoc.exists || sDoc.data.role !== 'student') continue;
      const stTeacherUid = String(sDoc.data.teacherUid ?? '');
      if (
        actor.role === 'teacher' &&
        stTeacherUid !== actor.uid &&
        sDoc.data.createdByUid !== actor.uid
      ) {
        return {
          ok: false,
          status: 403,
          errorVi: 'Giáo viên chỉ có thể gắn học sinh thuộc lớp mình cho phụ huynh.',
        };
      }
      verifiedUids.push(sUid);
      if (!primaryStudentData) primaryStudentData = sDoc.data;
    }
    if (verifiedUids.length === 0) {
      return {
        ok: false,
        status: 400,
        errorVi: 'Tài khoản Phụ huynh cần gắn ít nhất 1 học sinh hợp lệ.',
      };
    }
    nextLinkedStudentUid = verifiedUids[0];
    linkedChanged = true;
    updates.linkedStudentUids = verifiedUids;
    updates.linkedStudentUid = nextLinkedStudentUid;
    updates.linkedStudentCode = normalizeStudentCode(
      String(primaryStudentData?.accountCode ?? primaryStudentData?.studentCode ?? '')
    );
    updates.linkedStudentName = String(
      primaryStudentData?.fullName ?? primaryStudentData?.displayName ?? ''
    );
    if (primaryStudentData?.classId) {
      nextClassId = String(primaryStudentData.classId);
      nextClassCode = String(primaryStudentData.classCode ?? '');
      updates.classId = nextClassId;
      updates.classCode = nextClassCode;
    }
  }

  const ops: FsWriteOp[] = [{ type: 'update', docPath: `users/${targetUid}`, data: updates }];
  const existingCode = normalizeStudentCode(
    String(existing.accountCode ?? existing.teacherCode ?? existing.studentCode ?? '')
  );
  if (patch.status && existingCode) {
    ops.push({
      type: 'set',
      docPath: `account_login_lookup/${existingCode}`,
      data: {
        authEmail: String(existing.authEmail ?? accountCodeToAuthEmail(existingCode)),
        suspended: nextStatus === 'suspended',
        role: targetRole,
      },
    });
  }
  if (targetRole === 'student' && prevClassId !== nextClassId) {
    if (prevClassId) {
      ops.push({ type: 'delete', docPath: `classes/${prevClassId}/members/${targetUid}` });
    }
    if (nextClassId) {
      ops.push({
        type: 'set',
        docPath: `classes/${nextClassId}/members/${targetUid}`,
        data: {
          uid: targetUid,
          accountId: targetUid,
          accountCode: String(existing.accountCode ?? ''),
          studentCode: String(existing.accountCode ?? ''),
          fullName: nextFullName,
          school: String(updates.school ?? existing.school ?? ''),
          grade: String(updates.grade ?? existing.grade ?? ''),
          gradeBaseYear: Number(existing.gradeBaseYear ?? getSchoolYearStartYear()),
          avatarId: String(existing.avatarId ?? 'cat'),
          classId: nextClassId,
          classCode: nextClassCode,
          joinedAt: now,
        },
      });
    }
  } else if (targetRole === 'student' && nextClassId) {
    ops.push({
      type: 'update',
      docPath: `classes/${nextClassId}/members/${targetUid}`,
      data: {
        fullName: nextFullName,
        school: String(updates.school ?? existing.school ?? ''),
        grade: String(updates.grade ?? existing.grade ?? ''),
      },
    });
  }

  await fsCommit(authCtx, ops);
  if (authCtx.isServiceAccount) {
    await authUpdateUser(authCtx, {
      uid: targetUid,
      displayName: nextFullName,
      disabled: nextStatus === 'suspended',
      ...(prevClassId !== nextClassId || linkedChanged
        ? {
            customClaims: {
              role: targetRole,
              accountCode: String(existing.accountCode ?? ''),
              classId: nextClassId,
              linkedStudentUid: nextLinkedStudentUid,
            },
          }
        : {}),
    });
  }

  return { ok: true };
}

export async function resetUnifiedAccountPassword(
  authCtx: AuthExecutionContext,
  actor: ActorIdentity,
  targetUid: string,
  rawPassword: string
): Promise<{ ok: true } | { ok: false; status: number; errorVi: string }> {
  const password = String(rawPassword ?? '').trim();
  if (password.length < 6 || password.length > 64) {
    return { ok: false, status: 400, errorVi: 'Mật khẩu mới phải từ 6 đến 64 ký tự.' };
  }

  const targetDoc = await fsGetDoc(authCtx, `users/${targetUid}`);
  if (!targetDoc.exists) {
    return { ok: false, status: 404, errorVi: 'Không tìm thấy tài khoản.' };
  }
  const existing = targetDoc.data;
  const targetRole = String(existing.role ?? 'student') as UserRole;
  const ownerUid = String(existing.teacherUid ?? existing.createdByUid ?? '');

  if (actor.uid !== targetUid) {
    if (actor.role === 'student' || actor.role === 'parent') {
      return { ok: false, status: 403, errorVi: 'Bạn chỉ có thể đổi mật khẩu của chính mình.' };
    }
    if (
      actor.role === 'teacher' &&
      (targetRole === 'teacher' || targetRole === 'superadmin' || ownerUid !== actor.uid)
    ) {
      return {
        ok: false,
        status: 403,
        errorVi: 'Giáo viên chỉ được đặt lại mật khẩu cho học sinh hoặc phụ huynh của lớp mình.',
      };
    }
  }

  if (authCtx.isServiceAccount) {
    const targetAuthUid = String(existing.activeAuthUid ?? targetUid);
    await authUpdateUser(authCtx, { uid: targetAuthUid, password });
    await fsCommit(authCtx, [
      { type: 'update', docPath: `users/${targetUid}`, data: { updatedAt: new Date() } },
    ]);
    return { ok: true };
  }

  // Zero-Key Web API Mode: create a fresh credential alias linked to the canonical profile UID
  const rawCode = String(
    existing.accountCode ?? existing.teacherCode ?? existing.studentCode ?? ''
  ).trim();
  const accountCode =
    normalizeStudentCode(rawCode) ||
    normalizeStudentCode(
      `${targetRole === 'teacher' ? 'GV' : targetRole === 'parent' ? 'PH' : 'HS'}-${targetUid.slice(
        0,
        6
      )}`
    );

  const displayName = String(existing.fullName ?? existing.displayName ?? accountCode);
  let nextVersion =
    typeof existing.authVersion === 'number' && Number.isFinite(existing.authVersion)
      ? Math.max(1, Math.floor(existing.authVersion)) + 1
      : 2;

  let newAuthUid = '';
  let newAuthIdToken = '';
  let nextAuthEmail = '';
  let lastErrorMsg = '';

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidateVersion = attempt < 6 ? nextVersion + attempt : Math.floor(Date.now() / 1000) + attempt;
    const candidateEmail = `${accountCode.toLowerCase()}.v${candidateVersion}@hkico.local`;
    try {
      const signed = await webAuthSignUp(
        authCtx.webApiKey,
        candidateEmail,
        password,
        displayName
      );
      newAuthUid = signed.uid;
      newAuthIdToken = signed.idToken;
      nextAuthEmail = candidateEmail;
      nextVersion = candidateVersion;
      break;
    } catch (err) {
      lastErrorMsg = err instanceof Error ? err.message : String(err);
      if (!lastErrorMsg.includes('EMAIL_EXISTS')) {
        return {
          ok: false,
          status: 500,
          errorVi: `Không thể đặt lại mật khẩu: ${lastErrorMsg}`,
        };
      }
    }
  }

  if (!newAuthUid || !nextAuthEmail) {
    return {
      ok: false,
      status: 500,
      errorVi: lastErrorMsg || 'Không thể cấp phiên đăng nhập mới cho mật khẩu này.',
    };
  }

  const now = new Date();
  try {
    await fsCommit(authCtx, [
      {
        type: 'set',
        docPath: `auth_links/${newAuthUid}`,
        data: {
          profileUid: targetUid,
          accountCode,
          role: targetRole,
          updatedAt: now,
        },
      },
      {
        type: 'set',
        docPath: `account_login_lookup/${accountCode}`,
        data: {
          authEmail: nextAuthEmail,
          suspended: existing.status === 'suspended',
          role: targetRole,
        },
      },
      {
        type: 'update',
        docPath: `users/${targetUid}`,
        data: {
          accountCode,
          studentCode: accountCode,
          authEmail: nextAuthEmail,
          email: nextAuthEmail,
          authVersion: nextVersion,
          activeAuthUid: newAuthUid,
          updatedAt: now,
        },
      },
    ]);
    return { ok: true };
  } catch (error) {
    if (newAuthIdToken) {
      await webAuthDeleteSelf(authCtx.webApiKey, newAuthIdToken);
    }
    return {
      ok: false,
      status: 500,
      errorVi:
        error instanceof Error
          ? `Không thể cập nhật mật khẩu lên Firestore: ${error.message}`
          : 'Không thể cập nhật mật khẩu lên Firestore.',
    };
  }
}

export async function deleteUnifiedAccount(
  authCtx: AuthExecutionContext,
  actor: ActorIdentity,
  targetUid: string
): Promise<{ ok: true } | { ok: false; status: number; errorVi: string }> {
  if (targetUid === actor.uid) {
    return { ok: false, status: 400, errorVi: 'Không thể tự xóa tài khoản đang đăng nhập.' };
  }
  if (actor.role === 'student' || actor.role === 'parent') {
    return { ok: false, status: 403, errorVi: 'Không có quyền xóa tài khoản.' };
  }

  const targetDoc = await fsGetDoc(authCtx, `users/${targetUid}`);
  if (!targetDoc.exists) {
    return { ok: false, status: 404, errorVi: 'Tài khoản không tồn tại.' };
  }
  const targetRole = String(targetDoc.data.role ?? 'student');
  const ownerUid = String(targetDoc.data.teacherUid ?? targetDoc.data.createdByUid ?? '');
  if (
    actor.role === 'teacher' &&
    (targetRole === 'teacher' || targetRole === 'superadmin' || ownerUid !== actor.uid)
  ) {
    return {
      ok: false,
      status: 403,
      errorVi: 'Giáo viên chỉ có thể xóa học sinh hoặc phụ huynh thuộc lớp mình.',
    };
  }

  const classId = String(targetDoc.data.classId ?? '');
  const accountCode = normalizeStudentCode(
    String(
      targetDoc.data.accountCode ??
        targetDoc.data.teacherCode ??
        targetDoc.data.studentCode ??
        ''
    )
  );
  const activeAuthUid = String(targetDoc.data.activeAuthUid ?? '').trim();
  const ops: FsWriteOp[] = [{ type: 'delete', docPath: `users/${targetUid}` }];
  if (classId && targetRole === 'student') {
    ops.push({ type: 'delete', docPath: `classes/${classId}/members/${targetUid}` });
  }
  if (accountCode) {
    ops.push({ type: 'delete', docPath: `account_login_lookup/${accountCode}` });
  }
  if (activeAuthUid && actor.role === 'superadmin') {
    ops.push({ type: 'delete', docPath: `auth_links/${activeAuthUid}` });
  }
  await fsCommit(authCtx, ops);
  if (authCtx.isServiceAccount) {
    await authDeleteUser(authCtx, targetUid);
  }
  return { ok: true };
}

export async function registerSelfAccount(
  env: WorkerRuntimeEnv,
  raw: SelfRegistrationInput
): Promise<
  | {
      ok: true;
      uid: string;
      accountCode: string;
      role: 'student' | 'parent';
      hkicoGroup: HkicoGroup | null;
      preferredSubject: CourseSubject;
      linkedStudentCode?: string;
    }
  | { ok: false; status: number; errorVi: string }
> {
  const validated = validateSelfRegistrationInput(raw);
  if (!validated.ok) {
    return { ok: false, status: 400, errorVi: validated.errorVi };
  }
  const input = validated.data;
  const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const databaseId = env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID;
  const webApiKey = env.FIREBASE_WEB_API_KEY?.trim() || '';
  const parsedSa = parseServiceAccount(env);

  let serviceCtx: AuthExecutionContext | null = null;
  if (parsedSa.ok) {
    try {
      serviceCtx = await getGoogleAccessToken(env);
    } catch (err) {
      return {
        ok: false,
        status: 503,
        errorVi:
          err instanceof Error
            ? `Không thể kết nối dịch vụ tài khoản: ${err.message}`
            : 'Không thể kết nối dịch vụ tài khoản.',
      };
    }
  } else if (!webApiKey) {
    return { ok: false, status: 503, errorVi: parsedSa.errorVi };
  }

  // Kiểm tra liên kết con nếu là Phụ huynh
  let linkedStudentUid = '';
  let linkedStudentCode = input.linkedStudentCode;
  let parentGrade = '';
  let parentAllowedSubjects: CourseSubject[] = ['blockly'];

  if (input.role === 'parent') {
    if (serviceCtx) {
      const found = await fsQueryEqual(
        serviceCtx,
        'users',
        [
          { field: 'accountCode', value: linkedStudentCode },
          { field: 'role', value: 'student' },
        ],
        1
      );
      if (found.length === 0) {
        return {
          ok: false,
          status: 404,
          errorVi: `Không tìm thấy tài khoản Học sinh với mã "${linkedStudentCode}". Vui lòng kiểm tra lại mã của con.`,
        };
      }
      const st = found[0];
      linkedStudentUid = st.id;
      linkedStudentCode = normalizeStudentCode(
        String(st.data.accountCode ?? st.data.studentCode ?? linkedStudentCode)
      );
      parentGrade = String(st.data.grade ?? '');
      if (Array.isArray(st.data.allowedSubjects)) {
        parentAllowedSubjects = sanitizeSubjects(st.data.allowedSubjects);
      }
    } else {
      const lookup = await fsGetPublicDoc(
        projectId,
        databaseId,
        webApiKey,
        `account_login_lookup/${linkedStudentCode}`
      ).catch(() => ({ exists: false, data: {} as Record<string, unknown> }));

      const ownerUid = String(lookup.data?.ownerUid ?? '').trim();
      if (!lookup.exists || lookup.data?.role !== 'student' || !ownerUid) {
        return {
          ok: false,
          status: 404,
          errorVi: `Không tìm thấy mã Học sinh "${linkedStudentCode}" sẵn sàng để liên kết. Hãy kiểm tra lại mã HS của con hoặc liên hệ Giáo viên phụ trách.`,
        };
      }
      linkedStudentUid = ownerUid;
      parentAllowedSubjects = [...SUBJECT_ORDER];
    }
  }

  // Sinh mã tài khoản không trùng lặp (tối đa 6 lần thử)
  let accountCode = '';
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = generateSelfRegistrationCode(input.role);
    let taken = false;
    if (serviceCtx) {
      const existing = await fsGetDoc(
        serviceCtx,
        `account_login_lookup/${candidate}`
      ).catch(() => ({ exists: false, id: '', data: {} as Record<string, unknown> }));
      taken = existing.exists;
    } else {
      const existing = await fsGetPublicDoc(
        projectId,
        databaseId,
        webApiKey,
        `account_login_lookup/${candidate}`
      ).catch(() => ({ exists: false, data: {} as Record<string, unknown> }));
      taken = existing.exists;
    }
    if (!taken) {
      accountCode = candidate;
      break;
    }
  }

  if (!accountCode) {
    return {
      ok: false,
      status: 503,
      errorVi: 'Hệ thống đang bận cấp mã tài khoản mới. Vui lòng thử lại sau ít giây.',
    };
  }

  const authEmail = accountCodeToAuthEmail(accountCode);
  const allowedSubjects: CourseSubject[] =
    input.role === 'parent'
      ? parentAllowedSubjects
      : input.subject
      ? [input.subject]
      : ['blockly'];
  const preferredSubject: CourseSubject = allowedSubjects[0] ?? 'blockly';
  const avatarId = pickDefaultAvatarId(accountCode);
  const gradeBaseYear = getSchoolYearStartYear();
  const now = new Date();

  let createdUid = '';
  let createdIdToken = '';
  try {
    if (serviceCtx) {
      createdUid = await authCreateUser(serviceCtx, {
        email: authEmail,
        password: input.password,
        displayName: input.fullName,
      });
      await authUpdateUser(serviceCtx, {
        uid: createdUid,
        customClaims: {
          role: input.role,
          accountCode,
          classId: '',
          linkedStudentUid: input.role === 'parent' ? linkedStudentUid : '',
        },
      });
    } else {
      const signed = await webAuthSignUp(
        webApiKey,
        authEmail,
        input.password,
        input.fullName
      );
      createdUid = signed.uid;
      createdIdToken = signed.idToken;
    }

    const writeCtx: AuthExecutionContext = serviceCtx ?? {
      token: createdIdToken,
      projectId,
      databaseId,
      isServiceAccount: false,
      webApiKey,
    };

    const ops: FsWriteOp[] = [
      {
        type: 'set',
        docPath: `account_login_lookup/${accountCode}`,
        data: {
          authEmail,
          suspended: false,
          role: input.role,
          ownerUid: createdUid,
        },
      },
      {
        type: 'set',
        docPath: `users/${createdUid}`,
        data: {
          uid: createdUid,
          role: input.role,
          accountCode,
          studentCode: accountCode,
          authEmail,
          email: authEmail,
          authVersion: 1,
          contactEmail: '',
          fullName: input.fullName,
          phone: input.phone,
          school: input.school,
          grade: input.role === 'parent' ? parentGrade : input.grade,
          gradeBaseYear,
          classId: '',
          classCode: '',
          teacherUid: '',
          allowedSubjects,
          preferredSubject,
          linkedStudentUid: input.role === 'parent' ? linkedStudentUid : '',
          linkedStudentCode: input.role === 'parent' ? linkedStudentCode : '',
          notes: '',
          avatarId,
          status: 'active',
          createdByUid: 'self_register',
          createdAt: now,
          updatedAt: now,
        },
      },
    ];

    await fsCommit(writeCtx, ops);

    return {
      ok: true,
      uid: createdUid,
      accountCode,
      role: input.role,
      hkicoGroup: input.hkicoGroup,
      preferredSubject,
      ...(input.role === 'parent' ? { linkedStudentCode } : {}),
    };
  } catch (error) {
    if (createdUid) {
      if (serviceCtx) {
        await authDeleteUser(serviceCtx, createdUid).catch(() => {});
      } else if (createdIdToken) {
        await webAuthDeleteSelf(webApiKey, createdIdToken).catch(() => {});
      }
    }
    const msg = error instanceof Error ? error.message : '';
    return {
      ok: false,
      status: 500,
      errorVi: msg
        ? `Không thể hoàn tất đăng ký tài khoản lúc này (${msg.slice(0, 120)}).`
        : 'Không thể hoàn tất đăng ký tài khoản lúc này. Vui lòng thử lại.',
    };
  }
}

async function fsListCollection(
  authCtx: { token: string; projectId: string; databaseId: string },
  collectionPath: string,
  pageSize = 40
): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
  const resp = await fetch(
    `${fsBaseUrl(authCtx.projectId, authCtx.databaseId)}/${collectionPath}?pageSize=${pageSize}`,
    {
      headers: { Authorization: `Bearer ${authCtx.token}` },
    }
  );
  if (!resp.ok) return [];
  const json = (await resp.json()) as {
    documents?: Array<{ name?: string; fields?: Record<string, FsValue> }>;
  };
  return (json.documents ?? []).map((docItem) => ({
    id: docItem.name?.split('/').pop() ?? '',
    data: fromFsFields(docItem.fields ?? {}),
  }));
}

function maskClassmateName(fullName: string, anonymize: boolean): string {
  const clean = String(fullName || 'Học sinh').trim();
  if (!anonymize) return clean;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return `${clean.slice(0, 1)}***`;
  const last = parts[parts.length - 1];
  return `${parts[0][0]}. ${last}`;
}

export async function fetchArenaClassAndClanStandings(
  env: WorkerRuntimeEnv,
  authCtx: AuthExecutionContext,
  actor: ActorIdentity,
  profile: Record<string, unknown>
): Promise<{
  ok: true;
  anonymized: boolean;
  myClassCode: string;
  myClassName: string;
  classStandings: Array<{
    rank: number;
    displayName: string;
    studentCode: string;
    isMe: boolean;
    recent7dAttempts: number;
    avgAccuracyPercent: number;
    improvementDelta: number;
    progressScore: number;
  }>;
  clanStandings: Array<{
    rank: number;
    classId: string;
    classCode: string;
    className: string;
    subject: CourseSubject;
    memberCount: number;
    active7dCount: number;
    weeklyPoints: number;
    isMyClass: boolean;
  }>;
}> {
  // Prefer Service Account read context so students receive aggregated/masked class & clan standings safely
  let readCtx: { token: string; projectId: string; databaseId: string } = authCtx;
  if (!authCtx.isServiceAccount) {
    try {
      readCtx = await getGoogleAccessToken(env);
    } catch {
      readCtx = authCtx;
    }
  }

  const myClassId = String(profile.classId ?? '').trim();
  const myClassCode = String(profile.classCode ?? '').trim();

  // Check system governance anonymization setting
  let anonymized = true;
  try {
    const cfg = await fsGetDoc(readCtx, 'system_settings/app_features');
    if (cfg.exists && typeof cfg.data.anonymizeContestNames === 'boolean') {
      anonymized = cfg.data.anonymizeContestNames;
    }
  } catch {
    anonymized = true;
  }

  const nowMs = Date.now();
  const DAY7 = 7 * 86_400_000;
  const DAY14 = 14 * 86_400_000;

  const parseAttemptsSummary = (
    rawDocs: Array<{ id: string; data: Record<string, unknown> }>
  ) => {
    let recent7d = 0;
    let recentAccSum = 0;
    let prev7d = 0;
    let prevAccSum = 0;
    let totalScore = 0;
    for (const d of rawDocs) {
      const completedAt = String(d.data.completedAt ?? '');
      const tMs = Date.parse(completedAt);
      const scoreObj = (d.data.score ?? {}) as Record<string, unknown>;
      const acc = Number(scoreObj.accuracyPercent ?? 0);
      const finalScore = Number(scoreObj.finalScore ?? 0);
      if (Number.isFinite(finalScore)) totalScore += Math.max(0, Math.round(finalScore));
      if (!Number.isFinite(tMs)) continue;
      const diff = nowMs - tMs;
      if (diff <= DAY7) {
        recent7d += 1;
        recentAccSum += acc;
      } else if (diff <= DAY14) {
        prev7d += 1;
        prevAccSum += acc;
      }
    }
    const avgRecent = recent7d > 0 ? Math.round(recentAccSum / recent7d) : 0;
    const avgPrev = prev7d > 0 ? Math.round(prevAccSum / prev7d) : 0;
    const delta = recent7d > 0 && prev7d > 0 ? avgRecent - avgPrev : 0;
    const progressScore =
      recent7d * 20 + Math.max(0, delta) * 2 + Math.round(avgRecent * 0.6) + Math.min(200, totalScore);
    return { recent7d, avgRecent, delta, progressScore };
  };

  // 1. Class Progress Leaderboard (privacy-safe)
  let myClassName = myClassCode;
  const classStandingsRaw: Array<{
    displayName: string;
    studentCode: string;
    isMe: boolean;
    recent7dAttempts: number;
    avgAccuracyPercent: number;
    improvementDelta: number;
    progressScore: number;
  }> = [];

  if (myClassId) {
    const [clsDoc, classmates] = await Promise.all([
      fsGetDoc(readCtx, `classes/${myClassId}`).catch(
        (): { exists: false; id: string; data: Record<string, unknown> } => ({
          exists: false,
          id: myClassId,
          data: {},
        })
      ),
      fsQueryEqual(
        readCtx,
        'users',
        [
          { field: 'classId', value: myClassId },
          { field: 'role', value: 'student' },
        ],
        30
      ).catch(() => []),
    ]);
    if (clsDoc.exists && typeof clsDoc.data.className === 'string' && clsDoc.data.className) {
      myClassName = clsDoc.data.className;
    }

    const attemptBatches = await Promise.all(
      classmates.slice(0, 25).map(async (st) => {
        const docs = await fsListCollection(readCtx, `users/${st.id}/attempts`, 20);
        return { st, docs };
      })
    );

    for (const { st, docs } of attemptBatches) {
      const isMe = st.id === actor.uid;
      const summary = parseAttemptsSummary(docs);
      const rawName = String(st.data.fullName ?? st.data.displayName ?? 'Học sinh');
      const rawCode = String(st.data.accountCode ?? st.data.studentCode ?? '');
      classStandingsRaw.push({
        displayName: isMe ? rawName : maskClassmateName(rawName, anonymized),
        studentCode: isMe ? rawCode : anonymized ? `${rawCode.slice(0, 3)}•••` : rawCode,
        isMe,
        recent7dAttempts: summary.recent7d,
        avgAccuracyPercent: summary.avgRecent,
        improvementDelta: summary.delta,
        progressScore: summary.progressScore,
      });
    }
  }

  classStandingsRaw.sort((a, b) => {
    if (b.progressScore !== a.progressScore) return b.progressScore - a.progressScore;
    return b.recent7dAttempts - a.recent7dAttempts;
  });

  const classStandings = classStandingsRaw.slice(0, 12).map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));

  // 2. Active Clan / Class Standings
  const allClasses = await fsListCollection(readCtx, 'classes', 20).catch(() => []);
  const activeClasses = allClasses
    .filter((c) => String(c.data.status ?? 'active') === 'active')
    .slice(0, 8);

  const clanRaw = await Promise.all(
    activeClasses.map(async (cls) => {
      const members = await fsQueryEqual(
        readCtx,
        'users',
        [
          { field: 'classId', value: cls.id },
          { field: 'role', value: 'student' },
        ],
        25
      ).catch(() => []);

      let active7dCount = 0;
      let weeklyPoints = 0;
      const memberBatches = await Promise.all(
        members.slice(0, 15).map((m) => fsListCollection(readCtx, `users/${m.id}/attempts`, 10))
      );
      for (const docs of memberBatches) {
        const s = parseAttemptsSummary(docs);
        if (s.recent7d > 0) active7dCount += 1;
        weeklyPoints += s.recent7d * 25 + Math.round(s.avgRecent * 0.5);
      }

      const subjRaw = String(cls.data.subject ?? 'blockly');
      const subject: CourseSubject =
        subjRaw === 'scratch' || subjRaw === 'python' || subjRaw === 'blockly'
          ? subjRaw
          : 'blockly';
      return {
        classId: cls.id,
        classCode: String(cls.data.classCode ?? cls.id),
        className: String(cls.data.className ?? cls.id),
        subject,
        memberCount: members.length,
        active7dCount,
        weeklyPoints,
        isMyClass: cls.id === myClassId,
      };
    })
  );

  clanRaw.sort((a, b) => b.weeklyPoints - a.weeklyPoints);
  const clanStandings = clanRaw.map((c, idx) => ({
    rank: idx + 1,
    ...c,
  }));

  return {
    ok: true,
    anonymized,
    myClassCode,
    myClassName,
    classStandings,
    clanStandings,
  };
}
