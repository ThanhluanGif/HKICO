import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';
import {
  auth,
  db,
  formatFriendlyFirestoreError,
  OperationType,
  reportFirestoreListenerError,
  reportSoftFirestoreReadError,
} from '../firebase';
import {
  AiLearningRoadmap,
  CourseSubject,
  RoadmapTargetType,
  TeacherKnowledgeResource,
} from '../types/exam';
import {
  buildDocumentContentFingerprint,
  DocumentAuditResult,
  sanitizeDocumentAuditResult,
} from '../utils/documentAudit';
import {
  buildDeterministicFallbackRoadmap,
  GeneratedRoadmapDraft,
  KnowledgeResourceInput,
  RoadmapTelemetrySummary,
  sanitizeRoadmapDraft,
  validateKnowledgeResourceInput,
  validateSaveRoadmapMeta,
} from '../utils/knowledgeRoadmapUtils';
import {
  formatPdfChunkDocId,
  reassemblePdfChunksToBytes,
  splitPdfBytesIntoChunks,
} from '../utils/pdfBinaryStorage';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim()) {
    return val;
  }
  return new Date().toISOString();
}

function mapKnowledgeResourceDoc(
  id: string,
  data: Record<string, unknown>
): TeacherKnowledgeResource {
  return {
    id,
    title: String(data.title ?? ''),
    subject: (data.subject as CourseSubject) ?? 'blockly',
    category: (data.category as TeacherKnowledgeResource['category']) ?? 'lesson_note',
    summary: String(data.summary ?? ''),
    contentText: String(data.contentText ?? ''),
    diagramDataUrl: String(data.diagramDataUrl ?? ''),
    topics: Array.isArray(data.topics) ? (data.topics as TeacherKnowledgeResource['topics']) : [],
    scope: (data.scope as TeacherKnowledgeResource['scope']) ?? 'subject',
    classId: String(data.classId ?? ''),
    classCode: String(data.classCode ?? ''),
    studentAccountId: String(data.studentAccountId ?? ''),
    studentName: String(data.studentName ?? ''),
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? ''),
    authorRole: data.authorRole === 'superadmin' ? 'superadmin' : 'teacher',
    createdByUid: String(data.createdByUid ?? ''),
    ...(data.aiAuditStatus === 'approved_common' || data.aiAuditStatus === 'classroom_only'
      ? { aiAuditStatus: data.aiAuditStatus }
      : {}),
    ...(typeof data.aiAuditNote === 'string' && data.aiAuditNote.trim()
      ? { aiAuditNote: data.aiAuditNote.trim() }
      : {}),
    ...(typeof data.aiDetectedCompetition === 'string' && data.aiDetectedCompetition.trim()
      ? { aiDetectedCompetition: data.aiDetectedCompetition.trim() }
      : {}),
    ...(typeof data.aiScannedAt === 'string' && data.aiScannedAt.trim()
      ? { aiScannedAt: data.aiScannedAt.trim() }
      : {}),
    ...(data.hasPdfFile === true
      ? {
          hasPdfFile: true,
          pdfFileName: String(data.pdfFileName ?? '').trim(),
          pdfPageCount: Math.max(0, Number(data.pdfPageCount ?? 0) || 0),
          pdfChunkCount: Math.max(0, Number(data.pdfChunkCount ?? 0) || 0),
          pdfSizeBytes: Math.max(0, Number(data.pdfSizeBytes ?? 0) || 0),
        }
      : {}),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapLearningRoadmapDoc(
  id: string,
  data: Record<string, unknown>
): AiLearningRoadmap {
  return {
    id,
    title: String(data.title ?? ''),
    subject: (data.subject as CourseSubject) ?? 'blockly',
    targetType: data.targetType === 'student' ? 'student' : 'class',
    classId: String(data.classId ?? ''),
    classCode: String(data.classCode ?? ''),
    className: String(data.className ?? ''),
    studentAccountId: String(data.studentAccountId ?? ''),
    studentName: String(data.studentName ?? ''),
    goal: String(data.goal ?? ''),
    durationWeeks: Number(data.durationWeeks ?? 4),
    sourceResourceIds: Array.isArray(data.sourceResourceIds)
      ? data.sourceResourceIds.map(String)
      : [],
    summaryVi: String(data.summaryVi ?? ''),
    strengthsVi: Array.isArray(data.strengthsVi) ? data.strengthsVi.map(String) : [],
    focusGapsVi: Array.isArray(data.focusGapsVi) ? data.focusGapsVi.map(String) : [],
    weakTopics: Array.isArray(data.weakTopics)
      ? (data.weakTopics as AiLearningRoadmap['weakTopics'])
      : [],
    weeks: Array.isArray(data.weeks)
      ? (data.weeks as AiLearningRoadmap['weeks'])
      : [],
    teacherNotes: String(data.teacherNotes ?? ''),
    generatedByModel: String(data.generatedByModel ?? 'gemini-4-hydrogen'),
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? ''),
    authorRole: data.authorRole === 'superadmin' ? 'superadmin' : 'teacher',
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function saveKnowledgeResource(params: {
  input: KnowledgeResourceInput;
  authorId: string;
  authorName: string;
  authorRole: 'superadmin' | 'teacher';
  createdByUid: string;
  auditMeta?: {
    aiAuditStatus: 'approved_common' | 'classroom_only';
    aiAuditNote: string;
    aiDetectedCompetition: string;
    aiScannedAt: string;
  };
  pdfMeta?: {
    hasPdfFile: boolean;
    pdfFileName: string;
    pdfPageCount: number;
    pdfChunkCount: number;
    pdfSizeBytes: number;
  };
}): Promise<{ ok: true; id: string } | { ok: false; errorVi: string }> {
  const check = validateKnowledgeResourceInput(params.input);
  if (!check.ok) {
    return check;
  }
  const v = check.value;
  const isEdit = Boolean(params.input.id && params.input.id.trim());
  const resourceId = isEdit ? params.input.id!.trim() : generateDocId('res');
  const docRef = doc(db, 'knowledge_resources', resourceId);

  const auditFields = params.auditMeta
    ? {
        aiAuditStatus: params.auditMeta.aiAuditStatus,
        aiAuditNote: params.auditMeta.aiAuditNote.trim().slice(0, 400),
        aiDetectedCompetition: params.auditMeta.aiDetectedCompetition.trim().slice(0, 120),
        aiScannedAt: params.auditMeta.aiScannedAt.trim().slice(0, 64),
      }
    : {};

  const pdfFields = params.pdfMeta?.hasPdfFile
    ? {
        hasPdfFile: true,
        pdfFileName: params.pdfMeta.pdfFileName.trim().slice(0, 180),
        pdfPageCount: Math.max(1, Math.round(params.pdfMeta.pdfPageCount || 1)),
        pdfChunkCount: Math.max(1, Math.round(params.pdfMeta.pdfChunkCount || 1)),
        pdfSizeBytes: Math.max(1, Math.round(params.pdfMeta.pdfSizeBytes || 1)),
      }
    : {};

  try {
    if (isEdit) {
      await updateDoc(docRef, {
        title: v.title,
        subject: v.subject,
        category: v.category,
        summary: v.summary,
        contentText: v.contentText,
        diagramDataUrl: v.diagramDataUrl,
        topics: v.topics,
        scope: v.scope,
        classId: v.classId,
        classCode: v.classCode,
        studentAccountId: v.studentAccountId,
        studentName: v.studentName,
        ...auditFields,
        ...pdfFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: resourceId,
        title: v.title,
        subject: v.subject,
        category: v.category,
        summary: v.summary,
        contentText: v.contentText,
        diagramDataUrl: v.diagramDataUrl,
        topics: v.topics,
        scope: v.scope,
        classId: v.classId,
        classCode: v.classCode,
        studentAccountId: v.studentAccountId,
        studentName: v.studentName,
        authorId: params.authorRole === 'superadmin' ? 'SUPERADMIN' : params.authorId,
        authorName: params.authorName.trim().slice(0, 120) || 'Giáo viên HKICO',
        authorRole: params.authorRole,
        createdByUid: params.createdByUid || auth.currentUser?.uid || '',
        ...auditFields,
        ...pdfFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    invalidateFirestoreCachePrefix('kr:');
    return { ok: true, id: resourceId };
  } catch (error) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(error) };
  }
}

const storedPdfMemoryCache = new Map<string, Uint8Array>();

/**
 * Splits and uploads an original multi-page PDF into `knowledge_resources/{id}/pdf_chunks`.
 */
export async function uploadPdfBinaryForResource(params: {
  resourceId: string;
  bytes: Uint8Array;
  onProgress?: (uploadedChunks: number, totalChunks: number) => void;
}): Promise<
  | { ok: true; chunkCount: number; totalBytes: number }
  | { ok: false; errorVi: string }
> {
  const split = splitPdfBytesIntoChunks(params.bytes);
  if (!split.ok) return split;

  try {
    const chunks = split.chunks;
    const total = chunks.length;
    let completed = 0;

    // Upload in batches of 4 concurrent writes to stay fast and gentle on Firestore rate limits
    for (let i = 0; i < total; i += 4) {
      const batch = chunks.slice(i, i + 4);
      await Promise.all(
        batch.map((chunk) =>
          setDoc(
            doc(
              db,
              'knowledge_resources',
              params.resourceId,
              'pdf_chunks',
              formatPdfChunkDocId(chunk.index)
            ),
            {
              index: chunk.index,
              data: chunk.data,
              sizeBytes: chunk.sizeBytes,
              createdAt: serverTimestamp(),
            }
          )
        )
      );
      completed += batch.length;
      params.onProgress?.(completed, total);
    }

    storedPdfMemoryCache.set(params.resourceId, new Uint8Array(params.bytes));
    return { ok: true, chunkCount: total, totalBytes: split.totalBytes };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'tải dữ liệu PDF bảo vệ lên thư viện'),
    };
  }
}

/**
 * Loads and reassembles an uploaded multi-page PDF from `knowledge_resources/{id}/pdf_chunks`.
 * Results are cached in memory per session so re-opening the document is instantaneous.
 */
export async function loadStoredPdfBytes(
  resourceId: string
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; errorVi: string }> {
  const cleanId = resourceId.trim();
  if (!cleanId) {
    return { ok: false, errorVi: 'Thiếu mã tài liệu PDF.' };
  }
  const cached = storedPdfMemoryCache.get(cleanId);
  if (cached) {
    return { ok: true, bytes: new Uint8Array(cached) };
  }

  try {
    const snap = await getDocs(
      collection(db, 'knowledge_resources', cleanId, 'pdf_chunks')
    );
    const chunks = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        index: Number(data.index ?? 0),
        data: String(data.data ?? ''),
      };
    });
    const merged = reassemblePdfChunksToBytes(chunks);
    if (!merged.ok) return merged;

    // Keep memory cache bounded to 6 recent PDFs
    if (storedPdfMemoryCache.size >= 6) {
      const oldestKey = storedPdfMemoryCache.keys().next().value;
      if (oldestKey) storedPdfMemoryCache.delete(oldestKey);
    }
    storedPdfMemoryCache.set(cleanId, new Uint8Array(merged.bytes));
    return { ok: true, bytes: merged.bytes };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'tải tài liệu PDF bảo vệ'),
    };
  }
}

export async function requestAiDocumentAudit(params: {
  title: string;
  subject: CourseSubject;
  category: string;
  summary: string;
  contentText: string;
}): Promise<
  | { ok: true; result: DocumentAuditResult }
  | { ok: false; errorVi: string }
> {
  const token = await auth.currentUser?.getIdToken().catch(() => '');
  if (!token) {
    return {
      ok: false,
      errorVi: 'Phiên đăng nhập chưa xác thực. Vui lòng đăng nhập lại bằng tài khoản Giáo viên hoặc Superadmin.',
    };
  }

  const fingerprint = buildDocumentContentFingerprint({
    subject: params.subject,
    title: params.title,
    contentText: params.contentText,
  });

  try {
    const resp = await fetch('/api/ai/scan-document', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });

    const data = (await resp.json().catch(() => ({}))) as {
      audit?: unknown;
      model?: string;
      scannedAt?: string;
      error?: string;
    };

    if (!resp.ok || !data.audit) {
      return {
        ok: false,
        errorVi:
          data.error ||
          'Bộ kiểm định AI STTL chưa thể phân tích tài liệu lúc này. Vui lòng thử lại sau vài giây.',
      };
    }

    const result = sanitizeDocumentAuditResult(data.audit, {
      fingerprint,
      model: data.model,
      scannedAt: data.scannedAt,
    });
    return { ok: true, result };
  } catch {
    return {
      ok: false,
      errorVi: 'Mất kết nối tới máy chủ kiểm định AI STTL. Vui lòng kiểm tra mạng và thử lại.',
    };
  }
}

export async function deleteKnowledgeResource(
  resourceId: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    // Delete any attached PDF binary chunks BEFORE removing the parent doc so parent-based rules succeed
    try {
      const chunkSnap = await getDocs(
        collection(db, 'knowledge_resources', resourceId, 'pdf_chunks')
      );
      if (!chunkSnap.empty) {
        await Promise.all(chunkSnap.docs.map((d) => deleteDoc(d.ref)));
      }
    } catch {
      // Non-fatal if resource has no chunks or subcollection is empty
    }
    storedPdfMemoryCache.delete(resourceId);
    await deleteDoc(doc(db, 'knowledge_resources', resourceId));
    invalidateFirestoreCachePrefix('kr:');
    return { ok: true };
  } catch (error) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(error) };
  }
}

export async function saveLearningRoadmap(params: {
  id?: string;
  draft: GeneratedRoadmapDraft;
  subject: CourseSubject;
  targetType: RoadmapTargetType;
  classId: string;
  classCode: string;
  className: string;
  studentAccountId: string;
  studentName: string;
  goal: string;
  durationWeeks: number;
  sourceResourceIds: string[];
  teacherNotes: string;
  authorId: string;
  authorName: string;
  authorRole: 'superadmin' | 'teacher';
  createdByUid: string;
}): Promise<{ ok: true; id: string } | { ok: false; errorVi: string }> {
  const check = validateSaveRoadmapMeta({
    targetType: params.targetType,
    classId: params.classId,
    studentAccountId: params.studentAccountId,
    subject: params.subject,
    title: params.draft.title,
    weeks: params.draft.weeks,
  });
  if (!check.ok) {
    return check;
  }

  const isEdit = Boolean(params.id && params.id.trim());
  const roadmapId = isEdit ? params.id!.trim() : generateDocId('rmp');
  const docRef = doc(db, 'learning_roadmaps', roadmapId);
  const clampedWeeks = Math.max(1, Math.min(12, Math.round(params.durationWeeks || 4)));

  try {
    if (isEdit) {
      await updateDoc(docRef, {
        title: params.draft.title.trim().slice(0, 180),
        goal: params.goal.trim().slice(0, 200),
        durationWeeks: clampedWeeks,
        sourceResourceIds: params.sourceResourceIds.slice(0, 20),
        summaryVi: params.draft.summaryVi.trim().slice(0, 2000),
        strengthsVi: params.draft.strengthsVi.slice(0, 12),
        focusGapsVi: params.draft.focusGapsVi.slice(0, 12),
        weakTopics: params.draft.weakTopics.slice(0, 12),
        weeks: params.draft.weeks.slice(0, 12),
        teacherNotes: params.teacherNotes.trim().slice(0, 2000),
        generatedByModel: params.draft.generatedByModel.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: roadmapId,
        title: params.draft.title.trim().slice(0, 180),
        subject: params.subject,
        targetType: params.targetType,
        classId: params.targetType === 'class' ? params.classId.trim().toUpperCase() : '',
        classCode: params.targetType === 'class' ? params.classCode.trim().toUpperCase() : '',
        className: params.targetType === 'class' ? params.className.trim().slice(0, 120) : '',
        studentAccountId:
          params.targetType === 'student' ? params.studentAccountId.trim() : '',
        studentName:
          params.targetType === 'student' ? params.studentName.trim().slice(0, 120) : '',
        goal: params.goal.trim().slice(0, 200),
        durationWeeks: clampedWeeks,
        sourceResourceIds: params.sourceResourceIds.slice(0, 20),
        summaryVi: params.draft.summaryVi.trim().slice(0, 2000),
        strengthsVi: params.draft.strengthsVi.slice(0, 12),
        focusGapsVi: params.draft.focusGapsVi.slice(0, 12),
        weakTopics: params.draft.weakTopics.slice(0, 12),
        weeks: params.draft.weeks.slice(0, 12),
        teacherNotes: params.teacherNotes.trim().slice(0, 2000),
        generatedByModel: params.draft.generatedByModel.trim().slice(0, 80),
        authorId: params.authorRole === 'superadmin' ? 'SUPERADMIN' : params.authorId,
        authorName: params.authorName.trim().slice(0, 120) || 'Giáo viên HKICO',
        authorRole: params.authorRole,
        createdByUid: params.createdByUid || auth.currentUser?.uid || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    invalidateFirestoreCachePrefix('roadmaps:');
    return { ok: true, id: roadmapId };
  } catch (error) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(error) };
  }
}

export async function deleteLearningRoadmap(
  roadmapId: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    await deleteDoc(doc(db, 'learning_roadmaps', roadmapId));
    invalidateFirestoreCachePrefix('roadmaps:');
    return { ok: true };
  } catch (error) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(error) };
  }
}

/**
 * Role-scoped realtime subscription to `knowledge_resources` strictly matching firestore.rules `allow list`.
 */
export function subscribeKnowledgeResourcesForUser(params: {
  role: 'superadmin' | 'teacher' | 'student';
  teacherId?: string;
  studentClassId?: string;
  studentAccountId?: string;
  onData: (items: TeacherKnowledgeResource[]) => void;
}): () => void {
  const colRef = collection(db, 'knowledge_resources');
  const buckets = new Map<string, Map<string, TeacherKnowledgeResource>>();

  const emitMerged = () => {
    const merged = new Map<string, TeacherKnowledgeResource>();
    for (const bucket of buckets.values()) {
      for (const [id, item] of bucket.entries()) {
        merged.set(id, item);
      }
    }
    const sorted = Array.from(merged.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    params.onData(sorted);
  };

  const unsubs: Array<() => void> = [];
  const attach = (bucketKey: string, q: ReturnType<typeof query>) => {
    const unsub = onSnapshot(
      q,
      (snap) => {
        const nextMap = new Map<string, TeacherKnowledgeResource>();
        snap.forEach((docSnap) => {
          nextMap.set(
            docSnap.id,
            mapKnowledgeResourceDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
          );
        });
        buckets.set(bucketKey, nextMap);
        emitMerged();
      },
      (err) => {
        reportFirestoreListenerError(
          err,
          OperationType.LIST,
          `knowledge_resources/${bucketKey}`
        );
      }
    );
    unsubs.push(unsub);
  };

  if (params.role === 'superadmin') {
    attach('all', query(colRef, limit(100)));
  } else if (params.role === 'teacher') {
    if (params.teacherId) {
      attach('mine', query(colRef, where('createdByUid', '==', params.teacherId), limit(80)));
    }
    attach('subject', query(colRef, where('scope', '==', 'subject'), limit(80)));
  } else {
    attach('subject', query(colRef, where('scope', '==', 'subject'), limit(60)));
    if (params.studentClassId) {
      attach(
        'class',
        query(
          colRef,
          where('scope', '==', 'class'),
          where('classId', '==', params.studentClassId),
          limit(60)
        )
      );
    }
    if (params.studentAccountId) {
      attach(
        'student',
        query(
          colRef,
          where('scope', '==', 'student'),
          where('studentAccountId', '==', params.studentAccountId),
          limit(40)
        )
      );
    }
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

/**
 * Role-scoped realtime subscription to `learning_roadmaps` strictly matching firestore.rules `allow list`.
 */
export function subscribeLearningRoadmapsForUser(params: {
  role: 'superadmin' | 'teacher' | 'student';
  teacherId?: string;
  studentClassId?: string;
  studentAccountId?: string;
  onData: (items: AiLearningRoadmap[]) => void;
}): () => void {
  const colRef = collection(db, 'learning_roadmaps');
  const buckets = new Map<string, Map<string, AiLearningRoadmap>>();

  const emitMerged = () => {
    const merged = new Map<string, AiLearningRoadmap>();
    for (const bucket of buckets.values()) {
      for (const [id, item] of bucket.entries()) {
        merged.set(id, item);
      }
    }
    const sorted = Array.from(merged.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    params.onData(sorted);
  };

  const unsubs: Array<() => void> = [];
  const attach = (bucketKey: string, q: ReturnType<typeof query>) => {
    const unsub = onSnapshot(
      q,
      (snap) => {
        const nextMap = new Map<string, AiLearningRoadmap>();
        snap.forEach((docSnap) => {
          nextMap.set(
            docSnap.id,
            mapLearningRoadmapDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
          );
        });
        buckets.set(bucketKey, nextMap);
        emitMerged();
      },
      (err) => {
        reportFirestoreListenerError(
          err,
          OperationType.LIST,
          `learning_roadmaps/${bucketKey}`
        );
      }
    );
    unsubs.push(unsub);
  };

  if (params.role === 'superadmin') {
    attach('all', query(colRef, limit(100)));
  } else if (params.role === 'teacher') {
    if (params.teacherId) {
      attach('mine', query(colRef, where('createdByUid', '==', params.teacherId), limit(80)));
    }
  } else {
    if (params.studentAccountId) {
      attach(
        'student',
        query(
          colRef,
          where('targetType', '==', 'student'),
          where('studentAccountId', '==', params.studentAccountId),
          limit(40)
        )
      );
    }
    if (params.studentClassId) {
      attach(
        'class',
        query(
          colRef,
          where('targetType', '==', 'class'),
          where('classId', '==', params.studentClassId),
          limit(40)
        )
      );
    }
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

/**
 * Quota-friendly cached one-shot reader for `knowledge_resources`.
 * Avoids keeping 1-3 permanent `onSnapshot` listeners open across the whole session.
 */
export async function fetchKnowledgeResourcesForUser(params: {
  role: 'superadmin' | 'teacher' | 'student' | 'parent';
  teacherId?: string;
  studentClassId?: string;
  studentAccountId?: string;
  forceRefresh?: boolean;
}): Promise<TeacherKnowledgeResource[]> {
  const key = `kr:${params.role}:${params.teacherId ?? ''}:${params.studentClassId ?? ''}:${params.studentAccountId ?? ''}`;
  return getCachedOrFetch(
    key,
    async () => {
      const colRef = collection(db, 'knowledge_resources');
      const queries: Array<ReturnType<typeof query>> = [];
      if (params.role === 'superadmin') {
        queries.push(query(colRef, limit(100)));
      } else if (params.role === 'teacher') {
        if (params.teacherId) {
          queries.push(query(colRef, where('createdByUid', '==', params.teacherId), limit(80)));
        }
        queries.push(query(colRef, where('scope', '==', 'subject'), limit(80)));
      } else {
        queries.push(query(colRef, where('scope', '==', 'subject'), limit(60)));
        if (params.studentClassId) {
          queries.push(
            query(
              colRef,
              where('scope', '==', 'class'),
              where('classId', '==', params.studentClassId),
              limit(60)
            )
          );
        }
        if (params.studentAccountId) {
          queries.push(
            query(
              colRef,
              where('scope', '==', 'student'),
              where('studentAccountId', '==', params.studentAccountId),
              limit(40)
            )
          );
        }
      }

      const merged = new Map<string, TeacherKnowledgeResource>();
      let firstError: unknown = null;
      let successCount = 0;
      await Promise.all(
        queries.map((q) =>
          getDocs(q)
            .then((snap) => {
              successCount += 1;
              snap.docs.forEach((d) =>
                merged.set(d.id, mapKnowledgeResourceDoc(d.id, d.data() as Record<string, unknown>))
              );
            })
            .catch((err) => {
              if (!firstError) firstError = err;
            })
        )
      );
      if (queries.length > 0 && successCount === 0 && firstError) {
        reportSoftFirestoreReadError(firstError, 'knowledge_resources');
        throw firstError;
      }
      return Array.from(merged.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
    },
    { ttlMs: 120_000, forceRefresh: params.forceRefresh }
  );
}

/**
 * Quota-friendly cached one-shot reader for `learning_roadmaps`.
 */
export async function fetchLearningRoadmapsForUser(params: {
  role: 'superadmin' | 'teacher' | 'student' | 'parent';
  teacherId?: string;
  studentClassId?: string;
  studentAccountId?: string;
  forceRefresh?: boolean;
}): Promise<AiLearningRoadmap[]> {
  const key = `roadmaps:${params.role}:${params.teacherId ?? ''}:${params.studentClassId ?? ''}:${params.studentAccountId ?? ''}`;
  return getCachedOrFetch(
    key,
    async () => {
      const colRef = collection(db, 'learning_roadmaps');
      const queries: Array<ReturnType<typeof query>> = [];
      if (params.role === 'superadmin') {
        queries.push(query(colRef, limit(100)));
      } else if (params.role === 'teacher') {
        if (params.teacherId) {
          queries.push(query(colRef, where('createdByUid', '==', params.teacherId), limit(80)));
        }
      } else {
        if (params.studentAccountId) {
          queries.push(
            query(
              colRef,
              where('targetType', '==', 'student'),
              where('studentAccountId', '==', params.studentAccountId),
              limit(40)
            )
          );
        }
        if (params.studentClassId) {
          queries.push(
            query(
              colRef,
              where('targetType', '==', 'class'),
              where('classId', '==', params.studentClassId),
              limit(40)
            )
          );
        }
      }

      const merged = new Map<string, AiLearningRoadmap>();
      let firstError: unknown = null;
      let successCount = 0;
      await Promise.all(
        queries.map((q) =>
          getDocs(q)
            .then((snap) => {
              successCount += 1;
              snap.docs.forEach((d) =>
                merged.set(d.id, mapLearningRoadmapDoc(d.id, d.data() as Record<string, unknown>))
              );
            })
            .catch((err) => {
              if (!firstError) firstError = err;
            })
        )
      );
      if (queries.length > 0 && successCount === 0 && firstError) {
        reportSoftFirestoreReadError(firstError, 'learning_roadmaps');
        throw firstError;
      }
      return Array.from(merged.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
    },
    { ttlMs: 120_000, forceRefresh: params.forceRefresh }
  );
}

/** Calls the server-side Gemini endpoint to synthesize a structured multi-week HKICO learning roadmap. */
export async function requestAiLearningRoadmap(params: {
  subject: CourseSubject;
  targetType: RoadmapTargetType;
  targetName: string;
  targetMeta?: string;
  goal: string;
  durationWeeks: number;
  customInstructions?: string;
  telemetry: RoadmapTelemetrySummary;
  selectedResources: Array<{
    id: string;
    title: string;
    category: string;
    topics: string[];
    summary: string;
    contentText: string;
  }>;
}): Promise<
  | { ok: true; draft: GeneratedRoadmapDraft; usedFallback?: boolean }
  | { ok: false; errorVi: string }
> {
  const buildLocalFallback = () =>
    buildDeterministicFallbackRoadmap({
      subject: params.subject,
      targetType: params.targetType,
      targetName: params.targetName,
      goal: params.goal,
      durationWeeks: params.durationWeeks,
      customInstructions: params.customInstructions,
      telemetry: params.telemetry,
      selectedResources: params.selectedResources,
    });

  try {
    const resp = await fetch('/api/ai/learning-roadmap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = (await resp.json().catch(() => ({}))) as {
      roadmap?: unknown;
      model?: string;
      fallbackUsed?: boolean;
      error?: string;
    };

    if (!resp.ok || !data.roadmap) {
      if (resp.status >= 400 && resp.status !== 400) {
        return { ok: true, draft: buildLocalFallback(), usedFallback: true };
      }
      return {
        ok: false,
        errorVi:
          data.error ||
          'AI Gemini hiện chưa tạo được lộ trình. Thầy/Cô vui lòng thử lại sau ít giây.',
      };
    }

    const draft = sanitizeRoadmapDraft(data.roadmap, {
      targetLabel: params.targetName,
      subject: params.subject,
      durationWeeks: params.durationWeeks,
      fallbackWeakTopics: params.telemetry.weakTopics,
      modelName: data.model || 'gemini-4-hydrogen',
    });

    return {
      ok: true,
      draft,
      usedFallback:
        Boolean(data.fallbackUsed) || draft.generatedByModel === 'hkico-resource-synthesizer',
    };
  } catch {
    return { ok: true, draft: buildLocalFallback(), usedFallback: true };
  }
}
