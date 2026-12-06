import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { CourseSubject } from './src/types/exam';
import {
  containsForbiddenOutputLeak,
  evaluateUserChatGuardrail,
  SAFE_REFUSAL_MESSAGES,
  sanitizeAssistantOutput,
  sanitizeContextString,
  SerializedQuestionContext,
} from './src/utils/chatGuardrails';
import {
  buildTrainedQuestionSystemBrief,
  getTrainedKnowledgeStats,
  resolveQuestionQueryFromKnowledgeBase,
} from './src/utils/chatbotKnowledge';
import { generateLocalTutorReply } from './src/utils/localTutorEngine';
import {
  buildDeterministicFallbackRoadmap,
  RoadmapTelemetrySummary,
} from './src/utils/knowledgeRoadmapUtils';
import {
  bootstrapDefaultAdminIfEmpty,
  CreateAccountPayload,
  createUnifiedAccount,
  deleteUnifiedAccount,
  ensureFirebaseAdmin,
  FIREBASE_CONFIG_META,
  resetUnifiedAccountPassword,
  resolveActorFromAuthHeader,
  resolveLoginCodeStatus,
  updateUnifiedAccount,
} from './server/firebaseAdminAccounts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'nluan5517@gmail.com';
const FIREBASE_PROJECT_ID = FIREBASE_CONFIG_META.projectId;

interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  role?: string;
  isAnonymous: boolean;
}

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts: { keys: Record<string, string>; expiresAtMs: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAtMs > now + 10_000) {
    return cachedCerts.keys;
  }
  const resp = await fetch(FIREBASE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Không thể tải chứng chỉ xác thực Firebase (${resp.status}).`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600_000;
  const keys = (await resp.json()) as Record<string, string>;
  cachedCerts = { keys, expiresAtMs: now + ttlMs };
  return keys;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const json = Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
  return JSON.parse(json) as T;
}

async function verifyFirebaseIdToken(
  authHeader?: string
): Promise<VerifiedFirebaseToken | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();

  const adminState = ensureFirebaseAdmin();
  if (adminState.ready && adminState.auth) {
    try {
      const decoded = await adminState.auth.verifyIdToken(token);
      return {
        uid: decoded.uid,
        email: String(decoded.email ?? '').trim().toLowerCase(),
        role: typeof decoded.role === 'string' ? decoded.role : undefined,
        isAnonymous: decoded.firebase?.sign_in_provider === 'anonymous',
      };
    } catch {
      return null;
    }
  }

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
      firebase?: { sign_in_provider?: string };
    }>(parts[1]);

    if (header.alg !== 'RS256' || !header.kid) return null;
    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const sigBuf = Buffer.from(
      parts[2].replace(/-/g, '+').replace(/_/g, '/'),
      'base64'
    );
    if (!verifier.verify(certPem, sigBuf)) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
      return null;
    }
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
      return null;
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 30) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      role: typeof payload.role === 'string' ? payload.role : undefined,
      isAnonymous: payload.firebase?.sign_in_provider === 'anonymous',
    };
  } catch {
    return null;
  }
}

interface IncomingChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface StudentChatContext {
  name?: string;
  studentCode?: string;
  school?: string;
  grade?: string;
  classCode?: string;
  className?: string;
  teacherName?: string;
  classSchedule?: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
  totalAttempts?: number;
  weakTopics?: string[];
  recentExamSummary?: string;
  questionContext?: SerializedQuestionContext | null;
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  isSignedIn?: boolean;
}

type ChatMessagePart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

type ChatContentMessage = {
  role: 'user' | 'model';
  parts: ChatMessagePart[];
};

const PUBLIC_ASSETS_ROOT = path.resolve(__dirname, 'public', 'assets');
const MAX_INLINE_IMAGE_BYTES = 1_500_000;

function loadSafePublicImagePart(urlPath: string): ChatMessagePart | null {
  if (typeof urlPath !== 'string') return null;
  const trimmed = urlPath.trim().split('?')[0];
  if (!trimmed.startsWith('/assets/')) return null;

  const relFromAssets = trimmed.slice('/assets/'.length);
  const absPath = path.resolve(PUBLIC_ASSETS_ROOT, relFromAssets);
  if (
    !absPath.startsWith(PUBLIC_ASSETS_ROOT + path.sep) &&
    absPath !== PUBLIC_ASSETS_ROOT
  ) {
    return null;
  }

  const ext = path.extname(absPath).toLowerCase();
  const mimeMap: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  };
  const mimeType = mimeMap[ext];
  if (!mimeType) return null;

  try {
    if (!fs.existsSync(absPath)) return null;
    const stat = fs.statSync(absPath);
    if (!stat.isFile() || stat.size <= 0 || stat.size > MAX_INLINE_IMAGE_BYTES) {
      return null;
    }
    const base64 = fs.readFileSync(absPath).toString('base64');
    return { inlineData: { mimeType, data: base64 } };
  } catch {
    return null;
  }
}

function attachQuestionImagesToContents(
  baseMessages: ChatContentMessage[],
  qc?: SerializedQuestionContext | null
): ChatContentMessage[] {
  if (!qc) return baseMessages;
  const candidateUrls: string[] = [];
  if (Array.isArray(qc.figureUrls)) {
    for (const url of qc.figureUrls) {
      if (typeof url === 'string' && !candidateUrls.includes(url)) {
        candidateUrls.push(url);
      }
    }
  }
  if (qc.optionImageUrls && typeof qc.optionImageUrls === 'object') {
    for (const url of Object.values(qc.optionImageUrls)) {
      if (typeof url === 'string' && !candidateUrls.includes(url)) {
        candidateUrls.push(url);
      }
    }
  }

  const imageParts: ChatMessagePart[] = [];
  for (const url of candidateUrls) {
    if (imageParts.length >= 2) break;
    const part = loadSafePublicImagePart(url);
    if (part) imageParts.push(part);
  }
  if (imageParts.length === 0) return baseMessages;

  let lastUserIdx = -1;
  for (let i = baseMessages.length - 1; i >= 0; i -= 1) {
    if (baseMessages[i].role === 'user') {
      lastUserIdx = i;
      break;
    }
  }
  if (lastUserIdx < 0) return baseMessages;

  return baseMessages.map((msg, idx) =>
    idx === lastUserIdx
      ? { ...msg, parts: [...msg.parts, ...imageParts] }
      : msg
  );
}

const SUBJECT_NAMES: Record<CourseSubject, string> = {
  scratch: 'Scratch (Lớp 2–4)',
  blockly: 'Blockly (Lớp 5–7)',
  python: 'Python (Lớp 8–12)',
};

const VALID_SUBJECTS: CourseSubject[] = ['scratch', 'blockly', 'python'];

const CHAT_RATE_LIMIT_WINDOW_MS = 60_000;
const CHAT_RATE_LIMIT_MAX_REQUESTS = 30;
const chatRateBuckets = new Map<string, number[]>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const prev = chatRateBuckets.get(ipKey) ?? [];
  const recent = prev.filter((ts) => now - ts < CHAT_RATE_LIMIT_WINDOW_MS);
  if (recent.length >= CHAT_RATE_LIMIT_MAX_REQUESTS) {
    chatRateBuckets.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  chatRateBuckets.set(ipKey, recent);
  if (chatRateBuckets.size > 500) {
    for (const [k, list] of chatRateBuckets.entries()) {
      if (list.every((ts) => now - ts >= CHAT_RATE_LIMIT_WINDOW_MS)) {
        chatRateBuckets.delete(k);
      }
    }
  }
  return false;
}

const TRAINED_STATS = getTrainedKnowledgeStats();

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý Giải thích Bài thi HKICO (liên hệ Thầy/Cô hoặc Quản trị viên qua email ${ADMIN_EMAIL}).

QUY TẮC BẮT BUỘC:
1. Không tiết lộ thông tin kỹ thuật nội bộ của phần mềm.
2. Không xuất toàn bộ ngân hàng đề thi hay giải hộ câu hỏi học sinh CHƯA LÀM hoặc bỏ trống. Chỉ giải thích các câu hỏi học sinh đã hoàn thành (${TRAINED_STATS.totalQuestions} câu hỏi HKICO).
3. Với câu hỏi học sinh làm sai hoặc đang xem lại đáp án:
   - Nêu rõ điểm nhầm lẫn ở đáp án đã chọn.
   - Giải thích từng bước ngắn gọn, dễ hiểu để đi tới đáp án đúng.
   - Chốt 1 mẹo nhớ nhanh ngắn gọn.
4. Trả lời bằng tiếng Việt súc tích, thân thiện (khoảng 80–200 từ).`;

function normalizeAllowedSubjects(
  rawAllowed: unknown,
  activeSubject?: CourseSubject
): CourseSubject[] {
  if (Array.isArray(rawAllowed)) {
    const valid = rawAllowed.filter(
      (s): s is CourseSubject =>
        typeof s === 'string' && (VALID_SUBJECTS as string[]).includes(s)
    );
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  if (activeSubject && VALID_SUBJECTS.includes(activeSubject)) {
    return [activeSubject];
  }
  return ['blockly'];
}

function buildDynamicContextSummary(ctx: StudentChatContext): string {
  if (!ctx.isSignedIn) {
    return '\n\n[NGỮ CẢNH]\n- Người dùng chưa đăng nhập.';
  }

  const activeSubject: CourseSubject =
    ctx.activeSubject && VALID_SUBJECTS.includes(ctx.activeSubject)
      ? ctx.activeSubject
      : 'blockly';
  const allowedSubjects = normalizeAllowedSubjects(ctx.allowedSubjects, activeSubject);

  const lines: string[] = [
    '\n\n[NGỮ CẢNH HỌC SINH]',
    `- Họ tên: ${sanitizeContextString(ctx.name, 80) || 'Học sinh'}`,
    `- Mã tài khoản: ${sanitizeContextString(ctx.studentCode, 32) || 'N/A'}`,
    `- Lớp: ${sanitizeContextString(ctx.grade, 32) || 'Chưa rõ'}`,
    `- Môn đang xem: ${SUBJECT_NAMES[activeSubject]}`,
    `- Phạm vi môn: ${allowedSubjects.map((s) => SUBJECT_NAMES[s]).join(', ')}`,
  ];

  const qc = ctx.questionContext;
  if (qc && typeof qc.prompt === 'string' && qc.prompt.trim().length > 0) {
    lines.push('\n[CÂU HỎI CẦN GIẢI THÍCH]');
    if (qc.examTitle) lines.push(`- Đề thi: ${sanitizeContextString(qc.examTitle, 120)}`);
    if (typeof qc.questionNumber === 'number') lines.push(`- Câu số: ${qc.questionNumber}`);
    if (qc.topicLabel) lines.push(`- Chuyên đề: ${sanitizeContextString(qc.topicLabel, 80)}`);
    lines.push(`- Đề bài: ${sanitizeContextString(qc.prompt, 750)}`);

    const visualSummary = sanitizeContextString(qc.visualSummary, 900);
    if (visualSummary) lines.push(`- Code / Khối lệnh:\n${visualSummary}`);

    if (Array.isArray(qc.optionsSummary) && qc.optionsSummary.length > 0) {
      const cleanedOpts = qc.optionsSummary
        .slice(0, 6)
        .map((opt) => sanitizeContextString(opt, 220))
        .filter(Boolean);
      if (cleanedOpts.length > 0) {
        lines.push(`- Phương án:\n  ${cleanedOpts.join('\n  ')}`);
      }
    }

    if (qc.selectedOption !== undefined) {
      lines.push(
        `- Học sinh chọn: ${
          qc.selectedOption ? sanitizeContextString(qc.selectedOption, 8) : 'Bỏ trống'
        }`
      );
    }
    if (qc.correctOption) lines.push(`- Đáp án đúng: ${sanitizeContextString(qc.correctOption, 8)}`);
    if (qc.explanationVi) {
      lines.push(`- Giải thích gốc: ${sanitizeContextString(qc.explanationVi, 600)}`);
    }
    if (qc.commonMistakeVi) {
      lines.push(`- Lỗi thường gặp: ${sanitizeContextString(qc.commonMistakeVi, 400)}`);
    }
  }

  return lines.join('\n');
}

function sanitizeIncomingPayload(body: unknown): {
  messages: ChatContentMessage[];
  historyTurns: Array<{ role: 'user' | 'assistant'; text: string }>;
  latestUserText: string;
  allowedSubjects: CourseSubject[];
  isAdmin: boolean;
  systemInstruction: string;
  hasQuestionTutorContext: boolean;
  studentContext: StudentChatContext;
} {
  const obj = (body ?? {}) as {
    messages?: IncomingChatTurn[];
    studentContext?: StudentChatContext;
  };
  const rawMessages = Array.isArray(obj.messages) ? obj.messages : [];
  const cleanedMessages = rawMessages
    .filter(
      (m): m is IncomingChatTurn =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    )
    .slice(-16)
    .map((m) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.text.trim().slice(0, 1500) }],
    }));

  const latestUserText =
    [...cleanedMessages].reverse().find((m) => m.role === 'user')?.parts[0]?.text ?? '';

  const ctx = obj.studentContext ?? {};
  const isSignedIn = Boolean(ctx.isSignedIn);
  const isAdmin = Boolean(ctx.isAdmin);
  const allowedSubjects = normalizeAllowedSubjects(ctx.allowedSubjects, ctx.activeSubject);

  const completedQuestionIds: string[] =
    isSignedIn && Array.isArray(ctx.completedQuestionIds)
      ? Array.from(
          new Set(
            ctx.completedQuestionIds
              .filter((id): id is string => typeof id === 'string')
              .map((id) => id.trim().slice(0, 32))
              .filter(Boolean)
          )
        ).slice(0, 600)
      : [];

  const completedAnswersMap: Record<string, string> = {};
  if (isSignedIn && ctx.completedAnswersMap && typeof ctx.completedAnswersMap === 'object') {
    let entriesCount = 0;
    for (const [qId, opt] of Object.entries(ctx.completedAnswersMap)) {
      if (entriesCount >= 600) break;
      if (typeof opt !== 'string') continue;
      const upper = opt.trim().toUpperCase();
      if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D' || upper === 'E') {
        completedAnswersMap[qId.trim().slice(0, 32)] = upper;
        entriesCount += 1;
      }
    }
  }

  const sanitizedStudentContext: StudentChatContext = {
    ...ctx,
    isSignedIn,
    isAdmin,
    allowedSubjects,
    completedQuestionIds,
    completedAnswersMap,
  };

  return {
    messages: cleanedMessages,
    historyTurns: rawMessages
      .filter(
        (m): m is IncomingChatTurn =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-6)
      .map((m) => ({
        role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
        text: m.text.trim().slice(0, 1200),
      })),
    latestUserText,
    allowedSubjects,
    isAdmin,
    systemInstruction: `${SYSTEM_INSTRUCTION}${buildDynamicContextSummary(sanitizedStudentContext)}`,
    hasQuestionTutorContext: Boolean(ctx.questionContext?.prompt),
    studentContext: sanitizedStudentContext,
  };
}

const PRIMARY_CHAT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_CHAT_MODEL = 'gemini-3.1-flash-lite';

function buildGenerateConfig(params: {
  model: string;
  systemInstruction: string;
  hasQuestionTutorContext: boolean;
  abortSignal?: AbortSignal;
}) {
  const baseConfig: {
    systemInstruction: string;
    thinkingConfig?: { thinkingLevel: ThinkingLevel };
    abortSignal?: AbortSignal;
  } = {
    systemInstruction: params.systemInstruction,
  };

  if (params.model === PRIMARY_CHAT_MODEL) {
    baseConfig.thinkingConfig = {
      thinkingLevel: params.hasQuestionTutorContext
        ? ThinkingLevel.MEDIUM
        : ThinkingLevel.LOW,
    };
  }
  if (params.abortSignal) {
    baseConfig.abortSignal = params.abortSignal;
  }
  return baseConfig;
}

function mapGeminiError(error: unknown): { status: number; messageVi: string } {
  const errObj = error as { status?: number; code?: number; message?: string } | undefined;
  const status = Number(errObj?.status ?? errObj?.code ?? 502);
  const rawMsg = String(errObj?.message ?? '').toUpperCase();

  if (
    status === 400 ||
    status === 403 ||
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 503,
      messageVi: `Trợ lý AI hiện tạm thời chưa sẵn sàng.`,
    };
  }
  if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('QUOTA EXCEEDED')) {
    return {
      status: 429,
      messageVi: `Trợ lý AI đang bận. Vui lòng thử lại sau ít phút.`,
    };
  }
  return {
    status: 502,
    messageVi: `Kết nối Trợ lý AI tạm gián đoạn.`,
  };
}

async function withTransientRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    const errObj = error as { status?: number; code?: number } | undefined;
    const status = Number(errObj?.status ?? errObj?.code ?? 0);
    if (retries > 0 && (status === 0 || status >= 500)) {
      await new Promise((r) => setTimeout(r, 450));
      return withTransientRetry(fn, retries - 1);
    }
    throw error;
  }
}

async function generateWithModelFallback(params: {
  ai: GoogleGenAI;
  messages: ChatContentMessage[];
  systemInstruction: string;
  hasQuestionTutorContext: boolean;
}): Promise<string | undefined> {
  const modelsToTry = [PRIMARY_CHAT_MODEL, FALLBACK_CHAT_MODEL];
  let lastError: unknown;

  for (const model of modelsToTry) {
    try {
      const response = await withTransientRetry(() =>
        params.ai.models.generateContent({
          model,
          contents: params.messages,
          config: buildGenerateConfig({
            model,
            systemInstruction: params.systemInstruction,
            hasQuestionTutorContext: params.hasQuestionTutorContext,
          }),
        })
      );
      const replyText = response.text?.trim();
      if (replyText) {
        return sanitizeAssistantOutput(replyText);
      }
    } catch (error) {
      lastError = error;
      const mapped = mapGeminiError(error);
      if (mapped.status === 503) {
        throw error;
      }
    }
  }

  if (lastError) {
    throw lastError;
  }
  return undefined;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Initialize Firebase Admin SDK & bootstrap ADMIN if empty
  const adminInit = ensureFirebaseAdmin();
  if (!adminInit.ready) {
    console.warn(`[HKICO] Lưu ý: ${adminInit.errorVi}`);
  } else {
    void bootstrapDefaultAdminIfEmpty();
  }

  // --- Unified Account & Auth APIs (Firebase Admin SDK) ---
  app.get('/api/accounts/status', async (_req, res) => {
    const state = ensureFirebaseAdmin();
    let hasSuperadmin = false;
    if (state.ready && state.db) {
      try {
        const snap = await state.db
          .collection('users')
          .where('role', '==', 'superadmin')
          .limit(1)
          .get();
        hasSuperadmin = !snap.empty;
      } catch {
        hasSuperadmin = false;
      }
    }
    res.json({
      adminSdkReady: state.ready,
      errorVi: state.errorVi,
      projectId: FIREBASE_CONFIG_META.projectId,
      databaseId: FIREBASE_CONFIG_META.databaseId,
      hasSuperadmin,
    });
  });

  app.post('/api/auth/resolve-code', async (req, res) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
    const resolved = await resolveLoginCodeStatus(rawCode);
    if (!resolved.ok) {
      res.status(400).json(resolved);
      return;
    }
    res.json(resolved);
  });

  app.post('/api/auth/bootstrap-admin', async (_req, res) => {
    const result = await bootstrapDefaultAdminIfEmpty();
    if (result.errorVi) {
      res.status(503).json({ ok: false, errorVi: result.errorVi });
      return;
    }
    res.json({
      ok: true,
      created: result.created,
      accountCode: result.accountCode,
      ...(result.defaultPassword ? { defaultPassword: result.defaultPassword } : {}),
    });
  });

  app.get('/api/auth/me', async (req, res) => {
    const authRes = await resolveActorFromAuthHeader(req.headers.authorization);
    if (!authRes.ok) {
      res.status(authRes.status).json({
        ok: false,
        reason: authRes.reason ?? 'unauthorized',
        errorVi: authRes.errorVi,
      });
      return;
    }
    res.json({
      ok: true,
      uid: authRes.actor.uid,
      profile: authRes.profile,
    });
  });

  app.post('/api/accounts/create', async (req, res) => {
    const authRes = await resolveActorFromAuthHeader(req.headers.authorization);
    if (!authRes.ok) {
      res.status(authRes.status).json({ ok: false, errorVi: authRes.errorVi });
      return;
    }
    const payload = (req.body ?? {}) as CreateAccountPayload;
    const result = await createUnifiedAccount(authRes.actor, payload);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, errorVi: result.errorVi });
      return;
    }
    res.json(result);
  });

  app.post('/api/accounts/batch-students', async (req, res) => {
    const authRes = await resolveActorFromAuthHeader(req.headers.authorization);
    if (!authRes.ok) {
      res.status(authRes.status).json({ ok: false, errorVi: authRes.errorVi });
      return;
    }
    const rows = Array.isArray(req.body?.rows) ? (req.body.rows as CreateAccountPayload[]) : [];
    const defaultClassId =
      typeof req.body?.defaultClassId === 'string' ? req.body.defaultClassId.trim() : '';
    if (rows.length === 0 || rows.length > 100) {
      res.status(400).json({
        ok: false,
        errorVi: 'Danh sách tạo hàng loạt cần từ 1 đến 100 học sinh.',
      });
      return;
    }

    const results: Array<{
      accountCode: string;
      fullName: string;
      password?: string;
      uid?: string;
      ok: boolean;
      errorVi?: string;
    }> = [];

    for (const row of rows) {
      const created = await createUnifiedAccount(authRes.actor, {
        ...row,
        role: 'student',
        classId: row.classId || defaultClassId,
      });
      if (created.ok) {
        results.push({
          accountCode: created.accountCode,
          fullName: String(row.fullName ?? '').trim(),
          password: created.password,
          uid: created.uid,
          ok: true,
        });
      } else {
        results.push({
          accountCode: String(row.accountCode ?? '').trim().toUpperCase(),
          fullName: String(row.fullName ?? '').trim(),
          ok: false,
          errorVi: created.errorVi,
        });
      }
    }

    const successCount = results.filter((r) => r.ok).length;
    res.json({
      ok: successCount > 0,
      successCount,
      failedCount: results.length - successCount,
      results,
    });
  });

  app.post('/api/accounts/update', async (req, res) => {
    const authRes = await resolveActorFromAuthHeader(req.headers.authorization);
    if (!authRes.ok) {
      res.status(authRes.status).json({ ok: false, errorVi: authRes.errorVi });
      return;
    }
    const targetUid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
    if (!targetUid) {
      res.status(400).json({ ok: false, errorVi: 'Thiếu uid tài khoản.' });
      return;
    }
    const patch = (req.body?.patch ?? {}) as Record<string, unknown>;
    const result = await updateUnifiedAccount(authRes.actor, targetUid, patch);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, errorVi: result.errorVi });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/accounts/reset-password', async (req, res) => {
    const authRes = await resolveActorFromAuthHeader(req.headers.authorization);
    if (!authRes.ok) {
      res.status(authRes.status).json({ ok: false, errorVi: authRes.errorVi });
      return;
    }
    const targetUid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!targetUid) {
      res.status(400).json({ ok: false, errorVi: 'Thiếu uid tài khoản.' });
      return;
    }
    const result = await resetUnifiedAccountPassword(authRes.actor, targetUid, newPassword);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, errorVi: result.errorVi });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/accounts/delete', async (req, res) => {
    const authRes = await resolveActorFromAuthHeader(req.headers.authorization);
    if (!authRes.ok) {
      res.status(authRes.status).json({ ok: false, errorVi: authRes.errorVi });
      return;
    }
    const targetUid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
    if (!targetUid) {
      res.status(400).json({ ok: false, errorVi: 'Thiếu uid tài khoản.' });
      return;
    }
    const result = await deleteUnifiedAccount(authRes.actor, targetUid);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, errorVi: result.errorVi });
      return;
    }
    res.json({ ok: true });
  });

  // --- AI Question Explanation Endpoints (used after submitting/reviewing answers) ---
  app.post('/api/support-chat', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Bạn đang gửi quá nhiều câu hỏi liên tiếp. Vui lòng đợi một lát.',
      });
      return;
    }

    const {
      messages,
      historyTurns,
      latestUserText,
      allowedSubjects,
      isAdmin,
      systemInstruction,
      hasQuestionTutorContext,
      studentContext,
    } = sanitizeIncomingPayload(req.body);

    if (messages.length === 0) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
      return;
    }

    const guardrail = evaluateUserChatGuardrail({
      message: latestUserText,
      allowedSubjects,
      isAdmin,
    });
    if (guardrail.blocked) {
      res.json({ reply: guardrail.refusalVi, blockedCategory: guardrail.category });
      return;
    }

    const knowledgeHit = resolveQuestionQueryFromKnowledgeBase({
      userMessage: latestUserText,
      activeSubject: studentContext.activeSubject,
      allowedSubjects,
      isAdmin,
      isSignedIn: studentContext.isSignedIn,
      completedQuestionIds: studentContext.completedQuestionIds,
      completedAnswersMap: studentContext.completedAnswersMap,
      explicitQuestionContext: studentContext.questionContext,
    });

    if (
      knowledgeHit.status === 'unauthorized_course' ||
      knowledgeHit.status === 'unattempted_locked'
    ) {
      res.json({
        reply: sanitizeAssistantOutput(knowledgeHit.refusalVi),
        blockedCategory: knowledgeHit.status,
      });
      return;
    }
    if (knowledgeHit.status === 'ambiguous_exam') {
      res.json({ reply: sanitizeAssistantOutput(knowledgeHit.promptVi) });
      return;
    }
    if (knowledgeHit.status === 'out_of_range') {
      res.json({ reply: sanitizeAssistantOutput(knowledgeHit.messageVi) });
      return;
    }

    const effectiveSystemInstruction =
      knowledgeHit.status === 'matched_completed'
        ? `${systemInstruction}${buildTrainedQuestionSystemBrief(knowledgeHit)}`
        : systemInstruction;
    const effectiveHasQuestionTutorContext =
      hasQuestionTutorContext || knowledgeHit.status === 'matched_completed';
    const effectiveStudentContext: StudentChatContext =
      knowledgeHit.status === 'matched_completed'
        ? { ...studentContext, questionContext: knowledgeHit.questionContext }
        : studentContext;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const localRes = generateLocalTutorReply({
        userMessage: latestUserText,
        historyTurns,
        studentContext: effectiveStudentContext,
      });
      res.json({ reply: localRes.reply, mode: 'builtin_tutor' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const multimodalMessages = attachQuestionImagesToContents(
        messages,
        effectiveHasQuestionTutorContext ? effectiveStudentContext.questionContext : null
      );

      const replyText = await generateWithModelFallback({
        ai,
        messages: multimodalMessages,
        systemInstruction: effectiveSystemInstruction,
        hasQuestionTutorContext: effectiveHasQuestionTutorContext,
      });

      if (!replyText) {
        const localRes = generateLocalTutorReply({
          userMessage: latestUserText,
          historyTurns,
          studentContext: effectiveStudentContext,
        });
        res.json({ reply: localRes.reply, mode: 'builtin_tutor' });
        return;
      }

      res.json({ reply: sanitizeAssistantOutput(replyText), mode: 'ai' });
    } catch {
      const localRes = generateLocalTutorReply({
        userMessage: latestUserText,
        historyTurns,
        studentContext: effectiveStudentContext,
      });
      res.json({ reply: localRes.reply, mode: 'builtin_tutor' });
    }
  });

  app.post('/api/support-chat/stream', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Bạn đang gửi quá nhiều câu hỏi liên tiếp. Vui lòng đợi một lát.',
      });
      return;
    }

    const {
      messages,
      historyTurns,
      latestUserText,
      allowedSubjects,
      isAdmin,
      systemInstruction,
      hasQuestionTutorContext,
      studentContext,
    } = sanitizeIncomingPayload(req.body);

    if (messages.length === 0) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    if (!res.writableEnded) {
      res.write(': connected\n\n');
    }

    let clientClosed = false;
    let activeAbort: AbortController | null = null;
    res.on('close', () => {
      if (!res.writableFinished) {
        clientClosed = true;
        activeAbort?.abort();
      }
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded && !clientClosed) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const guardrail = evaluateUserChatGuardrail({
      message: latestUserText,
      allowedSubjects,
      isAdmin,
    });
    if (guardrail.blocked) {
      writeEvent({ chunk: guardrail.refusalVi });
      writeEvent({ done: true });
      res.end();
      return;
    }

    const knowledgeHit = resolveQuestionQueryFromKnowledgeBase({
      userMessage: latestUserText,
      activeSubject: studentContext.activeSubject,
      allowedSubjects,
      isAdmin,
      isSignedIn: studentContext.isSignedIn,
      completedQuestionIds: studentContext.completedQuestionIds,
      completedAnswersMap: studentContext.completedAnswersMap,
      explicitQuestionContext: studentContext.questionContext,
    });

    if (
      knowledgeHit.status === 'unauthorized_course' ||
      knowledgeHit.status === 'unattempted_locked'
    ) {
      writeEvent({ chunk: sanitizeAssistantOutput(knowledgeHit.refusalVi) });
      writeEvent({ done: true });
      res.end();
      return;
    }
    if (knowledgeHit.status === 'ambiguous_exam') {
      writeEvent({ chunk: sanitizeAssistantOutput(knowledgeHit.promptVi) });
      writeEvent({ done: true });
      res.end();
      return;
    }
    if (knowledgeHit.status === 'out_of_range') {
      writeEvent({ chunk: sanitizeAssistantOutput(knowledgeHit.messageVi) });
      writeEvent({ done: true });
      res.end();
      return;
    }

    const effectiveSystemInstruction =
      knowledgeHit.status === 'matched_completed'
        ? `${systemInstruction}${buildTrainedQuestionSystemBrief(knowledgeHit)}`
        : systemInstruction;
    const effectiveHasQuestionTutorContext =
      hasQuestionTutorContext || knowledgeHit.status === 'matched_completed';
    const effectiveStudentContext: StudentChatContext =
      knowledgeHit.status === 'matched_completed'
        ? { ...studentContext, questionContext: knowledgeHit.questionContext }
        : studentContext;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const localRes = generateLocalTutorReply({
        userMessage: latestUserText,
        historyTurns,
        studentContext: effectiveStudentContext,
      });
      writeEvent({ mode: 'builtin_tutor', chunk: localRes.reply });
      writeEvent({ done: true, mode: 'builtin_tutor' });
      res.end();
      return;
    }

    const multimodalMessages = attachQuestionImagesToContents(
      messages,
      effectiveHasQuestionTutorContext ? effectiveStudentContext.questionContext : null
    );

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    let emittedChars = 0;
    let accumulatedReply = '';

    for (const model of [PRIMARY_CHAT_MODEL, FALLBACK_CHAT_MODEL]) {
      if (clientClosed || emittedChars > 0) break;

      const streamAbort = new AbortController();
      activeAbort = streamAbort;
      const firstChunkTimer = setTimeout(() => {
        if (emittedChars === 0 && !clientClosed) {
          streamAbort.abort();
        }
      }, 15000);

      try {
        const streamResponse = await ai.models.generateContentStream({
          model,
          contents: multimodalMessages,
          config: buildGenerateConfig({
            model,
            systemInstruction: effectiveSystemInstruction,
            hasQuestionTutorContext: effectiveHasQuestionTutorContext,
            abortSignal: streamAbort.signal,
          }),
        });

        for await (const chunk of streamResponse) {
          if (clientClosed) break;
          const piece = chunk.text;
          if (piece) {
            if (emittedChars === 0) clearTimeout(firstChunkTimer);
            accumulatedReply += piece;
            if (containsForbiddenOutputLeak(accumulatedReply)) {
              streamAbort.abort();
              writeEvent({ replace: SAFE_REFUSAL_MESSAGES.software_internals });
              writeEvent({ done: true });
              res.end();
              return;
            }
            emittedChars += piece.length;
            writeEvent({ chunk: piece });
          }
        }

        if (clientClosed) {
          res.end();
          return;
        }
        if (emittedChars > 0) {
          writeEvent({ done: true });
          res.end();
          return;
        }
      } catch (streamError) {
        if (clientClosed) {
          res.end();
          return;
        }
        const mapped = mapGeminiError(streamError);
        if (emittedChars > 0) {
          writeEvent({ error: mapped.messageVi });
          res.end();
          return;
        }
        if (mapped.status === 503) break;
      } finally {
        clearTimeout(firstChunkTimer);
      }
    }

    try {
      const replyText = await generateWithModelFallback({
        ai,
        messages: multimodalMessages,
        systemInstruction: effectiveSystemInstruction,
        hasQuestionTutorContext: effectiveHasQuestionTutorContext,
      });
      if (!replyText) {
        const localRes = generateLocalTutorReply({
          userMessage: latestUserText,
          historyTurns,
          studentContext: effectiveStudentContext,
        });
        writeEvent({ mode: 'builtin_tutor', chunk: localRes.reply });
        writeEvent({ done: true, mode: 'builtin_tutor' });
      } else {
        writeEvent({ chunk: sanitizeAssistantOutput(replyText) });
        writeEvent({ done: true });
      }
      res.end();
    } catch {
      const localRes = generateLocalTutorReply({
        userMessage: latestUserText,
        historyTurns,
        studentContext: effectiveStudentContext,
      });
      writeEvent({ mode: 'builtin_tutor', chunk: localRes.reply });
      writeEvent({ done: true, mode: 'builtin_tutor' });
      res.end();
    }
  });

  app.post('/api/ai/learning-roadmap', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Hệ thống đang bận. Vui lòng thử lại sau 1 phút.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      subject?: CourseSubject;
      targetType?: 'class' | 'student';
      targetName?: string;
      goal?: string;
      durationWeeks?: number;
      customInstructions?: string;
      telemetry?: RoadmapTelemetrySummary;
      selectedResources?: Array<{
        id?: string;
        title?: string;
        category?: string;
        topics?: string[];
        summary?: string;
        contentText?: string;
      }>;
    };

    const subject: CourseSubject =
      body.subject && VALID_SUBJECTS.includes(body.subject) ? body.subject : 'blockly';
    const targetType = body.targetType === 'student' ? 'student' : 'class';
    const targetName = sanitizeContextString(body.targetName, 120);
    if (!targetName) {
      res.status(400).json({ error: 'Thiếu thông tin lớp hoặc học sinh.' });
      return;
    }

    const durationWeeks = Math.max(1, Math.min(8, Math.round(Number(body.durationWeeks) || 4)));
    const goal = sanitizeContextString(body.goal, 200) || 'Ôn tập HKICO';
    const customInstructions = sanitizeContextString(body.customInstructions, 600);
    const resources = Array.isArray(body.selectedResources) ? body.selectedResources.slice(0, 10) : [];

    const fallback = buildDeterministicFallbackRoadmap({
      subject,
      targetType,
      targetName,
      goal,
      durationWeeks,
      customInstructions,
      telemetry: (body.telemetry ?? {}) as RoadmapTelemetrySummary,
      selectedResources: resources.map((r, idx) => ({
        id: r.id,
        title: sanitizeContextString(r.title, 140) || `Tài liệu #${idx + 1}`,
        category: sanitizeContextString(r.category, 40),
        topics: Array.isArray(r.topics) ? r.topics.slice(0, 6) : [],
        summary: sanitizeContextString(r.summary, 300),
        contentText: sanitizeContextString(r.contentText, 600),
      })),
    });

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.json({ roadmap: fallback, model: 'hkico-resource-synthesizer', fallbackUsed: true });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const prompt = `Xây dựng lộ trình ôn tập ${durationWeeks} tuần ngắn gọn, thực tế cho ${
        targetType === 'class' ? 'lớp' : 'học sinh'
      } "${targetName}" môn ${SUBJECT_NAMES[subject]}. Mục tiêu: ${goal}.`;
      const roadmapSchema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summaryVi: { type: Type.STRING },
          strengthsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
          focusGapsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
          weakTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
          weeks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                weekNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                objective: { type: Type.STRING },
                focusTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedResources: { type: Type.ARRAY, items: { type: Type.STRING } },
                practiceDrill: {
                  type: Type.OBJECT,
                  properties: {
                    blueprintId: { type: Type.STRING },
                    difficultyPreset: { type: Type.STRING },
                    topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                    note: { type: Type.STRING },
                  },
                  required: ['blueprintId', 'difficultyPreset', 'topics', 'note'],
                },
                teacherActionNote: { type: Type.STRING },
              },
              required: [
                'weekNumber',
                'title',
                'objective',
                'focusTopics',
                'recommendedResources',
                'practiceDrill',
                'teacherActionNote',
              ],
            },
          },
        },
        required: ['title', 'summaryVi', 'strengthsVi', 'focusGapsVi', 'weakTopics', 'weeks'],
      };
      const response = await ai.models.generateContent({
        model: PRIMARY_CHAT_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: roadmapSchema,
        },
      });
      const rawText = response.text?.trim();
      if (rawText) {
        res.json({ roadmap: JSON.parse(rawText), model: PRIMARY_CHAT_MODEL });
        return;
      }
    } catch {
      // Fallback below
    }

    res.json({ roadmap: fallback, model: 'hkico-resource-synthesizer', fallbackUsed: true });
  });

  app.post('/api/ai/scan-document', async (req, res) => {
    const decoded = await verifyFirebaseIdToken(req.headers.authorization);
    if (!decoded || decoded.isAnonymous) {
      res.status(401).json({
        error: 'Chỉ tài khoản Giáo viên hoặc Admin mới được phép quét tài liệu.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      title?: unknown;
      subject?: unknown;
      category?: unknown;
      summary?: unknown;
      contentText?: unknown;
    };

    const title = sanitizeContextString(body.title, 160);
    const subject: CourseSubject =
      typeof body.subject === 'string' && VALID_SUBJECTS.includes(body.subject as CourseSubject)
        ? (body.subject as CourseSubject)
        : 'blockly';
    const contentText = sanitizeContextString(body.contentText, 12000);

    if (title.length < 2 || contentText.length < 10) {
      res.status(400).json({ error: 'Tiêu đề hoặc nội dung tài liệu quá ngắn.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.json({
        audit: {
          verdict: 'classroom_only',
          detectedCompetition: `Tài liệu ${subject.toUpperCase()}`,
          confidence: 80,
          reasonVi: 'Đã lưu vào tài liệu lớp học (chưa cấu hình GEMINI_API_KEY để quét tự động).',
        },
        model: 'offline-fallback',
        scannedAt: new Date().toISOString(),
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const auditPrompt = `Kiểm định tài liệu học tập môn ${subject.toUpperCase()} tiêu đề "${title}". Nội dung: """${contentText.slice(
        0,
        6000
      )}""". Phân loại: 'approved_common' (chuẩn HKICO), 'classroom_only' (tài liệu lớp riêng), hoặc 'rejected' (spam/không phù hợp).`;
      const response = await ai.models.generateContent({
        model: PRIMARY_CHAT_MODEL,
        contents: auditPrompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING, enum: ['approved_common', 'classroom_only', 'rejected'] },
              detectedCompetition: { type: Type.STRING },
              confidence: { type: Type.INTEGER },
              reasonVi: { type: Type.STRING },
            },
            required: ['verdict', 'detectedCompetition', 'confidence', 'reasonVi'],
          },
        },
      });
      const rawText = response.text?.trim();
      if (rawText) {
        res.json({
          audit: JSON.parse(rawText),
          model: PRIMARY_CHAT_MODEL,
          scannedAt: new Date().toISOString(),
        });
        return;
      }
    } catch {
      // Fallback
    }

    res.json({
      audit: {
        verdict: 'classroom_only',
        detectedCompetition: `Tài liệu ${subject.toUpperCase()}`,
        confidence: 70,
        reasonVi: 'Chuyển về tài liệu lớp học do máy chủ AI tạm bận.',
      },
      model: 'offline-fallback',
      scannedAt: new Date().toISOString(),
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint không tồn tại trên máy chủ.',
    });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`HKICO Arena server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
