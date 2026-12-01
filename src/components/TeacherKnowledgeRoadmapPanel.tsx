import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  GraduationCap,
  ImagePlus,
  Layers,
  Loader2,
  Maximize2,
  Play,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AiLearningRoadmap,
  AiLearningRoadmapWeek,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  getTopicLabelForSubject,
  KnowledgeResourceCategory,
  KnowledgeResourceScope,
  ProvisionedStudentAccount,
  RoadmapTargetType,
  SUBJECT_INFO,
  TeacherKnowledgeResource,
  TopicCategory,
  UserRole,
} from '../types/exam';
import {
  adminLoadStudentAttempts,
  loadStudentsAttemptsBatch,
} from '../services/accountService';
import {
  deleteKnowledgeResource,
  deleteLearningRoadmap,
  requestAiLearningRoadmap,
  saveKnowledgeResource,
  saveLearningRoadmap,
} from '../services/knowledgeResourceService';
import { compressImageFileToDataUrl } from '../utils/chatMedia';
import {
  buildTelemetrySummaryForRoadmap,
  GeneratedRoadmapDraft,
  MAX_RESOURCE_IMAGE_DATA_URL_LENGTH,
  RESOURCE_CATEGORY_LABELS,
  RESOURCE_SCOPE_LABELS,
  VALID_RESOURCE_CATEGORIES,
} from '../utils/knowledgeRoadmapUtils';
import { generateSubjectReflexExam } from '../utils/subjectReflexGenerators';
import { extractPdfStudyContent } from '../utils/pdfDocumentImport';
import type { CustomExamLaunchPayload } from './KnowledgeTrainingView';

export interface RoadmapLaunchTarget {
  nonce: number;
  targetType: RoadmapTargetType;
  classId?: string;
  studentAccountId?: string;
  subject?: CourseSubject;
}

interface TeacherKnowledgeRoadmapPanelProps {
  role: UserRole;
  currentUid: string;
  actorId: string;
  actorName: string;
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  exams: ExamPaper[];
  studentOwnAttempts: ExamAttempt[];
  classes: ClassGroup[];
  studentAccounts: ProvisionedStudentAccount[];
  knowledgeResources: TeacherKnowledgeResource[];
  learningRoadmaps: AiLearningRoadmap[];
  roadmapLaunchTarget?: RoadmapLaunchTarget | null;
  onClearRoadmapLaunchTarget?: () => void;
  onSelectSubject: (subject: CourseSubject) => void;
  onStartCustomExam: (payload: CustomExamLaunchPayload) => void;
}

type StaffInnerTab = 'library' | 'studio' | 'roadmaps';

const ALL_TOPICS: TopicCategory[] = [
  'math',
  'variables',
  'logic',
  'loops',
  'functions',
  'text',
  'lists',
  'colour_turtle',
  'blockly_core',
];

const BLUEPRINT_SHORT_LABELS: Record<
  'preliminary' | 'national_final' | 'quick_reflex',
  string
> = {
  quick_reflex: 'Phản xạ nhanh 10 câu',
  preliminary: 'Vòng loại 16 câu',
  national_final: 'Chung kết 20 câu',
};

const PRESET_SHORT_LABELS: Record<'standard' | 'final_boost' | 'hardcore', string> = {
  standard: 'Chuẩn HKICO',
  final_boost: 'Tăng tốc Chung kết',
  hardcore: 'Hardcore',
};

function formatDateVi(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const TeacherKnowledgeRoadmapPanel: React.FC<TeacherKnowledgeRoadmapPanelProps> = ({
  role,
  currentUid,
  actorId,
  actorName,
  selectedSubject,
  allowedSubjects,
  exams,
  studentOwnAttempts,
  classes,
  studentAccounts,
  knowledgeResources,
  learningRoadmaps,
  roadmapLaunchTarget,
  onClearRoadmapLaunchTarget,
  onSelectSubject,
  onStartCustomExam,
}) => {
  const isSuperadmin = role === 'superadmin';
  const isStaff = isSuperadmin || role === 'teacher';

  const [staffTab, setStaffTab] = useState<StaffInnerTab>('library');
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; title: string } | null>(null);

  // =========================================================================
  // SUB-PANEL A: TEACHER KNOWLEDGE RESOURCE LIBRARY STATE
  // =========================================================================
  const [editingResourceId, setEditingResourceId] = useState<string>('');
  const [resTitle, setResTitle] = useState('');
  const [resSubject, setResSubject] = useState<CourseSubject>(selectedSubject);
  const [resCategory, setResCategory] = useState<KnowledgeResourceCategory>('lesson_note');
  const [resScope, setResScope] = useState<KnowledgeResourceScope>('subject');
  const [resClassId, setResClassId] = useState('');
  const [resStudentId, setResStudentId] = useState('');
  const [resTopics, setResTopics] = useState<TopicCategory[]>([]);
  const [resSummary, setResSummary] = useState('');
  const [resContent, setResContent] = useState('');
  const [resDiagramUrl, setResDiagramUrl] = useState('');
  const [resSaving, setResSaving] = useState(false);
  const [importingFile, setImportingFile] = useState(false);
  const [resSearch, setResSearch] = useState('');
  const [expandedResourceId, setExpandedResourceId] = useState<string | null>(null);
  const textFileInputRef = useRef<HTMLInputElement | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editingResourceId) {
      setResSubject(selectedSubject);
    }
  }, [selectedSubject, editingResourceId]);

  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );

  const visibleResources = useMemo(() => {
    const q = resSearch.trim().toLowerCase();
    return knowledgeResources.filter((r) => {
      if (!isStaff && !allowedSubjects.includes(r.subject)) return false;
      if (q) {
        const hay = `${r.title} ${r.summary} ${r.contentText} ${r.authorName} ${r.classCode} ${r.studentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [knowledgeResources, resSearch, isStaff, allowedSubjects]);

  const resetResourceForm = useCallback(() => {
    setEditingResourceId('');
    setResTitle('');
    setResSubject(selectedSubject);
    setResCategory('lesson_note');
    setResScope('subject');
    setResClassId('');
    setResStudentId('');
    setResTopics([]);
    setResSummary('');
    setResContent('');
    setResDiagramUrl('');
  }, [selectedSubject]);

  const handleEditResource = (item: TeacherKnowledgeResource) => {
    setEditingResourceId(item.id);
    setResTitle(item.title);
    setResSubject(item.subject);
    setResCategory(item.category);
    setResScope(item.scope);
    setResClassId(item.classId);
    setResStudentId(item.studentAccountId);
    setResTopics(item.topics);
    setResSummary(item.summary);
    setResContent(item.contentText);
    setResDiagramUrl(item.diagramDataUrl);
    setStaffTab('library');
    setStatusNotice(null);
  };

  const handleImportTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const maxBytes = isPdf ? 15_000_000 : 1_000_000;
    if (file.size > maxBytes) {
      setStatusNotice({
        type: 'error',
        text: isPdf
          ? 'Tệp PDF quá lớn (tối đa 15MB). Hãy tách chương trọng tâm rồi tải lên.'
          : 'Tệp văn bản quá lớn (tối đa 1MB). Vui lòng trích gọn phần kiến thức trọng tâm.',
      });
      return;
    }

    setImportingFile(true);
    setStatusNotice(null);
    try {
      if (isPdf) {
        const extracted = await extractPdfStudyContent(file, 11_800);
        if (!extracted.text) {
          setStatusNotice({
            type: 'error',
            text: 'Không trích xuất được chữ từ tệp PDF này (có thể PDF chỉ chứa ảnh scan). Thầy/Cô hãy chụp ảnh trang đề rồi bấm "Tải ảnh lên" ở bên dưới và nhập tóm tắt.',
          });
          return;
        }
        setResContent(extracted.text);
        if (!resTitle.trim()) {
          setResTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 120));
        }
        if (extracted.previewDataUrl && !resDiagramUrl) {
          setResDiagramUrl(extracted.previewDataUrl);
        }
        setStatusNotice({
          type: 'success',
          text: `Đã đọc PDF "${file.name}" (${extracted.pageCount} trang · ${extracted.text.length} ký tự${extracted.previewDataUrl ? ' + ảnh bìa trang 1' : ''}).`,
        });
        return;
      }

      const text = await file.text();
      const cleaned = text.trim().slice(0, 11800);
      if (!cleaned) {
        setStatusNotice({ type: 'error', text: 'Tệp tải lên không có nội dung văn bản.' });
        return;
      }
      setResContent(cleaned);
      if (!resTitle.trim()) {
        setResTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 120));
      }
      setStatusNotice({
        type: 'success',
        text: `Đã nhập nội dung từ tệp "${file.name}" (${cleaned.length} ký tự).`,
      });
    } catch {
      setStatusNotice({
        type: 'error',
        text: isPdf
          ? 'Không thể giải mã tệp PDF này. Vui lòng kiểm tra tệp không bị đặt mật khẩu.'
          : 'Không thể đọc tệp văn bản này.',
      });
    } finally {
      setImportingFile(false);
    }
  };

  const handleUploadDiagramImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const compressed = await compressImageFileToDataUrl(file);
    if (!compressed.ok) {
      setStatusNotice({ type: 'error', text: compressed.errorVi });
      return;
    }
    if (compressed.media.mediaDataUrl.length > MAX_RESOURCE_IMAGE_DATA_URL_LENGTH) {
      setStatusNotice({
        type: 'error',
        text: 'Ảnh sau khi nén vẫn lớn hơn giới hạn (~290KB). Hãy cắt gọn vùng sơ đồ/khối lệnh.',
      });
      return;
    }
    setResDiagramUrl(compressed.media.mediaDataUrl);
    setStatusNotice({ type: 'success', text: 'Đã nén và đính kèm hình minh họa thành công.' });
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff) return;
    setResSaving(true);
    setStatusNotice(null);

    const chosenClass = activeClasses.find((c) => c.id === resClassId);
    const chosenStudent = studentAccounts.find((s) => s.id === resStudentId);

    const result = await saveKnowledgeResource({
      input: {
        id: editingResourceId || undefined,
        title: resTitle,
        subject: resSubject,
        category: resCategory,
        summary: resSummary,
        contentText: resContent,
        diagramDataUrl: resDiagramUrl,
        topics: resTopics,
        scope: resScope,
        classId: resScope === 'class' ? chosenClass?.id ?? resClassId : '',
        classCode: resScope === 'class' ? chosenClass?.classCode ?? resClassId : '',
        studentAccountId: resScope === 'student' ? chosenStudent?.id ?? resStudentId : '',
        studentName: resScope === 'student' ? chosenStudent?.fullName ?? '' : '',
      },
      authorId: isSuperadmin ? 'SUPERADMIN' : actorId,
      authorName: actorName,
      authorRole: isSuperadmin ? 'superadmin' : 'teacher',
      createdByUid: currentUid,
    });

    setResSaving(false);
    if (!result.ok) {
      setStatusNotice({ type: 'error', text: result.errorVi });
      return;
    }
    setStatusNotice({
      type: 'success',
      text: editingResourceId
        ? 'Đã cập nhật tài liệu kiến thức thành công.'
        : 'Đã lưu tài liệu mới vào Kho kiến thức tự build.',
    });
    resetResourceForm();
  };

  const handleDeleteResource = async (item: TeacherKnowledgeResource) => {
    const res = await deleteKnowledgeResource(item.id);
    if (!res.ok) {
      setStatusNotice({ type: 'error', text: res.errorVi });
      return;
    }
    if (editingResourceId === item.id) resetResourceForm();
    setStatusNotice({ type: 'success', text: `Đã xóa tài liệu "${item.title}".` });
  };

  // =========================================================================
  // SUB-PANEL B: AI LEARNING ROADMAP STUDIO STATE
  // =========================================================================
  const [targetType, setTargetType] = useState<RoadmapTargetType>('class');
  const [studioSubject, setStudioSubject] = useState<CourseSubject>(selectedSubject);
  const [studioClassId, setStudioClassId] = useState<string>('');
  const [studioStudentId, setStudioStudentId] = useState<string>('');
  const [studioGoal, setStudioGoal] = useState<string>(
    'Đạt Huy chương Vàng / Bạc kỳ thi HKICO Quốc gia'
  );
  const [studioWeeks, setStudioWeeks] = useState<number>(4);
  const [studioInstructions, setStudioInstructions] = useState<string>('');
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([]);

  // Telemetry state with in-memory cache to avoid redundant Firestore reads
  const attemptsCacheRef = useRef<Map<string, ExamAttempt[]>>(new Map());
  const [telemetryLoading, setTelemetryLoading] = useState(false);
  const [loadedAttempts, setLoadedAttempts] = useState<ExamAttempt[]>([]);
  const [loadedStudentCount, setLoadedStudentCount] = useState(0);

  // AI Draft state
  const [generatingAi, setGeneratingAi] = useState(false);
  const [draftRoadmap, setDraftRoadmap] = useState<GeneratedRoadmapDraft | null>(null);
  const [draftTeacherNotes, setDraftTeacherNotes] = useState('');
  const [savingRoadmap, setSavingRoadmap] = useState(false);

  // Saved roadmaps expansion
  const [expandedRoadmapId, setExpandedRoadmapId] = useState<string | null>(null);

  // Respond to external launch target from AdminView ("Lộ trình AI" button on Class / Student)
  useEffect(() => {
    if (!roadmapLaunchTarget || !isStaff) return;
    setStaffTab('studio');
    setTargetType(roadmapLaunchTarget.targetType);
    if (roadmapLaunchTarget.subject) {
      setStudioSubject(roadmapLaunchTarget.subject);
    }
    if (roadmapLaunchTarget.targetType === 'class' && roadmapLaunchTarget.classId) {
      setStudioClassId(roadmapLaunchTarget.classId);
    }
    if (
      roadmapLaunchTarget.targetType === 'student' &&
      roadmapLaunchTarget.studentAccountId
    ) {
      setStudioStudentId(roadmapLaunchTarget.studentAccountId);
    }
    setDraftRoadmap(null);
    onClearRoadmapLaunchTarget?.();
  }, [roadmapLaunchTarget, isStaff, onClearRoadmapLaunchTarget]);

  // Auto-select sensible default class / student if unset
  useEffect(() => {
    if (!isStaff) return;
    if (targetType === 'class' && !studioClassId && activeClasses.length > 0) {
      const match =
        activeClasses.find((c) => c.subject === studioSubject) ?? activeClasses[0];
      setStudioClassId(match.id);
    }
    if (targetType === 'student' && !studioStudentId && studentAccounts.length > 0) {
      setStudioStudentId(studentAccounts[0].id);
    }
  }, [isStaff, targetType, studioClassId, studioStudentId, activeClasses, studentAccounts, studioSubject]);

  // Sync subject when teacher selects a class in Studio
  const selectedStudioClass = useMemo(
    () => activeClasses.find((c) => c.id === studioClassId) ?? null,
    [activeClasses, studioClassId]
  );

  const selectedStudioStudent = useMemo(
    () => studentAccounts.find((s) => s.id === studioStudentId) ?? null,
    [studentAccounts, studioStudentId]
  );

  useEffect(() => {
    if (targetType === 'class' && selectedStudioClass) {
      setStudioSubject(selectedStudioClass.subject);
    }
  }, [targetType, selectedStudioClass]);

  useEffect(() => {
    if (targetType === 'student' && selectedStudioStudent?.preferredSubject) {
      if (allowedSubjects.includes(selectedStudioStudent.preferredSubject)) {
        setStudioSubject(selectedStudioStudent.preferredSubject);
      }
    }
  }, [targetType, selectedStudioStudent, allowedSubjects]);

  // Load real attempt telemetry for selected Class or Student (cached & capped <= 15 students)
  useEffect(() => {
    if (!isStaff || staffTab !== 'studio') return;
    let cancelled = false;

    const loadTargetTelemetry = async () => {
      if (targetType === 'student') {
        if (!selectedStudioStudent) {
          setLoadedAttempts([]);
          setLoadedStudentCount(0);
          return;
        }
        const uid = selectedStudioStudent.claimedUid;
        if (!uid) {
          setLoadedAttempts([]);
          setLoadedStudentCount(1);
          return;
        }
        const cached = attemptsCacheRef.current.get(uid);
        if (cached) {
          setLoadedAttempts(cached);
          setLoadedStudentCount(1);
          return;
        }
        setTelemetryLoading(true);
        try {
          const list = await adminLoadStudentAttempts(uid);
          attemptsCacheRef.current.set(uid, list);
          if (!cancelled) {
            setLoadedAttempts(list);
            setLoadedStudentCount(1);
          }
        } catch {
          if (!cancelled) {
            setLoadedAttempts([]);
            setLoadedStudentCount(1);
          }
        } finally {
          if (!cancelled) setTelemetryLoading(false);
        }
      } else {
        if (!selectedStudioClass) {
          setLoadedAttempts([]);
          setLoadedStudentCount(0);
          return;
        }
        const classStudents = studentAccounts
          .filter((s) => s.classId === selectedStudioClass.id && s.claimedUid)
          .slice(0, 15);
        if (classStudents.length === 0) {
          setLoadedAttempts([]);
          setLoadedStudentCount(0);
          return;
        }
        const uncachedStudents = classStudents.filter(
          (s) => s.claimedUid && !attemptsCacheRef.current.has(s.claimedUid)
        );
        if (uncachedStudents.length > 0) {
          setTelemetryLoading(true);
          try {
            const fetched = await loadStudentsAttemptsBatch(uncachedStudents);
            for (const s of uncachedStudents) {
              if (s.claimedUid) {
                attemptsCacheRef.current.set(s.claimedUid, fetched[s.id] ?? []);
              }
            }
          } catch {
            // Keep whatever is already cached
          } finally {
            if (!cancelled) setTelemetryLoading(false);
          }
        }
        if (!cancelled) {
          const merged: ExamAttempt[] = [];
          for (const s of classStudents) {
            if (s.claimedUid) {
              merged.push(...(attemptsCacheRef.current.get(s.claimedUid) ?? []));
            }
          }
          setLoadedAttempts(merged);
          setLoadedStudentCount(classStudents.length);
        }
      }
    };

    void loadTargetTelemetry();
    return () => {
      cancelled = true;
    };
  }, [isStaff, staffTab, targetType, selectedStudioClass, selectedStudioStudent, studentAccounts]);

  const telemetrySummary = useMemo(
    () =>
      buildTelemetrySummaryForRoadmap({
        subject: studioSubject,
        attempts: loadedAttempts,
        studentCountAnalyzed: loadedStudentCount,
      }),
    [studioSubject, loadedAttempts, loadedStudentCount]
  );

  // Filter teacher resources matching studio subject for easy selection
  const studioMatchingResources = useMemo(
    () => knowledgeResources.filter((r) => r.subject === studioSubject),
    [knowledgeResources, studioSubject]
  );

  const toggleSelectStudioResource = (id: string) => {
    setSelectedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 10)
    );
  };

  const handleGenerateAiRoadmap = async () => {
    const targetName =
      targetType === 'class'
        ? selectedStudioClass
          ? `${selectedStudioClass.className} (${selectedStudioClass.classCode})`
          : ''
        : selectedStudioStudent
        ? `${selectedStudioStudent.fullName} (${selectedStudioStudent.studentCode})`
        : '';

    if (!targetName) {
      setStatusNotice({
        type: 'error',
        text:
          targetType === 'class'
            ? 'Vui lòng chọn một lớp học đang hoạt động.'
            : 'Vui lòng chọn một học sinh cụ thể.',
      });
      return;
    }

    const pickedResources = studioMatchingResources
      .filter((r) => selectedResourceIds.includes(r.id))
      .map((r) => ({
        id: r.id,
        title: r.title,
        category: RESOURCE_CATEGORY_LABELS[r.category],
        topics: r.topics,
        summary: r.summary,
        contentText: r.contentText,
      }));

    setGeneratingAi(true);
    setStatusNotice(null);
    const res = await requestAiLearningRoadmap({
      subject: studioSubject,
      targetType,
      targetName,
      targetMeta:
        targetType === 'class'
          ? selectedStudioClass?.schedule || ''
          : `${selectedStudioStudent?.grade ?? ''} · ${selectedStudioStudent?.school ?? ''}`,
      goal: studioGoal,
      durationWeeks: studioWeeks,
      customInstructions: studioInstructions,
      telemetry: telemetrySummary,
      selectedResources: pickedResources,
    });
    setGeneratingAi(false);

    if (!res.ok) {
      setStatusNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setDraftRoadmap(res.draft);
    setStatusNotice({
      type: 'success',
      text: res.usedFallback
        ? `Hệ thống đã tổng hợp xong lộ trình ${res.draft.weeks.length} tuần từ Kho tài liệu tự build & kết quả làm bài. Thầy/Cô có thể chỉnh sửa tiêu đề, lời dặn rồi bấm "Lưu & Giao lộ trình ngay".`
        : `AI Gemini đã thiết kế xong lộ trình ${res.draft.weeks.length} tuần. Thầy/Cô có thể rà soát, thêm ghi chú rồi bấm "Lưu & Giao lộ trình".`,
    });
  };

  const handleSaveDraftRoadmap = async () => {
    if (!draftRoadmap || !isStaff) return;
    setSavingRoadmap(true);
    setStatusNotice(null);

    const result = await saveLearningRoadmap({
      draft: draftRoadmap,
      subject: studioSubject,
      targetType,
      classId: targetType === 'class' ? selectedStudioClass?.id ?? '' : '',
      classCode: targetType === 'class' ? selectedStudioClass?.classCode ?? '' : '',
      className: targetType === 'class' ? selectedStudioClass?.className ?? '' : '',
      studentAccountId: targetType === 'student' ? selectedStudioStudent?.id ?? '' : '',
      studentName: targetType === 'student' ? selectedStudioStudent?.fullName ?? '' : '',
      goal: studioGoal,
      durationWeeks: studioWeeks,
      sourceResourceIds: selectedResourceIds.filter((id) =>
        studioMatchingResources.some((r) => r.id === id)
      ),
      teacherNotes: draftTeacherNotes,
      authorId: isSuperadmin ? 'SUPERADMIN' : actorId,
      authorName: actorName,
      authorRole: isSuperadmin ? 'superadmin' : 'teacher',
      createdByUid: currentUid,
    });

    setSavingRoadmap(false);
    if (!result.ok) {
      setStatusNotice({ type: 'error', text: result.errorVi });
      return;
    }

    setDraftRoadmap(null);
    setDraftTeacherNotes('');
    setStaffTab('roadmaps');
    setExpandedRoadmapId(result.id);
    setStatusNotice({
      type: 'success',
      text: 'Đã lưu và giao lộ trình thành công! Học sinh sẽ thấy ngay lộ trình này kèm nút luyện đề từng tuần.',
    });
  };

  const handleDeleteRoadmap = async (roadmap: AiLearningRoadmap) => {
    const res = await deleteLearningRoadmap(roadmap.id);
    if (!res.ok) {
      setStatusNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setStatusNotice({ type: 'success', text: `Đã xóa lộ trình "${roadmap.title}".` });
  };

  const handleLaunchRoadmapWeekDrill = (
    roadmap: Pick<AiLearningRoadmap, 'subject' | 'title'>,
    week: AiLearningRoadmapWeek
  ) => {
    if (roadmap.subject !== selectedSubject && allowedSubjects.includes(roadmap.subject)) {
      onSelectSubject(roadmap.subject);
    }
    const generated = generateSubjectReflexExam({
      subject: roadmap.subject,
      blueprintId: week.practiceDrill.blueprintId,
      difficultyPreset: week.practiceDrill.difficultyPreset,
      focusTopics:
        week.practiceDrill.topics.length > 0
          ? week.practiceDrill.topics
          : week.focusTopics.length > 0
          ? week.focusTopics
          : undefined,
      sourceMode: 'real_images_only',
      officialExams: exams,
      attempts: studentOwnAttempts,
      seed: Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0),
      titleOverride: `Tuần ${week.weekNumber} · ${week.title.slice(0, 60)}`,
    });
    onStartCustomExam({
      title: generated.title,
      mode: 'practice',
      questions: generated.questions,
      scoringConfig: generated.scoringConfig,
      persistGenerated: true,
    });
  };

  // =========================================================================
  // STUDENT VIEW: ASSIGNED ROADMAPS + SHARED RESOURCES
  // =========================================================================
  if (!isStaff) {
    const myRoadmaps = learningRoadmaps.filter((r) => allowedSubjects.includes(r.subject));
    return (
      <div className="space-y-8">
        {/* Assigned AI Learning Roadmaps */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-700" aria-hidden="true" />
                Lộ trình ôn luyện AI do Thầy/Cô thiết kế
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Lộ trình cá nhân hóa theo điểm mạnh, lỗ hổng kiến thức và tài liệu giảng dạy của lớp em.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
              {myRoadmaps.length} lộ trình
            </span>
          </div>

          {myRoadmaps.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center space-y-2">
              <GraduationCap className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-800">
                Chưa có lộ trình AI riêng được giao cho em hoặc lớp của em
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Khi Thầy/Cô xây dựng và giao lộ trình ôn thi cá nhân hoặc theo lớp, kế hoạch từng tuần kèm bài luyện phản xạ sẽ tự động hiển thị tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myRoadmaps.map((rm) => {
                const isOpen = expandedRoadmapId === rm.id || myRoadmaps.length === 1;
                return (
                  <article
                    key={rm.id}
                    className="surface-card rounded-2xl overflow-hidden border border-slate-200/90"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRoadmapId((prev) => (prev === rm.id ? null : rm.id))
                      }
                      className="w-full p-5 sm:p-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-0.5 font-bold text-blue-800">
                            {rm.targetType === 'student' ? (
                              <>
                                <User className="h-3 w-3" aria-hidden="true" />
                                Cá nhân em
                              </>
                            ) : (
                              <>
                                <Users className="h-3 w-3" aria-hidden="true" />
                                Lớp {rm.classCode || rm.className}
                              </>
                            )}
                          </span>
                          <span className="font-semibold text-slate-600">
                            {SUBJECT_INFO[rm.subject].label} · {rm.durationWeeks} tuần
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500">
                            Thầy/Cô {rm.authorName} · {formatDateVi(rm.updatedAt)}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                          {rm.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {rm.summaryVi}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 shrink-0">
                        {isOpen ? 'Thu gọn' : 'Xem chi tiết'}
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 p-5 sm:p-6 space-y-5 bg-slate-50/40">
                        {(rm.strengthsVi.length > 0 || rm.focusGapsVi.length > 0) && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {rm.strengthsVi.length > 0 && (
                              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                                  Điểm mạnh hiện tại
                                </h4>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950">
                                  {rm.strengthsVi.map((s, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                      <span>{s}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {rm.focusGapsVi.length > 0 && (
                              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                                  Lỗ hổng cần bứt phá
                                </h4>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-amber-950">
                                  {rm.focusGapsVi.map((g, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <Target className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                                      <span>{g}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}

                        {rm.teacherNotes && (
                          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs sm:text-sm text-blue-950">
                            <strong className="font-bold">Lời dặn của Thầy/Cô: </strong>
                            {rm.teacherNotes}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {rm.weeks.map((week) => (
                            <div
                              key={week.weekNumber}
                              className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-xs font-extrabold text-blue-700">
                                    TUẦN 0{week.weekNumber}
                                  </span>
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {BLUEPRINT_SHORT_LABELS[week.practiceDrill.blueprintId]} ·{' '}
                                    {PRESET_SHORT_LABELS[week.practiceDrill.difficultyPreset]}
                                  </span>
                                </div>
                                <h4 className="text-sm font-bold text-slate-900">{week.title}</h4>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {week.objective}
                                </p>
                                {week.focusTopics.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {week.focusTopics.map((t) => (
                                      <span
                                        key={t}
                                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                                      >
                                        {getTopicLabelForSubject(t, rm.subject)}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {week.recommendedResources.length > 0 && (
                                  <div className="text-xs text-slate-700 bg-slate-50 rounded-lg p-2.5 space-y-1">
                                    <div className="font-bold text-slate-800">
                                      Tài liệu cần đọc:
                                    </div>
                                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                                      {week.recommendedResources.map((rr, i) => (
                                        <li key={i}>{rr}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                <p className="text-xs text-slate-600">
                                  <strong className="text-slate-800">Bài tập tuần: </strong>
                                  {week.practiceDrill.note}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleLaunchRoadmapWeekDrill(rm, week)}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
                              >
                                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                                Luyện đề Tuần {week.weekNumber} ngay
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Teacher-Shared Knowledge Resources */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <BookMarked className="h-5 w-5 text-blue-700" aria-hidden="true" />
                Tài liệu & Giáo án Thầy/Cô chia sẻ ({visibleResources.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Tổng hợp bài giảng, mẹo giải nhanh và ví dụ minh họa do giáo viên biên soạn riêng.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={resSearch}
                onChange={(e) => setResSearch(e.target.value)}
                placeholder="Tìm tài liệu, mẹo giải..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {visibleResources.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-center text-xs sm:text-sm text-slate-500">
              Chưa có tài liệu chia sẻ riêng nào phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleResources.map((item) => {
                const isExpanded = expandedResourceId === item.id;
                return (
                  <article
                    key={item.id}
                    className="surface-card rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="rounded-md bg-blue-50 border border-blue-200/80 px-2 py-0.5 font-semibold text-blue-800">
                          {RESOURCE_CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="text-slate-500">
                          {SUBJECT_INFO[item.subject].label} · {item.authorName}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                      {item.diagramDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedImage({ url: item.diagramDataUrl, title: item.title })
                          }
                          className="group relative w-full rounded-xl border border-slate-200 bg-slate-50 p-2 flex items-center justify-center cursor-zoom-in"
                        >
                          <img
                            src={item.diagramDataUrl}
                            alt={item.title}
                            className="max-h-40 w-auto object-contain rounded"
                          />
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-white/95 border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 group-hover:text-blue-700">
                            <Maximize2 className="h-3 w-3" />
                            Phóng to
                          </span>
                        </button>
                      )}
                      {isExpanded && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                          {item.contentText}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedResourceId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline self-start cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      {isExpanded ? 'Thu gọn nội dung' : 'Đọc toàn bộ nội dung'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {zoomedImage && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-2xl bg-white p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{zoomedImage.title}</h3>
                <button
                  type="button"
                  onClick={() => setZoomedImage(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <img
                src={zoomedImage.url}
                alt={zoomedImage.title}
                className="max-h-[75vh] w-auto mx-auto object-contain rounded-xl"
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STAFF (TEACHER / SUPERADMIN) VIEW
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Staff Sub-navigation & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setStaffTab('library')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              staffTab === 'library'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookMarked className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Kho tài liệu tự build ({knowledgeResources.length})
          </button>
          <button
            type="button"
            onClick={() => setStaffTab('studio')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              staffTab === 'studio'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Studio Lộ trình AI (Lớp & Học sinh)
          </button>
          <button
            type="button"
            onClick={() => setStaffTab('roadmaps')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              staffTab === 'roadmaps'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Lộ trình đã giao ({learningRoadmaps.length})
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
            statusNotice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-rose-200 bg-rose-50 text-rose-950'
          }`}
        >
          <div className="flex items-start gap-2">
            {statusNotice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
            )}
            <span>{statusNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ===================================================================
          STAFF TAB 1: TEACHER KNOWLEDGE RESOURCE LIBRARY (CRUD)
      =================================================================== */}
      {staffTab === 'library' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Create / Edit Form (5 cols) */}
          <form
            onSubmit={handleSaveResource}
            className="lg:col-span-5 surface-card rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                {editingResourceId
                  ? 'Chỉnh sửa tài liệu kiến thức'
                  : 'Thêm tài liệu vào Kho kiến thức riêng'}
              </h2>
              {editingResourceId && (
                <button
                  type="button"
                  onClick={resetResourceForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Tiêu đề tài liệu / Giáo án *
              </label>
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="VD: Chuyên đề Bẫy vòng lặp lồng nhau & Trace biến HKICO"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Môn học</label>
                <select
                  value={resSubject}
                  onChange={(e) => setResSubject(e.target.value as CourseSubject)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  {allowedSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {SUBJECT_INFO[subj].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Phân loại</label>
                <select
                  value={resCategory}
                  onChange={(e) =>
                    setResCategory(e.target.value as KnowledgeResourceCategory)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  {VALID_RESOURCE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {RESOURCE_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Phạm vi chia sẻ cho học sinh
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['subject', 'class', 'student'] as KnowledgeResourceScope[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setResScope(sc)}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      resScope === sc
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {RESOURCE_SCOPE_LABELS[sc]}
                  </button>
                ))}
              </div>
            </div>

            {resScope === 'class' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Chọn lớp học áp dụng *
                </label>
                <select
                  value={resClassId}
                  onChange={(e) => setResClassId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Chọn lớp đang hoạt động --</option>
                  {activeClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.classCode} · {cls.className} ({SUBJECT_INFO[cls.subject].label})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {resScope === 'student' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Chọn học sinh áp dụng *
                </label>
                <select
                  value={resStudentId}
                  onChange={(e) => setResStudentId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Chọn học sinh --</option>
                  {studentAccounts.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.studentCode} · {st.fullName}
                      {st.classCode ? ` (${st.classCode})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 block">
                Chuyên đề liên quan (giúp AI ghép lộ trình chính xác)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_TOPICS.map((t) => {
                  const active = resTopics.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setResTopics((prev) =>
                          prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
                        )
                      }
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {getTopicLabelForSubject(t, resSubject)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Nội dung kiến thức / Giáo án / Bài mẫu *
                </label>
                <button
                  type="button"
                  disabled={importingFile}
                  onClick={() => textFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {importingFile ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Đang trích xuất tài liệu...
                    </>
                  ) : (
                    <>
                      <Upload className="h-3 w-3" />
                      Nhập file .pdf / .txt / .md
                    </>
                  )}
                </button>
                <input
                  ref={textFileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain,text/markdown"
                  className="hidden"
                  onChange={handleImportTextFile}
                />
              </div>
              <textarea
                rows={6}
                required
                value={resContent}
                onChange={(e) => setResContent(e.target.value)}
                placeholder="Dán nội dung giáo án, lưu ý bẫy đề thi, ví dụ khối lệnh hoặc bài tập tự soạn tại đây. AI Gemini sẽ đọc trực tiếp nội dung này để thiết kế lộ trình cho lớp và từng học sinh..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none leading-relaxed"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Tối thiểu 10 ký tự · Tối đa 12.000 ký tự</span>
                <span className="font-mono tabular-nums">{resContent.length}/12000</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Tóm tắt ngắn (tùy chọn)
              </label>
              <input
                type="text"
                value={resSummary}
                onChange={(e) => setResSummary(e.target.value)}
                placeholder="Tự động trích từ nội dung nếu để trống"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Optional Diagram Image Attachment */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Ảnh chụp khối lệnh / Sơ đồ minh họa (tùy chọn)
                </span>
                <button
                  type="button"
                  onClick={() => imageFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-blue-700" />
                  Tải ảnh lên
                </button>
                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadDiagramImage}
                />
              </div>
              {resDiagramUrl && (
                <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-2 flex items-center justify-center">
                  <img
                    src={resDiagramUrl}
                    alt="Hình minh họa đính kèm"
                    className="max-h-32 w-auto object-contain rounded"
                  />
                  <button
                    type="button"
                    onClick={() => setResDiagramUrl('')}
                    aria-label="Gỡ ảnh minh họa"
                    className="absolute top-1.5 right-1.5 rounded-full bg-slate-900/80 p-1 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={resSaving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {resSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {editingResourceId ? 'Cập nhật tài liệu' : 'Lưu vào Kho kiến thức'}
            </button>
          </form>

          {/* Right: Existing Library List (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Danh sách tài liệu đã lưu ({visibleResources.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  placeholder="Tìm kiếm tài liệu..."
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {visibleResources.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center space-y-2">
                <FileText className="h-8 w-8 text-slate-400 mx-auto" />
                <p className="text-sm font-bold text-slate-800">
                  Kho tài liệu riêng đang trống
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Thầy/Cô hãy thêm bài giảng, mẹo giải nhanh hoặc phiếu bài tập ở khung bên trái. Sau đó chuyển sang tab Studio Lộ trình AI để AI đọc và thiết kế lộ trình cho lớp hoặc từng học sinh.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleResources.map((item) => {
                  const canMutate = isSuperadmin || item.authorId === actorId;
                  const isExpanded = expandedResourceId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="surface-card rounded-2xl p-4 sm:p-5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 font-bold text-blue-800">
                              {SUBJECT_INFO[item.subject].label}
                            </span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                              {RESOURCE_CATEGORY_LABELS[item.category]}
                            </span>
                            <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-900">
                              {item.scope === 'class'
                                ? `Lớp ${item.classCode}`
                                : item.scope === 'student'
                                ? `HS: ${item.studentName || item.studentAccountId}`
                                : 'Toàn môn'}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900">
                            {item.title}
                          </h3>
                        </div>

                        {canMutate && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditResource(item)}
                              aria-label="Sửa tài liệu"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-blue-700 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteResource(item)}
                              aria-label="Xóa tài liệu"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>

                      {item.diagramDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedImage({ url: item.diagramDataUrl, title: item.title })
                          }
                          className="rounded-xl border border-slate-200 bg-slate-50 p-2 inline-flex items-center gap-2 hover:border-blue-300 cursor-zoom-in"
                        >
                          <img
                            src={item.diagramDataUrl}
                            alt={item.title}
                            className="h-16 w-auto object-contain rounded"
                          />
                          <span className="text-[11px] font-semibold text-slate-600 pr-2">
                            Xem hình đính kèm
                          </span>
                        </button>
                      )}

                      {isExpanded && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                          {item.contentText}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                        <span>
                          Tác giả: {item.authorName} · {formatDateVi(item.updatedAt)}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedResourceId((prev) =>
                                prev === item.id ? null : item.id
                              )
                            }
                            className="font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
                          >
                            {isExpanded ? 'Thu gọn' : 'Xem nội dung'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStudioSubject(item.subject);
                              setSelectedResourceIds((prev) =>
                                prev.includes(item.id) ? prev : [...prev, item.id]
                              );
                              setStaffTab('studio');
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            Đưa vào AI Lộ trình
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          STAFF TAB 2: AI LEARNING ROADMAP STUDIO (CLASS & PER-STUDENT)
      =================================================================== */}
      {staffTab === 'studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Thiết kế Lộ trình bằng AI Gemini
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Kết hợp điểm thi thực tế của học sinh/lớp với Kho tài liệu Thầy/Cô tự biên soạn để tạo lộ trình cá nhân hóa từng tuần.
                </p>
              </div>

              {/* Target Type Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTargetType('class')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    targetType === 'class'
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Cho cả Lớp học
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('student')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    targetType === 'student'
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <User className="h-4 w-4" />
                  Cho từng Học sinh
                </button>
              </div>

              {/* Target Selector */}
              {targetType === 'class' ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Chọn lớp học đang hoạt động
                  </label>
                  <select
                    value={studioClassId}
                    onChange={(e) => setStudioClassId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">-- Chọn lớp --</option>
                    {activeClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.classCode} · {cls.className} ({SUBJECT_INFO[cls.subject].label})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Chọn học sinh cần lập lộ trình riêng
                  </label>
                  <select
                    value={studioStudentId}
                    onChange={(e) => setStudioStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">-- Chọn học sinh --</option>
                    {studentAccounts.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.studentCode} · {st.fullName}
                        {st.classCode ? ` (${st.classCode})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">Môn học</label>
                  <select
                    value={studioSubject}
                    onChange={(e) => setStudioSubject(e.target.value as CourseSubject)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    {allowedSubjects.map((s) => (
                      <option key={s} value={s}>
                        {SUBJECT_INFO[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Thời lượng (tuần)
                  </label>
                  <select
                    value={studioWeeks}
                    onChange={(e) => setStudioWeeks(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    {[2, 3, 4, 6, 8].map((w) => (
                      <option key={w} value={w}>
                        {w} tuần
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Telemetry Digest */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Dữ liệu làm bài thực tế được nạp cho AI</span>
                  {telemetryLoading && (
                    <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang tổng hợp...
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-2">
                    <div className="text-[10px] text-slate-500">Số bài nộp</div>
                    <div className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                      {telemetrySummary.totalAttempts}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-2">
                    <div className="text-[10px] text-slate-500">Chính xác TB</div>
                    <div className="font-mono text-sm font-extrabold text-blue-700 tabular-nums">
                      {telemetrySummary.averageAccuracyPercent}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-2">
                    <div className="text-[10px] text-slate-500">Mảng yếu</div>
                    <div className="font-mono text-sm font-extrabold text-amber-700 tabular-nums">
                      {telemetrySummary.weakTopics.length}
                    </div>
                  </div>
                </div>
                {telemetrySummary.weakTopicDetails.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {telemetrySummary.weakTopicDetails.slice(0, 4).map((w) => (
                      <span
                        key={w.topic}
                        className="rounded-md bg-amber-100/80 px-2 py-0.5 text-[11px] font-semibold text-amber-950"
                      >
                        {w.label} ({w.accuracyPercent}%)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Select Teacher Knowledge Resources to feed Gemini */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800">
                    Tài liệu riêng nạp cho AI ({selectedResourceIds.length}/10)
                  </span>
                  <div className="flex items-center gap-2.5">
                    {studioMatchingResources.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const allIds = studioMatchingResources.slice(0, 10).map((r) => r.id);
                          const allChecked = allIds.every((id) =>
                            selectedResourceIds.includes(id)
                          );
                          setSelectedResourceIds(allChecked ? [] : allIds);
                        }}
                        className="font-semibold text-slate-600 hover:text-blue-700 hover:underline cursor-pointer"
                      >
                        {studioMatchingResources
                          .slice(0, 10)
                          .every((r) => selectedResourceIds.includes(r.id))
                          ? 'Bỏ chọn'
                          : `Chọn tất cả (${Math.min(10, studioMatchingResources.length)})`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setStaffTab('library')}
                      className="font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      + Thêm tài liệu
                    </button>
                  </div>
                </div>
                {studioMatchingResources.length === 0 ? (
                  <p className="text-xs text-slate-500 rounded-xl border border-dashed border-slate-300 p-3">
                    Chưa có tài liệu riêng cho môn {SUBJECT_INFO[studioSubject].label}. AI vẫn có thể lập lộ trình theo chuẩn HKICO, hoặc Thầy/Cô có thể thêm giáo án riêng trước.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {studioMatchingResources.map((r) => {
                      const checked = selectedResourceIds.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleSelectStudioResource(r.id)}
                          className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            checked
                              ? 'border-blue-600 bg-blue-50/80 text-slate-900 font-semibold'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">{r.title}</span>
                          <span
                            className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Mục tiêu đầu ra
                </label>
                <input
                  type="text"
                  value={studioGoal}
                  onChange={(e) => setStudioGoal(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Yêu cầu sư phạm bổ sung cho AI (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={studioInstructions}
                  onChange={(e) => setStudioInstructions(e.target.value)}
                  placeholder="VD: Tập trung chống bẫy đọc đề nhanh, tăng cường dạng vòng lặp lồng nhau ở tuần 2–3..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={generatingAi}
                onClick={() => void handleGenerateAiRoadmap()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-4 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {generatingAi ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI Gemini đang phân tích & thiết kế lộ trình...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Tạo lộ trình bằng AI Gemini
                  </>
                )}
              </button>
            </section>
          </div>

          {/* Right Live AI Draft Preview & Publish (7 cols) */}
          <div className="lg:col-span-7">
            {!draftRoadmap ? (
              <div className="surface-card rounded-2xl p-10 text-center space-y-3">
                <Layers className="h-10 w-10 text-blue-600/70 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">
                  Bản xem trước Lộ trình AI sẽ hiện tại đây
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Chọn Lớp học hoặc Học sinh ở cột bên trái, tích chọn tài liệu riêng của Thầy/Cô rồi bấm <strong>“Tạo lộ trình bằng AI Gemini”</strong>. Hệ thống sẽ trả về kế hoạch chi tiết từng tuần kèm bài luyện tập chuẩn hình ảnh thật.
                </p>
              </div>
            ) : (
              <div className="surface-card rounded-2xl p-6 space-y-5">
                <div className="space-y-2 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-blue-700">
                      BẢN NHÁP AI · {draftRoadmap.weeks.length} TUẦN
                    </span>
                    <span className="text-xs text-slate-500">
                      {SUBJECT_INFO[studioSubject].label}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={draftRoadmap.title}
                    onChange={(e) =>
                      setDraftRoadmap((prev) =>
                        prev ? { ...prev, title: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-base font-extrabold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {draftRoadmap.summaryVi}
                  </p>
                </div>

                {(draftRoadmap.strengthsVi.length > 0 ||
                  draftRoadmap.focusGapsVi.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1.5">
                      <div className="text-xs font-bold text-emerald-900">Điểm mạnh</div>
                      <ul className="space-y-1 text-xs text-emerald-950 list-disc pl-4">
                        {draftRoadmap.strengthsVi.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1.5">
                      <div className="text-xs font-bold text-amber-900">Lỗ hổng trọng tâm</div>
                      <ul className="space-y-1 text-xs text-amber-950 list-disc pl-4">
                        {draftRoadmap.focusGapsVi.map((g, i) => (
                          <li key={i}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {draftRoadmap.weeks.map((week) => (
                    <div
                      key={week.weekNumber}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-blue-700">
                          TUẦN 0{week.weekNumber} · {week.title}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {BLUEPRINT_SHORT_LABELS[week.practiceDrill.blueprintId]} ·{' '}
                          {PRESET_SHORT_LABELS[week.practiceDrill.difficultyPreset]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{week.objective}</p>
                      {week.recommendedResources.length > 0 && (
                        <div className="text-xs text-slate-600">
                          <strong className="text-slate-800">Tài liệu gắn kèm: </strong>
                          {week.recommendedResources.join(' · ')}
                        </div>
                      )}
                      <div className="text-xs text-slate-600">
                        <strong className="text-slate-800">Bài luyện tuần: </strong>
                        {week.practiceDrill.note}
                      </div>
                      {week.teacherActionNote && (
                        <div className="text-xs text-blue-900 bg-blue-50/80 rounded-lg px-2.5 py-1.5">
                          <strong>Gợi ý giảng dạy: </strong>
                          {week.teacherActionNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Lời dặn riêng của Thầy/Cô gửi kèm lộ trình (hiển thị cho học sinh)
                  </label>
                  <textarea
                    rows={2}
                    value={draftTeacherNotes}
                    onChange={(e) => setDraftTeacherNotes(e.target.value)}
                    placeholder="VD: Các con hoàn thành đúng hạn bài luyện mỗi tối thứ 4 và Chủ nhật, câu nào thắc mắc nhắn ngay vào nhóm lớp nhé!"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={savingRoadmap}
                    onClick={() => void handleSaveDraftRoadmap()}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {savingRoadmap ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Lưu & Giao lộ trình ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftRoadmap(null)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Hủy bản nháp
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          STAFF TAB 3: SAVED / ASSIGNED ROADMAPS LIST
      =================================================================== */}
      {staffTab === 'roadmaps' && (
        <div className="space-y-4">
          {learningRoadmaps.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center space-y-3">
              <Calendar className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                Chưa có lộ trình AI nào được giao
              </p>
              <button
                type="button"
                onClick={() => setStaffTab('studio')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Tạo lộ trình đầu tiên
              </button>
            </div>
          ) : (
            learningRoadmaps.map((rm) => {
              const isOpen = expandedRoadmapId === rm.id;
              const canDelete = isSuperadmin || rm.authorId === actorId;
              return (
                <article
                  key={rm.id}
                  className="surface-card rounded-2xl overflow-hidden border border-slate-200/90"
                >
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-0.5 font-bold text-blue-800">
                          {rm.targetType === 'student' ? (
                            <>
                              <User className="h-3 w-3" />
                              HS: {rm.studentName || rm.studentAccountId}
                            </>
                          ) : (
                            <>
                              <Users className="h-3 w-3" />
                              Lớp {rm.classCode || rm.className}
                            </>
                          )}
                        </span>
                        <span className="font-semibold text-slate-700">
                          {SUBJECT_INFO[rm.subject].label} · {rm.durationWeeks} tuần
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">
                          {rm.authorName} · {formatDateVi(rm.updatedAt)}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">{rm.title}</h3>
                      <p className="text-xs text-slate-600">{rm.summaryVi}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRoadmapId((prev) => (prev === rm.id ? null : rm.id))
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {isOpen ? 'Thu gọn' : 'Chi tiết'}
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteRoadmap(rm)}
                          aria-label="Xóa lộ trình"
                          className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/50 p-5 space-y-4">
                      {rm.teacherNotes && (
                        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-950">
                          <strong>Lời dặn Thầy/Cô: </strong>
                          {rm.teacherNotes}
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {rm.weeks.map((week) => (
                          <div
                            key={week.weekNumber}
                            className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono font-extrabold text-blue-700">
                                  TUẦN 0{week.weekNumber}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {BLUEPRINT_SHORT_LABELS[week.practiceDrill.blueprintId]}
                                </span>
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">{week.title}</h4>
                              <p className="text-xs text-slate-600">{week.objective}</p>
                              {week.recommendedResources.length > 0 && (
                                <p className="text-xs text-slate-600">
                                  <strong>Tài liệu: </strong>
                                  {week.recommendedResources.join(', ')}
                                </p>
                              )}
                              {week.teacherActionNote && (
                                <p className="text-xs text-blue-900 bg-blue-50/70 rounded-lg p-2">
                                  <strong>Ghi chú GV: </strong>
                                  {week.teacherActionNote}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleLaunchRoadmapWeekDrill(rm, week)}
                              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              Xem thử đề luyện Tuần {week.weekNumber}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-2xl bg-white p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{zoomedImage.title}</h3>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={zoomedImage.url}
              alt={zoomedImage.title}
              className="max-h-[75vh] w-auto mx-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
