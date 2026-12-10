import { normalizePathname, VALID_SPA_PATHS } from '../src/utils/appRoutes';
import { CourseSubject } from '../src/types/exam';
import {
  containsForbiddenOutputLeak,
  evaluateUserChatGuardrail,
  SAFE_REFUSAL_MESSAGES,
  sanitizeAssistantOutput,
  sanitizeContextString,
  SerializedQuestionContext,
} from '../src/utils/chatGuardrails';
import {
  buildTrainedQuestionSystemBrief,
  getTrainedKnowledgeStats,
  resolveQuestionQueryFromKnowledgeBase,
} from '../src/utils/chatbotKnowledge';
import {
  buildDeterministicFallbackRoadmap,
  RoadmapTelemetrySummary,
} from '../src/utils/knowledgeRoadmapUtils';
import {
  type CodingLabDifficulty,
  type GeneratedCodingExerciseDto,
  SUBJECT_CODING_TOPICS,
  synthesizeParametricExercises,
  verifyGeneratedExercise,
} from '../src/utils/codingLabAiGenerator';
import {
  buildFallbackQuizFromDocumentText,
  sanitizeDocQuizQuestions,
} from '../src/utils/docQuizUtils';
import { sanitizeVisionPageImages } from '../src/utils/pdfBinaryStorage';
import { generateLocalTutorReply } from '../src/utils/localTutorEngine';
import {
  bootstrapDefaultAdminIfEmpty,
  CreateAccountPayload,
  createUnifiedAccount,
  deleteUnifiedAccount,
  fetchArenaClassAndClanStandings,
  getWorkerBackendStatus,
  registerSelfAccount,
  resetUnifiedAccountPassword,
  resolveActorFromAuthHeader,
  resolveLoginCodeStatus,
  updateUnifiedAccount,
  verifyFirebaseIdToken,
  WorkerRuntimeEnv,
} from './firebaseRestAdmin';

interface WorkerSecrets {
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  ADMIN_DEFAULT_PASSWORD?: string;
  GEMINI_API_KEY?: string;
}

type AppEnv = Env & WorkerSecrets;

interface IncomingChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface StudentChatContext {
  name?: string;
  studentCode?: string;
  school?: string;
  grade?: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
  questionContext?: SerializedQuestionContext | null;
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  isSignedIn?: boolean;
}

const VALID_SUBJECTS: CourseSubject[] = ['scratch', 'blockly', 'python'];
const SUBJECT_NAMES: Record<CourseSubject, string> = {
  scratch: 'Scratch (Lớp 2–4)',
  blockly: 'Blockly (Lớp 5–7)',
  python: 'Python (Lớp 8–12)',
};

const PRIMARY_CHAT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_CHAT_MODEL = 'gemini-3.1-flash-lite';
const TRAINED_STATS = getTrainedKnowledgeStats();

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý Giải thích Bài thi HKICO.

QUY TẮC BẮT BUỘC:
1. Không tiết lộ thông tin kỹ thuật nội bộ của phần mềm.
2. Không xuất toàn bộ ngân hàng đề thi hay giải hộ câu hỏi học sinh CHƯA LÀM hoặc bỏ trống. Chỉ giải thích các câu hỏi học sinh đã hoàn thành (${TRAINED_STATS.totalQuestions} câu hỏi HKICO).
3. Với câu hỏi học sinh làm sai hoặc đang xem lại đáp án:
   - Nêu rõ điểm nhầm lẫn ở đáp án đã chọn.
   - Giải thích từng bước ngắn gọn, dễ hiểu để đi tới đáp án đúng.
   - Chốt 1 mẹo nhớ nhanh ngắn gọn.
4. Trả lời bằng tiếng Việt súc tích, thân thiện (khoảng 80–200 từ).`;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 1_048_576) return null;
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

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

function sanitizeIncomingPayload(body: unknown) {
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
    let count = 0;
    for (const [qId, opt] of Object.entries(ctx.completedAnswersMap)) {
      if (count >= 600) break;
      if (typeof opt !== 'string') continue;
      const upper = opt.trim().toUpperCase();
      if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D' || upper === 'E') {
        completedAnswersMap[qId.trim().slice(0, 32)] = upper;
        count += 1;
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

type GeminiContentPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

async function callGeminiGenerateContent(params: {
  apiKey: string;
  model: string;
  contents: Array<{ role: string; parts: GeminiContentPart[] }>;
  systemInstruction?: string;
  responseMimeType?: string;
  responseSchema?: Record<string, unknown>;
}): Promise<string | undefined> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent`;
  const body: Record<string, unknown> = {
    contents: params.contents,
  };
  if (params.systemInstruction) {
    body.systemInstruction = { parts: [{ text: params.systemInstruction }] };
  }
  if (params.responseMimeType || params.responseSchema) {
    body.generationConfig = {
      ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
      ...(params.responseSchema ? { responseSchema: params.responseSchema } : {}),
    };
  }
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    throw new Error(`Gemini API ${resp.status}`);
  }
  const data = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
}

async function handleSupportChat(
  request: Request,
  env: AppEnv,
  ctx: ExecutionContext,
  streaming: boolean
): Promise<Response> {
  const body = await readJsonBody<unknown>(request);
  if (!body) {
    return jsonResponse({ error: 'Payload không hợp lệ.' }, 400);
  }
  const parsed = sanitizeIncomingPayload(body);
  if (parsed.messages.length === 0) {
    return jsonResponse({ error: 'Vui lòng nhập nội dung câu hỏi.' }, 400);
  }

  const sseResponse = (text: string, mode = 'ai') => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(': connected\n\n'));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: text, mode })}\n\n`));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, mode })}\n\n`));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  };

  const guardrail = evaluateUserChatGuardrail({
    message: parsed.latestUserText,
    allowedSubjects: parsed.allowedSubjects,
    isAdmin: parsed.isAdmin,
  });
  if (guardrail.blocked) {
    return streaming
      ? sseResponse(guardrail.refusalVi)
      : jsonResponse({ reply: guardrail.refusalVi, blockedCategory: guardrail.category });
  }

  const knowledgeHit = resolveQuestionQueryFromKnowledgeBase({
    userMessage: parsed.latestUserText,
    activeSubject: parsed.studentContext.activeSubject,
    allowedSubjects: parsed.allowedSubjects,
    isAdmin: parsed.isAdmin,
    isSignedIn: parsed.studentContext.isSignedIn,
    completedQuestionIds: parsed.studentContext.completedQuestionIds,
    completedAnswersMap: parsed.studentContext.completedAnswersMap,
    explicitQuestionContext: parsed.studentContext.questionContext,
  });

  if (
    knowledgeHit.status === 'unauthorized_course' ||
    knowledgeHit.status === 'unattempted_locked'
  ) {
    const msg = sanitizeAssistantOutput(knowledgeHit.refusalVi);
    return streaming
      ? sseResponse(msg)
      : jsonResponse({ reply: msg, blockedCategory: knowledgeHit.status });
  }
  if (knowledgeHit.status === 'ambiguous_exam') {
    const msg = sanitizeAssistantOutput(knowledgeHit.promptVi);
    return streaming ? sseResponse(msg) : jsonResponse({ reply: msg });
  }
  if (knowledgeHit.status === 'out_of_range') {
    const msg = sanitizeAssistantOutput(knowledgeHit.messageVi);
    return streaming ? sseResponse(msg) : jsonResponse({ reply: msg });
  }

  const effectiveSystemInstruction =
    knowledgeHit.status === 'matched_completed'
      ? `${parsed.systemInstruction}${buildTrainedQuestionSystemBrief(knowledgeHit)}`
      : parsed.systemInstruction;
  const effectiveStudentContext: StudentChatContext =
    knowledgeHit.status === 'matched_completed'
      ? { ...parsed.studentContext, questionContext: knowledgeHit.questionContext }
      : parsed.studentContext;

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const localRes = generateLocalTutorReply({
      userMessage: parsed.latestUserText,
      historyTurns: parsed.historyTurns,
      studentContext: effectiveStudentContext,
    });
    return streaming
      ? sseResponse(localRes.reply, 'builtin_tutor')
      : jsonResponse({ reply: localRes.reply, mode: 'builtin_tutor' });
  }

  if (streaming) {
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();

    const writeEvent = async (payload: Record<string, unknown>) => {
      await writer.write(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
    };

    const runStream = async () => {
      try {
        await writer.write(encoder.encode(': connected\n\n'));
        for (const model of [PRIMARY_CHAT_MODEL, FALLBACK_CHAT_MODEL]) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;
            const resp = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
              },
              body: JSON.stringify({
                contents: parsed.messages,
                systemInstruction: { parts: [{ text: effectiveSystemInstruction }] },
              }),
            });
            if (!resp.ok || !resp.body) continue;

            const reader = resp.body.getReader();
            const decoder = new TextDecoder();
            let buf = '';
            let emitted = 0;
            let acc = '';

            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buf += decoder.decode(value, { stream: true });
              const lines = buf.split('\n');
              buf = lines.pop() ?? '';
              for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                try {
                  const chunkObj = JSON.parse(line.slice(6)) as {
                    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
                  };
                  const piece =
                    chunkObj.candidates?.[0]?.content?.parts
                      ?.map((p) => p.text ?? '')
                      .join('') ?? '';
                  if (piece) {
                    acc += piece;
                    if (containsForbiddenOutputLeak(acc)) {
                      await writeEvent({ replace: SAFE_REFUSAL_MESSAGES.software_internals });
                      await writeEvent({ done: true });
                      return;
                    }
                    emitted += piece.length;
                    await writeEvent({ chunk: piece });
                  }
                } catch {
                  // Ignore partial SSE chunk
                }
              }
            }
            if (emitted > 0) {
              await writeEvent({ done: true });
              return;
            }
          } catch {
            // Try fallback model
          }
        }

        const localRes = generateLocalTutorReply({
          userMessage: parsed.latestUserText,
          historyTurns: parsed.historyTurns,
          studentContext: effectiveStudentContext,
        });
        await writeEvent({ chunk: localRes.reply, mode: 'builtin_tutor' });
        await writeEvent({ done: true, mode: 'builtin_tutor' });
      } finally {
        await writer.close().catch(() => {});
      }
    };

    ctx.waitUntil(runStream());
    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  }

  for (const model of [PRIMARY_CHAT_MODEL, FALLBACK_CHAT_MODEL]) {
    try {
      const reply = await callGeminiGenerateContent({
        apiKey,
        model,
        contents: parsed.messages,
        systemInstruction: effectiveSystemInstruction,
      });
      if (reply) {
        return jsonResponse({ reply: sanitizeAssistantOutput(reply), mode: 'ai' });
      }
    } catch {
      // Try fallback model
    }
  }

  const localRes = generateLocalTutorReply({
    userMessage: parsed.latestUserText,
    historyTurns: parsed.historyTurns,
    studentContext: effectiveStudentContext,
  });
  return jsonResponse({ reply: localRes.reply, mode: 'builtin_tutor' });
}

async function handleApiRequest(
  request: Request,
  env: AppEnv,
  ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const runtimeEnv: WorkerRuntimeEnv = env;

  if (method === 'GET' && path === '/api/accounts/status') {
    return jsonResponse(await getWorkerBackendStatus(runtimeEnv));
  }

  if (method === 'POST' && path === '/api/auth/resolve-code') {
    const body = await readJsonBody<{ code?: string }>(request);
    const resolved = await resolveLoginCodeStatus(
      runtimeEnv,
      typeof body?.code === 'string' ? body.code : ''
    );
    return jsonResponse(resolved, resolved.ok ? 200 : 400);
  }

  if (method === 'POST' && path === '/api/auth/bootstrap-admin') {
    const res = await bootstrapDefaultAdminIfEmpty(runtimeEnv);
    return jsonResponse(res, res.ok ? 200 : 503);
  }

  if (method === 'POST' && path === '/api/auth/register') {
    const payload = await readJsonBody<{
      role?: string;
      fullName?: string;
      password?: string;
      grade?: string;
      school?: string;
      phone?: string;
      linkedStudentCode?: string;
      acceptedTerms?: boolean;
    }>(request);
    if (!payload) {
      return jsonResponse({ ok: false, errorVi: 'Dữ liệu đăng ký không hợp lệ.' }, 400);
    }
    const res = await registerSelfAccount(runtimeEnv, {
      role: String(payload.role ?? ''),
      fullName: String(payload.fullName ?? ''),
      password: String(payload.password ?? ''),
      grade: payload.grade,
      school: payload.school,
      phone: payload.phone,
      linkedStudentCode: payload.linkedStudentCode,
      acceptedTerms: Boolean(payload.acceptedTerms),
    });
    return jsonResponse(res, res.ok ? 200 : res.status);
  }

  if (method === 'GET' && path === '/api/auth/me') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse(
        {
          ok: false,
          reason: authRes.reason ?? 'unauthorized',
          errorVi: authRes.errorVi,
        },
        authRes.status
      );
    }
    return jsonResponse({
      ok: true,
      uid: authRes.actor.uid,
      profile: authRes.profile,
    });
  }

  if (method === 'GET' && path === '/api/arena/standings') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse({ ok: false, errorVi: authRes.errorVi }, authRes.status);
    }
    const standings = await fetchArenaClassAndClanStandings(
      runtimeEnv,
      authRes.authCtx,
      authRes.actor,
      authRes.profile
    );
    return jsonResponse(standings, 200);
  }

  if (method === 'POST' && path === '/api/accounts/create') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse({ ok: false, errorVi: authRes.errorVi }, authRes.status);
    }
    const payload = await readJsonBody<CreateAccountPayload>(request);
    if (!payload) return jsonResponse({ ok: false, errorVi: 'Dữ liệu không hợp lệ.' }, 400);
    const created = await createUnifiedAccount(authRes.authCtx, authRes.actor, payload);
    return jsonResponse(created, created.ok ? 200 : created.status);
  }

  if (method === 'POST' && path === '/api/accounts/batch-students') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse({ ok: false, errorVi: authRes.errorVi }, authRes.status);
    }
    const body = await readJsonBody<{
      rows?: CreateAccountPayload[];
      defaultClassId?: string;
    }>(request);
    const rows = Array.isArray(body?.rows) ? body.rows : [];
    const defaultClassId =
      typeof body?.defaultClassId === 'string' ? body.defaultClassId.trim() : '';
    if (rows.length === 0 || rows.length > 100) {
      return jsonResponse(
        { ok: false, errorVi: 'Danh sách tạo hàng loạt cần từ 1 đến 100 học sinh.' },
        400
      );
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
      const created = await createUnifiedAccount(authRes.authCtx, authRes.actor, {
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
    return jsonResponse({
      ok: successCount > 0,
      successCount,
      failedCount: results.length - successCount,
      results,
    });
  }

  if (method === 'POST' && path === '/api/accounts/update') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse({ ok: false, errorVi: authRes.errorVi }, authRes.status);
    }
    const body = await readJsonBody<{ uid?: string; patch?: Record<string, unknown> }>(
      request
    );
    const targetUid = typeof body?.uid === 'string' ? body.uid.trim() : '';
    if (!targetUid) return jsonResponse({ ok: false, errorVi: 'Thiếu uid tài khoản.' }, 400);
    const updated = await updateUnifiedAccount(
      authRes.authCtx,
      authRes.actor,
      targetUid,
      (body?.patch ?? {}) as Record<string, unknown>
    );
    return jsonResponse(updated, updated.ok ? 200 : updated.status);
  }

  if (method === 'POST' && path === '/api/accounts/reset-password') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse({ ok: false, errorVi: authRes.errorVi }, authRes.status);
    }
    const body = await readJsonBody<{ uid?: string; newPassword?: string }>(request);
    const targetUid = typeof body?.uid === 'string' ? body.uid.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
    if (!targetUid) return jsonResponse({ ok: false, errorVi: 'Thiếu uid tài khoản.' }, 400);
    const reset = await resetUnifiedAccountPassword(
      authRes.authCtx,
      authRes.actor,
      targetUid,
      newPassword
    );
    return jsonResponse(reset, reset.ok ? 200 : reset.status);
  }

  if (method === 'POST' && path === '/api/accounts/delete') {
    const authRes = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!authRes.ok) {
      return jsonResponse({ ok: false, errorVi: authRes.errorVi }, authRes.status);
    }
    const body = await readJsonBody<{ uid?: string }>(request);
    const targetUid = typeof body?.uid === 'string' ? body.uid.trim() : '';
    if (!targetUid) return jsonResponse({ ok: false, errorVi: 'Thiếu uid tài khoản.' }, 400);
    const deleted = await deleteUnifiedAccount(authRes.authCtx, authRes.actor, targetUid);
    return jsonResponse(deleted, deleted.ok ? 200 : deleted.status);
  }

  if (method === 'POST' && path === '/api/support-chat') {
    return handleSupportChat(request, env, ctx, false);
  }

  if (method === 'POST' && path === '/api/support-chat/stream') {
    return handleSupportChat(request, env, ctx, true);
  }

  if (method === 'POST' && path === '/api/ai/learning-roadmap') {
    const body = await readJsonBody<{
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
    }>(request);

    const subject: CourseSubject =
      body?.subject && VALID_SUBJECTS.includes(body.subject) ? body.subject : 'blockly';
    const targetType = body?.targetType === 'student' ? 'student' : 'class';
    const targetName = sanitizeContextString(body?.targetName, 120);
    if (!targetName) {
      return jsonResponse({ error: 'Thiếu thông tin lớp hoặc học sinh.' }, 400);
    }
    const durationWeeks = Math.max(1, Math.min(8, Math.round(Number(body?.durationWeeks) || 4)));
    const goal = sanitizeContextString(body?.goal, 200) || 'Ôn tập HKICO';
    const customInstructions = sanitizeContextString(body?.customInstructions, 600);
    const resources = Array.isArray(body?.selectedResources)
      ? body.selectedResources.slice(0, 10)
      : [];

    const fallback = buildDeterministicFallbackRoadmap({
      subject,
      targetType,
      targetName,
      goal,
      durationWeeks,
      customInstructions,
      telemetry: (body?.telemetry ?? {}) as RoadmapTelemetrySummary,
      selectedResources: resources.map((r, idx) => ({
        id: r.id,
        title: sanitizeContextString(r.title, 140) || `Tài liệu #${idx + 1}`,
        category: sanitizeContextString(r.category, 40),
        topics: Array.isArray(r.topics) ? r.topics.slice(0, 6) : [],
        summary: sanitizeContextString(r.summary, 300),
        contentText: sanitizeContextString(r.contentText, 600),
      })),
    });

    const apiKey = env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      try {
        const rawText = await callGeminiGenerateContent({
          apiKey,
          model: PRIMARY_CHAT_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Xây dựng lộ trình ôn tập ${durationWeeks} tuần ngắn gọn cho ${
                    targetType === 'class' ? 'lớp' : 'học sinh'
                  } "${targetName}" môn ${SUBJECT_NAMES[subject]}. Mục tiêu: ${goal}.`,
                },
              ],
            },
          ],
          responseMimeType: 'application/json',
        });
        if (rawText) {
          return jsonResponse({ roadmap: JSON.parse(rawText), model: PRIMARY_CHAT_MODEL });
        }
      } catch {
        // Fallback below
      }
    }

    return jsonResponse({
      roadmap: fallback,
      model: 'hkico-resource-synthesizer',
      fallbackUsed: true,
    });
  }

  if (method === 'POST' && path === '/api/ai/generate-coding-exercises') {
    const body = await readJsonBody<{
      subject?: CourseSubject;
      topicId?: string;
      difficulty?: CodingLabDifficulty | 'all';
      count?: number;
      customPrompt?: string;
    }>(request);

    const subject: CourseSubject =
      body?.subject && VALID_SUBJECTS.includes(body.subject) ? body.subject : 'blockly';
    const topics = SUBJECT_CODING_TOPICS[subject];
    const requestedTopicId = sanitizeContextString(body?.topicId, 40) || 'all';
    const matchedTopic = topics.find((t) => t.id === requestedTopicId);
    const topicId = matchedTopic ? matchedTopic.id : 'all';
    const validDiffs: Array<CodingLabDifficulty | 'all'> = [
      'all',
      'Cơ bản',
      'Trung bình',
      'Nâng cao',
    ];
    const difficulty: CodingLabDifficulty | 'all' =
      body?.difficulty && validDiffs.includes(body.difficulty) ? body.difficulty : 'all';
    const count = Math.max(1, Math.min(3, Math.floor(Number(body?.count) || 2)));
    const customPrompt = sanitizeContextString(body?.customPrompt, 220);

    const verifiedFromGemini: GeneratedCodingExerciseDto[] = [];
    const apiKey = env.GEMINI_API_KEY?.trim();

    if (apiKey) {
      try {
        const schemaGuide =
          subject === 'python'
            ? `Mỗi phần tử JSON cần có: { "title", "difficulty": "Cơ bản"|"Trung bình"|"Nâng cao", "goal", "steps": string[], "hints": string[], "starterPython": string, "solutionPython": string, "checks": [{"kind":"python_output","label":string,"index":number,"expected":string}] }. Chỉ dùng Python cơ bản (biến, //, %, chuỗi/slice, list, range, for, while, if/elif/else, def, print).`
            : subject === 'blockly'
            ? `Mỗi phần tử JSON cần có: { "title", "difficulty": "Cơ bản"|"Trung bình"|"Nâng cao", "goal", "steps": string[], "hints": string[], "starterBlockly": Block[], "solutionBlockly": Block[], "checks": [{"kind":"blockly_var","label":string,"varName":string,"expected":number} | {"kind":"blockly_output","label":string,"index":number,"expected":string}] }. Loại Block hợp lệ: set_var(varName,expr), change_var(varName,expr), count_loop(loopVar,from,to,by,children), repeat(times,children), if_compare(varName,op,compareValue,children), print(expr).`
            : `Mỗi phần tử JSON cần có: { "title", "difficulty": "Cơ bản"|"Trung bình"|"Nâng cao", "goal", "steps": string[], "hints": string[], "starterScratch": Block[], "solutionScratch": Block[], "checks": [{"kind":"scratch_x"|"scratch_y","label":string,"expected":number} | {"kind":"scratch_var","label":string,"varName":string,"expected":number} | {"kind":"scratch_say_last","label":string,"expected":string} | {"kind":"scratch_pen_count","label":string,"expected":number}] }. Loại Block hợp lệ: go_to(x,y), move(steps), turn_right(degrees), turn_left(degrees), pen_down, pen_up, set_var(varName,value), change_var(varName,value), say(text), repeat(times,children).`;

        const promptText = [
          `Tạo đúng ${count} bài tập thực hành lập trình HKICO môn ${SUBJECT_NAMES[subject]} bằng tiếng Việt.`,
          matchedTopic ? `Chủ đề bắt buộc: ${matchedTopic.label} (${matchedTopic.description}).` : '',
          difficulty !== 'all' ? `Độ khó: ${difficulty}.` : '',
          customPrompt ? `Yêu cầu thêm từ người học: ${customPrompt}` : '',
          `Trả về JSON dạng { "exercises": [...] }. ${schemaGuide}`,
          `Đảm bảo solution chạy ra đúng 100% giá trị trong checks.`,
        ]
          .filter(Boolean)
          .join('\n');

        const rawText = await callGeminiGenerateContent({
          apiKey,
          model: PRIMARY_CHAT_MODEL,
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          responseMimeType: 'application/json',
        });

        if (rawText) {
          const parsed = JSON.parse(rawText) as { exercises?: unknown[] };
          const list = Array.isArray(parsed?.exercises) ? parsed.exercises : [];
          const now = Date.now();
          for (let i = 0; i < list.length && verifiedFromGemini.length < count; i += 1) {
            const raw = list[i] as Partial<GeneratedCodingExerciseDto>;
            const fallbackTopic = matchedTopic ?? topics[i % topics.length];
            const normalized: GeneratedCodingExerciseDto = {
              id: `gem-${subject}-${now.toString(36)}-${i}`,
              subject,
              topicId: fallbackTopic.id,
              topicLabel: fallbackTopic.label,
              chapterId: fallbackTopic.chapterId,
              title: sanitizeContextString(raw.title, 120),
              difficulty:
                raw.difficulty === 'Cơ bản' ||
                raw.difficulty === 'Trung bình' ||
                raw.difficulty === 'Nâng cao'
                  ? raw.difficulty
                  : difficulty === 'all'
                  ? 'Trung bình'
                  : difficulty,
              goal: sanitizeContextString(raw.goal, 260),
              steps: Array.isArray(raw.steps)
                ? raw.steps
                    .map((s) => sanitizeContextString(s, 180))
                    .filter(Boolean)
                    .slice(0, 5)
                : [],
              hints: Array.isArray(raw.hints)
                ? raw.hints
                    .map((h) => sanitizeContextString(h, 180))
                    .filter(Boolean)
                    .slice(0, 3)
                : [],
              source: 'gemini',
              createdAt: now,
              starterScratch: raw.starterScratch,
              solutionScratch: raw.solutionScratch,
              starterBlockly: raw.starterBlockly,
              solutionBlockly: raw.solutionBlockly,
              starterPython:
                typeof raw.starterPython === 'string' ? raw.starterPython.slice(0, 2000) : undefined,
              solutionPython:
                typeof raw.solutionPython === 'string'
                  ? raw.solutionPython.slice(0, 2000)
                  : undefined,
              checks: Array.isArray(raw.checks) ? raw.checks : [],
            };
            if (verifyGeneratedExercise(normalized)) {
              verifiedFromGemini.push(normalized);
            }
          }
        }
      } catch {
        // Fall through to deterministic verified synthesizer
      }
    }

    const needed = count - verifiedFromGemini.length;
    const synthesized =
      needed > 0
        ? synthesizeParametricExercises({
            subject,
            topicId,
            difficulty,
            count: needed,
            seed: Date.now() + Math.floor(Math.random() * 10000),
            customPrompt,
          })
        : [];

    const exercises = [...verifiedFromGemini, ...synthesized];
    return jsonResponse({
      exercises,
      source: verifiedFromGemini.length > 0 ? 'gemini' : 'synthesizer',
      verifiedCount: exercises.length,
    });
  }

  if (method === 'POST' && path === '/api/ai/generate-quiz-from-doc') {
    const actor = await resolveActorFromAuthHeader(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!actor.ok) {
      return jsonResponse(
        { ok: false, error: actor.errorVi || 'Vui lòng đăng nhập bằng tài khoản Giáo viên hoặc Admin.' },
        actor.status || 401
      );
    }
    if (actor.actor.role !== 'superadmin' && actor.actor.role !== 'teacher') {
      return jsonResponse(
        { ok: false, error: 'Chỉ Quản trị viên hoặc Giáo viên mới được quyền tạo Quiz từ tài liệu.' },
        403
      );
    }

    const body = await readJsonBody<{
      title?: unknown;
      subject?: unknown;
      contentText?: unknown;
      questionCount?: unknown;
      difficulty?: unknown;
      pageImages?: unknown;
      partContext?: unknown;
    }>(request);

    const title = sanitizeContextString(body?.title, 180);
    const subject: CourseSubject =
      typeof body?.subject === 'string' && VALID_SUBJECTS.includes(body.subject as CourseSubject)
        ? (body.subject as CourseSubject)
        : 'blockly';
    const contentText = sanitizeContextString(body?.contentText, 12000);
    const partContext = sanitizeContextString(body?.partContext, 160);
    const visionPages = sanitizeVisionPageImages(body?.pageImages, 4, 240_000);
    const questionCount = Math.max(3, Math.min(20, Math.round(Number(body?.questionCount) || 8)));
    const difficulty: 'foundation' | 'intermediate' | 'olympiad' =
      body?.difficulty === 'foundation' ||
      body?.difficulty === 'intermediate' ||
      body?.difficulty === 'olympiad'
        ? body.difficulty
        : 'intermediate';

    if (title.length < 2) {
      return jsonResponse({ ok: false, error: 'Vui lòng cung cấp tiêu đề tài liệu (≥ 2 ký tự).' }, 400);
    }

    let generated = [] as ReturnType<typeof sanitizeDocQuizQuestions>;
    const apiKey = env.GEMINI_API_KEY?.trim();

    if (apiKey && (contentText.length >= 20 || visionPages.length > 0)) {
      try {
        const diffVi =
          difficulty === 'foundation'
            ? 'Cơ bản (nền tảng)'
            : difficulty === 'olympiad'
            ? 'Nâng cao chuẩn Olympic HKICO'
            : 'Trung bình (vận dụng)';

        const promptText = [
          `Bạn là chuyên gia ra đề Olympic Tin học Quốc tế HKICO môn ${SUBJECT_NAMES[subject]}.`,
          `Dựa trực tiếp vào nội dung văn bản VÀ các hình ảnh trang tài liệu đính kèm (nếu có khối lệnh Scratch/Blockly/Python trong ảnh, hãy đọc kỹ từng khối lệnh và tự mô tả rõ logic trong câu hỏi để học sinh làm bài mà không bị thiếu ngữ cảnh), hãy tạo đúng ${questionCount} câu hỏi trắc nghiệm 4 đáp án (A, B, C, D) bằng tiếng Việt, độ khó: ${diffVi}.`,
          `Tiêu đề tài liệu: "${title}"`,
          partContext ? `Phạm vi phần đề cần tập trung: ${partContext}` : '',
          contentText
            ? `Nội dung văn bản trích xuất:\n"""${contentText.slice(0, 8500)}"""`
            : `Tài liệu dạng hình ảnh (${visionPages.length} trang mẫu đính kèm).`,
          `Yêu cầu định dạng JSON duy nhất dạng { "questions": [ { "prompt": string, "options": [{"letter":"A","text":string},{"letter":"B","text":string},{"letter":"C","text":string},{"letter":"D","text":string}], "correctAnswer": "A"|"B"|"C"|"D", "topic": "loops"|"lists"|"text"|"logic"|"math"|"variables"|"functions"|"colour_turtle"|"blockly_core", "difficulty": "${difficulty}", "explanationVi": string, "commonMistakeVi": string } ] }.`,
          `Đảm bảo mỗi câu hỏi tự đầy đủ thông tin để giải được, không trùng lặp câu hỏi, chỉ có 1 đáp án đúng duy nhất đã kiểm chứng bằng tính toán từng bước, lời giải thích ngắn gọn rõ ràng, không dùng ký tự markdown thô rườm rà.`,
        ]
          .filter(Boolean)
          .join('\n');

        const userParts: GeminiContentPart[] = [{ text: promptText }];
        for (const img of visionPages) {
          userParts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64Data,
            },
          });
        }

        const rawText = await callGeminiGenerateContent({
          apiKey,
          model: PRIMARY_CHAT_MODEL,
          contents: [{ role: 'user', parts: userParts }],
          responseMimeType: 'application/json',
        });

        if (rawText) {
          const parsed = JSON.parse(rawText) as { questions?: unknown[] };
          generated = sanitizeDocQuizQuestions(parsed?.questions, subject, questionCount);
        }
      } catch {
        // Fall back to deterministic generator below
      }
    }

    const usedGemini = generated.length > 0;
    if (generated.length < questionCount) {
      const topUp = buildFallbackQuizFromDocumentText({
        title,
        subject,
        contentText,
        count: questionCount - generated.length,
        difficulty,
      });
      generated = [...generated, ...topUp].map((q, idx) => ({
        ...q,
        number: idx + 1,
      }));
    }

    return jsonResponse({
      ok: true,
      source: usedGemini ? 'gemini' : 'fallback',
      suggestedTitle: `Quiz · ${title}`.slice(0, 180),
      durationMinutes: questionCount === 20 ? 60 : Math.max(10, Math.min(45, questionCount * 2)),
      questions: generated.slice(0, questionCount),
    });
  }

  if (method === 'POST' && path === '/api/ai/scan-document') {
    const decoded = await verifyFirebaseIdToken(
      runtimeEnv,
      request.headers.get('authorization')
    );
    if (!decoded || decoded.isAnonymous) {
      return jsonResponse(
        { error: 'Chỉ tài khoản Giáo viên hoặc Admin mới được phép quét tài liệu.' },
        401
      );
    }
    const body = await readJsonBody<{
      title?: unknown;
      subject?: unknown;
      contentText?: unknown;
    }>(request);
    const title = sanitizeContextString(body?.title, 160);
    const subject: CourseSubject =
      typeof body?.subject === 'string' && VALID_SUBJECTS.includes(body.subject as CourseSubject)
        ? (body.subject as CourseSubject)
        : 'blockly';
    const contentText = sanitizeContextString(body?.contentText, 12000);
    if (title.length < 2 || contentText.length < 10) {
      return jsonResponse({ error: 'Tiêu đề hoặc nội dung tài liệu quá ngắn.' }, 400);
    }

    const apiKey = env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      try {
        const rawText = await callGeminiGenerateContent({
          apiKey,
          model: PRIMARY_CHAT_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Kiểm định tài liệu học tập môn ${subject.toUpperCase()} tiêu đề "${title}". Nội dung: """${contentText.slice(
                    0,
                    6000
                  )}""". Trả về JSON { "verdict": "approved_common" | "classroom_only" | "rejected", "detectedCompetition": string, "confidence": number, "reasonVi": string }.`,
                },
              ],
            },
          ],
          responseMimeType: 'application/json',
        });
        if (rawText) {
          return jsonResponse({
            audit: JSON.parse(rawText),
            model: PRIMARY_CHAT_MODEL,
            scannedAt: new Date().toISOString(),
          });
        }
      } catch {
        // Fallback below
      }
    }

    return jsonResponse({
      audit: {
        verdict: 'classroom_only',
        detectedCompetition: `Tài liệu ${subject.toUpperCase()}`,
        confidence: 80,
        reasonVi: 'Đã lưu vào tài liệu lớp học.',
      },
      model: 'offline-fallback',
      scannedAt: new Date().toISOString(),
    });
  }

  return jsonResponse({ error: 'API endpoint không tồn tại.' }, 404);
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  'Content-Security-Policy-Report-Only':
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' data: blob:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.cloudfunctions.net wss://*.firebaseio.com https://cdn.jsdelivr.net; frame-src 'self' https://*.firebaseapp.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
};

function withSecurityHeaders(response: Response, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function buildNotFoundHtmlResponse(pathname: string): Response {
  const safePath = pathname.replace(/[<>&"']/g, '');
  const html = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>404 — Không tìm thấy trang | SteamLab TL</title>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F6F8FB;color:#0F172A;font-family:system-ui,-apple-system,sans-serif;padding:24px;">
    <main style="max-width:520px;width:100%;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:20px;padding:32px;text-align:center;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
      <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#0284C7;letter-spacing:0.06em;">MÃ LỖI 404</p>
      <h1 style="margin:0 0 12px;font-size:26px;font-weight:800;color:#0B2242;">Không tìm thấy đường dẫn</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
        Đường dẫn <code>${safePath}</code> không tồn tại trên hệ thống SteamLab TL · HKICO Arena.
      </p>
      <a href="/" style="display:inline-block;background:#0B2242;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:12px;">
        Về trang chủ SteamLab TL
      </a>
    </main>
  </body>
</html>`;
  return withSecurityHeaders(
    new Response(html, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  );
}

export default {
  async fetch(request: Request, env: AppEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const isLocalHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    const forwardedProto = request.headers.get('x-forwarded-proto');
    if (!isLocalHost && (url.protocol === 'http:' || forwardedProto === 'http')) {
      url.protocol = 'https:';
      return withSecurityHeaders(Response.redirect(url.toString(), 301));
    }

    if (url.pathname.startsWith('/api/')) {
      try {
        const response = await handleApiRequest(request, env, ctx);
        console.log(
          JSON.stringify({
            type: 'api_request',
            method: request.method,
            path: url.pathname,
            status: response.status,
          })
        );
        return withSecurityHeaders(response);
      } catch (error) {
        console.error(
          JSON.stringify({
            type: 'api_error',
            method: request.method,
            path: url.pathname,
            error: error instanceof Error ? error.message : String(error),
          })
        );
        return withSecurityHeaders(
          jsonResponse(
            {
              ok: false,
              errorVi: error instanceof Error ? error.message : 'Lỗi xử lý máy chủ.',
            },
            500
          )
        );
      }
    }

    const STATIC_HTML_ROUTES: Record<string, string> = {
      '/gioi-thieu': '/gioi-thieu.html',
      '/lien-he': '/lien-he.html',
      '/chinh-sach-bao-mat': '/chinh-sach-bao-mat.html',
      '/dieu-khoan-su-dung': '/dieu-khoan-su-dung.html',
    };

    const normalizedPath = normalizePathname(url.pathname);
    const mappedStaticHtml = STATIC_HTML_ROUTES[normalizedPath];
    if (mappedStaticHtml) {
      const staticReq = new Request(new URL(mappedStaticHtml, url.origin).toString(), {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: request.headers,
      });
      const staticRes = await env.ASSETS.fetch(staticReq);
      if (staticRes.status !== 404) {
        return withSecurityHeaders(staticRes, {
          'Content-Type': 'text/html; charset=utf-8',
        });
      }
    }

    const assetResponse = await env.ASSETS.fetch(request);
    if (assetResponse.status !== 404) {
      if (normalizedPath === '/llms.txt') {
        return withSecurityHeaders(assetResponse, {
          'Content-Type': 'text/plain; charset=utf-8',
        });
      }
      return withSecurityHeaders(assetResponse);
    }

    const lastSegment = normalizedPath.split('/').pop() ?? '';
    const hasFileExtension = lastSegment.includes('.');
    if (!hasFileExtension && VALID_SPA_PATHS.has(normalizedPath)) {
      const spaIndexRequest = new Request(new URL('/index.html', url.origin).toString(), {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: request.headers,
      });
      const spaResponse = await env.ASSETS.fetch(spaIndexRequest);
      return withSecurityHeaders(spaResponse);
    }

    return buildNotFoundHtmlResponse(url.pathname);
  },
} satisfies ExportedHandler<AppEnv>;
