import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Filter,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  Wand2,
  XCircle,
} from 'lucide-react';
import type { CourseSubject } from '../types/exam';
import {
  type BlocklyRunResult,
  executePythonCode,
  getLabExercisesBySubject,
  type LabCheckResult,
  loadCompletedLabIds,
  type PythonRunResult,
  saveCompletedLabIds,
  type ScratchRunResult,
} from '../utils/codingLabEngine';
import {
  type CodingLabDifficulty,
  type ExtendedCodingLabExercise,
  type GeneratedCodingExerciseDto,
  hydrateGeneratedExercise,
  loadSavedAiExercises,
  resolveTopicForBuiltinExercise,
  saveAiExercises,
  SUBJECT_CODING_TOPICS,
  synthesizeParametricExercises,
  verifyGeneratedExercise,
} from '../utils/codingLabAiGenerator';
import {
  blocklyBlocksToBlocklyState,
  executeBlocklyWorkspaceState,
  executeScratchWorkspaceState,
  scratchBlocksToBlocklyState,
  type BlocklyWorkspaceState,
} from '../utils/blocklyLabAdapter';
import { getHkicoGroupBySubject } from '../utils/knowledgeGraph';
import { HKICO_GROUP_THEMES } from '../utils/hkicoTheme';
import {
  isCodeLabExerciseUnlockedForPolicy,
  type StudentAccessPolicy,
} from '../utils/accessPolicy';
import { markDailyCodeLabDone } from '../utils/dailyQuests';
import { BlocklyDemoWorkspace } from './BlocklyDemoWorkspace';

interface CodingPracticeLabProps {
  subject: CourseSubject;
  userScope?: string;
  initialChapterId?: string | null;
  accessPolicy?: StudentAccessPolicy;
  onSubmitCodeToCloud?: (payload: {
    exerciseId: string;
    exerciseTitle: string;
    subject: CourseSubject;
    codeSnapshot: string;
    passed: boolean;
    passedChecks: number;
    totalChecks: number;
  }) => Promise<boolean> | boolean;
}

const DEFAULT_PYTHON_BLOCKLY_STATE: BlocklyWorkspaceState = {
  variables: [{ id: 'var_total', name: 'total', type: '' }],
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'variables_set',
        x: 32,
        y: 26,
        fields: { VAR: { id: 'var_total' } },
        inputs: {
          VALUE: {
            shadow: { type: 'math_number', fields: { NUM: 0 } },
            block: { type: 'math_number', fields: { NUM: 0 } },
          },
        },
        next: {
          block: {
            type: 'text_print',
            inputs: {
              TEXT: {
                block: { type: 'variables_get', fields: { VAR: { id: 'var_total' } } },
              },
            },
          },
        },
      },
    ],
  },
};

export const CodingPracticeLab: React.FC<CodingPracticeLabProps> = ({
  subject,
  userScope = 'guest',
  initialChapterId,
  accessPolicy,
  onSubmitCodeToCloud,
}) => {
  const [cloudSavedId, setCloudSavedId] = useState<string | null>(null);
  const group = getHkicoGroupBySubject(subject);
  const theme = HKICO_GROUP_THEMES[group];
  const topics = SUBJECT_CODING_TOPICS[subject];

  // Saved AI-generated exercises for this subject
  const [aiDtos, setAiDtos] = useState<GeneratedCodingExerciseDto[]>(() =>
    loadSavedAiExercises(userScope, subject)
  );
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    loadCompletedLabIds(userScope)
  );

  // Sync saved lists when user or subject changes
  useEffect(() => {
    setCompletedIds(loadCompletedLabIds(userScope));
    setAiDtos(loadSavedAiExercises(userScope, subject));
  }, [userScope, subject]);

  // Unified exercise list: AI-generated items on top + built-in HKICO bank
  const allExercises: ExtendedCodingLabExercise[] = useMemo(() => {
    const builtins: ExtendedCodingLabExercise[] = getLabExercisesBySubject(subject).map((ex) => {
      const resolved = resolveTopicForBuiltinExercise(ex);
      return {
        ...ex,
        topicId: resolved.topicId,
        topicLabel: resolved.topicLabel,
        isAiGenerated: false,
      };
    });
    const aiHydrated = aiDtos.map((dto, idx) => hydrateGeneratedExercise(dto, idx + 1));
    return [...aiHydrated, ...builtins].map((ex, idx) => ({
      ...ex,
      number: idx + 1,
    }));
  }, [subject, aiDtos]);

  // View mode: 'list' (question list + AI generator) or 'workspace' (Blockly/Scratch/Python IDE)
  const [viewMode, setViewMode] = useState<'list' | 'workspace'>(() =>
    initialChapterId ? 'workspace' : 'list'
  );
  const [selectedId, setSelectedId] = useState<string>(allExercises[0]?.id ?? '');

  // List filters
  const [filterTopicId, setFilterTopicId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'todo' | 'done' | 'ai'>('all');

  // AI Generator Form State
  const [aiTopicId, setAiTopicId] = useState<string>('all');
  const [aiDifficulty, setAiDifficulty] = useState<CodingLabDifficulty | 'all'>('all');
  const [aiCount, setAiCount] = useState<number>(2);
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [aiNotice, setAiNotice] = useState<{
    message: string;
    firstId?: string;
    isError?: boolean;
  } | null>(null);

  // Per-exercise workspace states
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [hintIndex, setHintIndex] = useState(0);
  const [workspaceInitialState, setWorkspaceInitialState] = useState<BlocklyWorkspaceState>({});
  const [workspaceLiveState, setWorkspaceLiveState] = useState<BlocklyWorkspaceState>({});
  const [workspaceVersion, setWorkspaceVersion] = useState(1);

  // Python IDE state + optional Blockly-to-Python sandbox mode
  const [pythonCode, setPythonCode] = useState<string>('');
  const [pythonIdeMode, setPythonIdeMode] = useState<'code' | 'blocks'>('code');
  const [pythonBlockState, setPythonBlockState] = useState<BlocklyWorkspaceState>(
    DEFAULT_PYTHON_BLOCKLY_STATE
  );
  const [pythonBlockVersion, setPythonBlockVersion] = useState(1);

  // Execution & check results
  const [scratchResult, setScratchResult] = useState<ScratchRunResult | null>(null);
  const [blocklyResult, setBlocklyResult] = useState<BlocklyRunResult | null>(null);
  const [pythonResult, setPythonResult] = useState<PythonRunResult | null>(null);
  const [checkResults, setCheckResults] = useState<LabCheckResult[]>([]);

  // Reset filters when subject changes
  useEffect(() => {
    setFilterTopicId('all');
    setFilterStatus('all');
    setAiTopicId('all');
    setAiNotice(null);
  }, [subject]);

  // If jumped directly from a LessonSlideStudio chapter, open that chapter's exercise in workspace
  useEffect(() => {
    if (initialChapterId) {
      const byChap = allExercises.find((e) => e.chapterId === initialChapterId);
      if (byChap) {
        setSelectedId(byChap.id);
        setViewMode('workspace');
        return;
      }
    }
    if (!allExercises.some((e) => e.id === selectedId) && allExercises[0]) {
      setSelectedId(allExercises[0].id);
    }
  }, [initialChapterId, allExercises, selectedId]);

  const activeEx: ExtendedCodingLabExercise | undefined = useMemo(
    () => allExercises.find((e) => e.id === selectedId) ?? allExercises[0],
    [allExercises, selectedId]
  );

  // Filtered list for the Question List view
  const filteredExercises = useMemo(() => {
    return allExercises.filter((ex) => {
      if (filterTopicId !== 'all' && ex.topicId !== filterTopicId) return false;
      if (filterStatus === 'done' && !completedIds.includes(ex.id)) return false;
      if (filterStatus === 'todo' && completedIds.includes(ex.id)) return false;
      if (filterStatus === 'ai' && !ex.isAiGenerated) return false;
      return true;
    });
  }, [allExercises, filterTopicId, filterStatus, completedIds]);

  // Load starter workspace whenever active exercise changes
  useEffect(() => {
    if (!activeEx) return;
    setCheckedSteps({});
    setHintIndex(0);
    setCheckResults([]);
    setScratchResult(null);
    setBlocklyResult(null);
    setPythonResult(null);

    if (activeEx.subject === 'scratch') {
      const state = scratchBlocksToBlocklyState(activeEx.starterScratch ?? []);
      setWorkspaceInitialState(state);
      setWorkspaceLiveState(state);
      setWorkspaceVersion((v) => v + 1);
      setScratchResult(executeScratchWorkspaceState(state));
    } else if (activeEx.subject === 'blockly') {
      const state = blocklyBlocksToBlocklyState(activeEx.starterBlockly ?? []);
      setWorkspaceInitialState(state);
      setWorkspaceLiveState(state);
      setWorkspaceVersion((v) => v + 1);
      setBlocklyResult(executeBlocklyWorkspaceState(state));
    } else {
      setPythonCode(activeEx.starterPython ?? '');
      setPythonIdeMode('code');
    }
  }, [activeEx]);

  const markLabCompleted = (labId: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(labId)) return prev;
      const next = [...prev, labId];
      saveCompletedLabIds(userScope, next);
      return next;
    });
  };

  const openExerciseInWorkspace = (exId: string) => {
    const idx = allExercises.findIndex((e) => e.id === exId);
    if (accessPolicy && !isCodeLabExerciseUnlockedForPolicy(idx, accessPolicy)) {
      setAiNotice({
        message: `Chế độ trải nghiệm mở sẵn ${accessPolicy.maxCodeLabExercises} bài Code Lab đầu. Xếp lớp tại SteamLab TL để mở khóa toàn bộ kho thực hành & AI tạo đề!`,
        isError: true,
      });
      return;
    }
    setSelectedId(exId);
    setViewMode('workspace');
  };

  const handleDeleteAiExercise = (exId: string) => {
    setAiDtos((prev) => {
      const next = prev.filter((item) => item.id !== exId);
      saveAiExercises(userScope, subject, next);
      return next;
    });
  };

  const handleGenerateAiExercises = async (overrideTopicId?: string, autoOpenFirst = false) => {
    if (accessPolicy && !accessPolicy.canUseAiExerciseGenerator) {
      setAiNotice({
        message:
          'Tính năng AI tự sinh bài tập thực hành mở khóa khi tài khoản được xếp lớp chính thức tại SteamLab TL.',
        isError: true,
      });
      return;
    }
    const targetTopic = overrideTopicId ?? aiTopicId;
    setAiBusy(true);
    setAiNotice(null);

    try {
      let created: GeneratedCodingExerciseDto[] = [];
      let usedGemini = false;

      try {
        const resp = await fetch('/api/ai/generate-coding-exercises', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject,
            topicId: targetTopic,
            difficulty: aiDifficulty,
            count: overrideTopicId ? 1 : aiCount,
            customPrompt: aiPrompt.trim(),
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            exercises?: GeneratedCodingExerciseDto[];
            source?: string;
          };
          if (Array.isArray(data.exercises)) {
            created = data.exercises.filter((item) => verifyGeneratedExercise(item));
            usedGemini = data.source === 'gemini';
          }
        }
      } catch {
        // Fallback to local verified synthesizer below
      }

      if (created.length === 0) {
        created = synthesizeParametricExercises({
          subject,
          topicId: targetTopic,
          difficulty: aiDifficulty,
          count: overrideTopicId ? 1 : aiCount,
          seed: Date.now() + Math.floor(Math.random() * 10000),
          customPrompt: aiPrompt.trim(),
        });
      }

      if (created.length > 0) {
        setAiDtos((prev) => {
          const next = [...created, ...prev].slice(0, 30);
          saveAiExercises(userScope, subject, next);
          return next;
        });
        setFilterStatus('all');
        if (targetTopic !== 'all') setFilterTopicId(targetTopic);

        const firstId = created[0].id;
        setAiNotice({
          message: `Đã tạo ${created.length} bài thực hành mới (${
            usedGemini ? 'Gemini AI' : 'Bộ sinh HKICO thông minh'
          }) và kiểm chứng 100% lời giải.`,
          firstId,
        });

        if (autoOpenFirst) {
          setSelectedId(firstId);
          setViewMode('workspace');
        }
      } else {
        setAiNotice({
          message: 'Chưa tạo được bài mới lúc này, bạn vui lòng thử lại.',
          isError: true,
        });
      }
    } finally {
      setAiBusy(false);
    }
  };

  const syncLabSubmissionToCloud = (
    exId: string,
    exTitle: string,
    codeSnapshot: string,
    checks: Array<{ passed: boolean }>
  ) => {
    const passedChecks = checks.filter((c) => c.passed).length;
    const totalChecks = checks.length;
    const passed = totalChecks > 0 && passedChecks === totalChecks;
    if (passed) {
      markDailyCodeLabDone(userScope);
    }
    if (!onSubmitCodeToCloud) return;
    void Promise.resolve(
      onSubmitCodeToCloud({
        exerciseId: exId,
        exerciseTitle: exTitle,
        subject,
        codeSnapshot,
        passed,
        passedChecks,
        totalChecks,
      })
    ).then((ok) => {
      if (ok) setCloudSavedId(exId);
    });
  };

  const runScratchState = (state: BlocklyWorkspaceState) => {
    if (!activeEx) return;
    const res = executeScratchWorkspaceState(state);
    setScratchResult(res);
    const checks = activeEx.evaluateScratch ? activeEx.evaluateScratch(res) : [];
    setCheckResults(checks);
    if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
      markLabCompleted(activeEx.id);
      syncLabSubmissionToCloud(activeEx.id, activeEx.title, JSON.stringify(state), checks);
    }
  };

  const runBlocklyState = (state: BlocklyWorkspaceState) => {
    if (!activeEx) return;
    const res = executeBlocklyWorkspaceState(state);
    setBlocklyResult(res);
    const checks = activeEx.evaluateBlockly ? activeEx.evaluateBlockly(res) : [];
    setCheckResults(checks);
    if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
      markLabCompleted(activeEx.id);
      syncLabSubmissionToCloud(activeEx.id, activeEx.title, JSON.stringify(state), checks);
    }
  };

  const runPythonNow = (codeOverride?: string) => {
    if (!activeEx) return;
    const sourceCode = codeOverride ?? pythonCode;
    const res = executePythonCode(sourceCode);
    setPythonResult(res);
    const checks = activeEx.evaluatePython ? activeEx.evaluatePython(res) : [];
    setCheckResults(checks);
    if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
      markLabCompleted(activeEx.id);
      syncLabSubmissionToCloud(activeEx.id, activeEx.title, sourceCode, checks);
    }
  };

  const handleResetStarter = () => {
    if (!activeEx) return;
    setCheckResults([]);
    if (activeEx.subject === 'scratch') {
      const state = scratchBlocksToBlocklyState(activeEx.starterScratch ?? []);
      setWorkspaceInitialState(state);
      setWorkspaceLiveState(state);
      setWorkspaceVersion((v) => v + 1);
      setScratchResult(executeScratchWorkspaceState(state));
    } else if (activeEx.subject === 'blockly') {
      const state = blocklyBlocksToBlocklyState(activeEx.starterBlockly ?? []);
      setWorkspaceInitialState(state);
      setWorkspaceLiveState(state);
      setWorkspaceVersion((v) => v + 1);
      setBlocklyResult(executeBlocklyWorkspaceState(state));
    } else {
      setPythonCode(activeEx.starterPython ?? '');
      setPythonResult(null);
    }
  };

  const handleLoadSolution = () => {
    if (!activeEx) return;
    if (activeEx.subject === 'scratch') {
      const state = scratchBlocksToBlocklyState(activeEx.solutionScratch ?? []);
      setWorkspaceInitialState(state);
      setWorkspaceLiveState(state);
      setWorkspaceVersion((v) => v + 1);
      runScratchState(state);
    } else if (activeEx.subject === 'blockly') {
      const state = blocklyBlocksToBlocklyState(activeEx.solutionBlockly ?? []);
      setWorkspaceInitialState(state);
      setWorkspaceLiveState(state);
      setWorkspaceVersion((v) => v + 1);
      runBlocklyState(state);
    } else {
      const sol = activeEx.solutionPython ?? '';
      setPythonCode(sol);
      setPythonIdeMode('code');
      runPythonNow(sol);
    }
  };

  const subjectDoneCount = allExercises.filter((ex) => completedIds.includes(ex.id)).length;
  const activeIdx = activeEx ? allExercises.findIndex((e) => e.id === activeEx.id) : -1;
  const prevEx = activeIdx > 0 ? allExercises[activeIdx - 1] : null;
  const nextEx =
    activeIdx >= 0 && activeIdx < allExercises.length - 1 ? allExercises[activeIdx + 1] : null;
  const allChecksPassed = checkResults.length > 0 && checkResults.every((c) => c.passed);

  /* ==========================================================================
     VIEW 1: QUESTION LIST + AI TOPIC EXERCISE GENERATOR
     ========================================================================== */
  if (viewMode === 'list' || !activeEx) {
    return (
      <section aria-label="Danh sách bài tập thực hành và AI tạo đề" className="space-y-4">
        {/* Header Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-white shrink-0 ${theme.accentDotClass}`}
            >
              <ListChecks className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B2242] leading-tight">
                Danh sách bài tập thực hành{' '}
                {subject === 'scratch'
                  ? 'Scratch 3.0'
                  : subject === 'blockly'
                  ? 'Blockly Demo Code'
                  : 'Python 3'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Chọn câu hỏi bên dưới để mở phòng code kéo-thả, hoặc dùng AI tạo thêm đề mới theo chủ đề.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0B2242] tabular-nums">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Đã đạt {subjectDoneCount}/{allExercises.length} bài
            </span>
            {activeEx && (
              <button
                type="button"
                onClick={() => setViewMode('workspace')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#133463] px-3.5 py-2 text-xs font-extrabold text-white transition-colors cursor-pointer"
              >
                <Blocks className="w-4 h-4" aria-hidden="true" />
                Mở phòng thực hành
              </button>
            )}
          </div>
        </div>

        {/* AI Topic Exercise Generator Studio */}
        <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/40 p-4 sm:p-5 shadow-[0_1px_4px_rgba(2,132,199,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0284C7] text-white shrink-0">
                <Wand2 className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#0B2242]">
                  AI Tạo đề thực hành theo chủ đề
                </h3>
                <p className="text-xs text-slate-600">
                  Mọi bài AI sinh ra đều tự kiểm chứng lời giải 100% trước khi đưa vào danh sách làm bài.
                </p>
              </div>
            </div>
            {aiDtos.length > 0 && (
              <span className="rounded-lg bg-sky-100 border border-sky-200 px-2.5 py-1 text-[11px] font-bold text-sky-900 tabular-nums">
                {aiDtos.length} bài do AI tạo
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Topic select */}
            <div className="md:col-span-4 space-y-1">
              <label
                htmlFor="ai-coding-topic"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
              >
                Chủ đề ôn tập
              </label>
              <select
                id="ai-coding-topic"
                value={aiTopicId}
                onChange={(e) => setAiTopicId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                <option value="all">Tất cả chủ đề ({topics.length} chủ đề)</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Difficulty select */}
            <div className="md:col-span-2 space-y-1">
              <label
                htmlFor="ai-coding-diff"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
              >
                Độ khó
              </label>
              <select
                id="ai-coding-diff"
                value={aiDifficulty}
                onChange={(e) =>
                  setAiDifficulty(e.target.value as CodingLabDifficulty | 'all')
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                <option value="all">Ngẫu nhiên</option>
                <option value="Cơ bản">Cơ bản</option>
                <option value="Trung bình">Trung bình</option>
                <option value="Nâng cao">Nâng cao</option>
              </select>
            </div>

            {/* Count select */}
            <div className="md:col-span-2 space-y-1">
              <label
                htmlFor="ai-coding-count"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
              >
                Số bài
              </label>
              <select
                id="ai-coding-count"
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                <option value={1}>1 bài</option>
                <option value={2}>2 bài</option>
                <option value={3}>3 bài</option>
              </select>
            </div>

            {/* Optional custom prompt */}
            <div className="md:col-span-4 space-y-1">
              <label
                htmlFor="ai-coding-prompt"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
              >
                Yêu cầu thêm (tuỳ chọn)
              </label>
              <div className="flex gap-2">
                <input
                  id="ai-coding-prompt"
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder={
                    subject === 'scratch'
                      ? 'VD: Vẽ ngũ giác đều...'
                      : subject === 'blockly'
                      ? 'VD: Tổng bội số của 3...'
                      : 'VD: Slicing đảo chuỗi...'
                  }
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleGenerateAiExercises()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 px-3.5 py-2 text-xs font-extrabold text-white whitespace-nowrap shadow-xs transition-colors active:scale-[0.98] cursor-pointer shrink-0"
                >
                  {aiBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      AI Tạo đề
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {aiNotice && (
            <div
              role="status"
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                aiNotice.isError
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950'
              }`}
            >
              <span className="font-semibold">{aiNotice.message}</span>
              {aiNotice.firstId && (
                <button
                  type="button"
                  onClick={() => openExerciseInWorkspace(aiNotice.firstId!)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1 text-xs font-extrabold text-white transition-colors cursor-pointer"
                >
                  Làm bài AI vừa tạo
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Filter Bar + Vertical Exercise Question List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            {/* Topic Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1">
                <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                Chủ đề:
              </span>
              <button
                type="button"
                onClick={() => setFilterTopicId('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filterTopicId === 'all'
                    ? 'bg-[#0B2242] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tất cả ({allExercises.length})
              </button>
              {topics.map((t) => {
                const count = allExercises.filter((e) => e.topicId === t.id).length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilterTopicId(t.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      filterTopicId === t.id
                        ? 'bg-[#0B2242] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Status Filter Pills */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'todo', label: 'Chưa làm' },
                  { id: 'done', label: 'Đã đạt' },
                  { id: 'ai', label: 'AI tạo' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    filterStatus === tab.id
                      ? 'bg-white text-[#0B2242] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vertical Question List */}
          {filteredExercises.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700">
                Chưa có câu hỏi nào khớp bộ lọc này.
              </p>
              <p className="text-xs text-slate-500">
                Bạn có thể đổi bộ lọc hoặc bấm “AI Tạo đề” ở trên để sinh ngay bài mới cho chủ đề này.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredExercises.map((ex) => {
                const isDone = completedIds.includes(ex.id);
                const idx = allExercises.findIndex((item) => item.id === ex.id);
                const isUnlocked = accessPolicy
                  ? isCodeLabExerciseUnlockedForPolicy(idx, accessPolicy)
                  : true;
                return (
                  <div
                    key={ex.id}
                    className={`py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group ${
                      isUnlocked ? '' : 'opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-extrabold tabular-nums shrink-0 ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : ex.isAiGenerated
                            ? 'bg-sky-100 text-sky-800 border border-sky-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {isDone ? '✓' : String(ex.number).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-extrabold text-[#0B2242] leading-snug">
                            {ex.title}
                          </h3>
                          <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                            {ex.topicLabel}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-bold border ${
                              ex.difficulty === 'Cơ bản'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : ex.difficulty === 'Trung bình'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {ex.difficulty}
                          </span>
                          {ex.isAiGenerated && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10.5px] font-extrabold text-sky-800">
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              AI tạo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {ex.goal}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                      {ex.isAiGenerated && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAiExercise(ex.id)}
                          title="Xóa bài AI này khỏi danh sách"
                          aria-label={`Xóa bài ${ex.title}`}
                          className="p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                      {isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => openExerciseInWorkspace(ex.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                            isDone
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-[#0B2242] text-white hover:bg-[#133463]'
                          }`}
                        >
                          {isDone ? 'Làm lại' : 'Làm bài ngay'}
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 whitespace-nowrap">
                          Chờ xếp lớp
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  /* ==========================================================================
     VIEW 2: ACTIVE PRACTICE WORKSPACE (BLOCKLY DEMO CODE / SCRATCH / PYTHON)
     ========================================================================== */
  return (
    <section aria-label="Phòng thực hành lập trình trực tiếp" className="space-y-4">
      {/* Compact Workspace Top Navigation Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-[#0B2242] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Danh sách bài tập ({allExercises.length})
          </button>

          <span className="hidden sm:inline text-slate-300">|</span>

          <div className="flex items-center gap-1.5">
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              {activeEx.topicLabel}
            </span>
            {activeEx.isAiGenerated && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-extrabold text-sky-800">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                AI tạo
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleGenerateAiExercises(activeEx.topicId, true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-60 px-3 py-1.5 text-xs font-extrabold text-sky-900 transition-colors cursor-pointer"
          >
            {aiBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            AI tạo bài mới cùng chủ đề
          </button>

          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              disabled={!prevEx}
              onClick={() => prevEx && setSelectedId(prevEx.id)}
              aria-label="Bài trước"
              className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-2.5 text-xs font-mono font-bold text-slate-700 tabular-nums border-x border-slate-200">
              {activeEx.number}/{allExercises.length}
            </span>
            <button
              type="button"
              disabled={!nextEx}
              onClick={() => nextEx && setSelectedId(nextEx.id)}
              aria-label="Bài tiếp theo"
              className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-default"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left Step-by-Step Guide (4 cols) | Right Interactive IDE (8 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: STEP-BY-STEP INSTRUCTIONS + AUTO-CHECK */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-extrabold text-sky-800 tabular-nums">
                  Bài {activeEx.number}/{allExercises.length}
                </span>
                <span
                  className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-bold border ${
                    activeEx.difficulty === 'Cơ bản'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : activeEx.difficulty === 'Trung bình'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {activeEx.difficulty}
                </span>
                {completedIds.includes(activeEx.id) && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {cloudSavedId === activeEx.id ? 'Đã đạt · Đã gửi Thầy/Cô' : 'Đã đạt'}
                  </span>
                )}
              </div>
              <h3 className="text-base font-extrabold text-[#0B2242] leading-snug">
                {activeEx.title}
              </h3>
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600">
                {activeEx.goal}
              </p>
            </div>

            {/* Step-by-Step Interactive Checklist */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Hướng dẫn từng bước (Step-by-Step)
              </p>
              <ol className="space-y-2">
                {activeEx.steps.map((step, idx) => {
                  const key = `${activeEx.id}-s-${idx}`;
                  const checked = Boolean(checkedSteps[key]);
                  return (
                    <li key={key}>
                      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 cursor-pointer hover:bg-sky-50/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
                        />
                        <span
                          className={`text-xs leading-relaxed ${
                            checked ? 'line-through text-slate-400' : 'text-slate-700 font-medium'
                          }`}
                        >
                          <strong className="font-bold text-[#0B2242] mr-1">
                            Bước {idx + 1}:
                          </strong>
                          {step}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Progressive Hints */}
            {activeEx.hints.length > 0 && (
              <div className="pt-1 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setHintIndex((prev) =>
                      prev < activeEx.hints.length ? prev + 1 : prev
                    )
                  }
                  disabled={hintIndex >= activeEx.hints.length}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 disabled:text-slate-400 cursor-pointer disabled:cursor-default"
                >
                  <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                  {hintIndex === 0
                    ? `Xem gợi ý (0/${activeEx.hints.length})`
                    : hintIndex < activeEx.hints.length
                    ? `Xem thêm gợi ý (${hintIndex}/${activeEx.hints.length})`
                    : `Đã mở đủ ${activeEx.hints.length} gợi ý`}
                </button>
                {hintIndex > 0 && (
                  <div className="space-y-1.5">
                    {activeEx.hints.slice(0, hintIndex).map((h, i) => (
                      <p
                        key={i}
                        className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950 leading-relaxed"
                      >
                        <strong>Gợi ý {i + 1}:</strong> {h}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Auto-Check Results */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Kết quả chấm tự động
                </p>
                {checkResults.length > 0 && (
                  <span
                    className={`text-[11px] font-extrabold tabular-nums ${
                      allChecksPassed ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {checkResults.filter((c) => c.passed).length}/{checkResults.length} đạt
                  </span>
                )}
              </div>

              {checkResults.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                  Bấm nút{' '}
                  <strong className="text-[#0B2242]">
                    {subject === 'scratch' ? 'Chạy Cờ Xanh' : 'Chạy & Kiểm tra'}
                  </strong>{' '}
                  để hệ thống tự chấm bài làm của bạn.
                </p>
              ) : (
                <div className="space-y-2">
                  {checkResults.map((c, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                        c.passed
                          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                          : 'border-rose-200 bg-rose-50/80 text-rose-950'
                      }`}
                    >
                      {c.passed ? (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold leading-snug">{c.label}</p>
                        <p className="text-[11px] opacity-85 mt-0.5 font-mono">{c.detail}</p>
                      </div>
                    </div>
                  ))}

                  {allChecksPassed && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-600 p-3 text-white space-y-2">
                      <p className="text-xs font-extrabold">
                        Xuất sắc! Bạn đã hoàn thành bài thực hành này.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {nextEx && (
                          <button
                            type="button"
                            onClick={() => setSelectedId(nextEx.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                          >
                            Bài tiếp theo
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleGenerateAiExercises(activeEx.topicId, true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          AI tạo bài mới
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: REAL BLOCKLY DEMO CODE / SCRATCH 3.0 / PYTHON 3 WORKSPACE */}
        <div className="xl:col-span-8 space-y-4 min-w-0">
          {/* ===================== SCRATCH 3.0 WORKSPACE ===================== */}
          {subject === 'scratch' && (
            <>
              <BlocklyDemoWorkspace
                mode="scratch"
                initialState={workspaceInitialState}
                stateVersion={workspaceVersion}
                heightClass="h-[460px] sm:h-[500px]"
                onStateChange={(st) => setWorkspaceLiveState(st)}
                onRun={(st) => runScratchState(st)}
                onResetStarter={handleResetStarter}
                onLoadSolution={handleLoadSolution}
                runLabel="Chạy Cờ Xanh"
              />

              {/* Live 2D Scratch Stage + Pen Drawing + Telemetry */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Sân khấu Scratch 2D (Tọa độ & Bút vẽ Pen)
                  </h3>
                  {scratchResult && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums">
                      <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 font-bold text-sky-900">
                        x: {scratchResult.x}
                      </span>
                      <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 font-bold text-sky-900">
                        y: {scratchResult.y}
                      </span>
                      <span className="rounded-lg bg-slate-100 border border-slate-200 px-2 py-0.5 font-bold text-slate-700">
                        hướng: {scratchResult.direction}°
                      </span>
                      <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-emerald-800">
                        nét vẽ: {scratchResult.penSegments.length}
                      </span>
                    </div>
                  )}
                </div>

                {scratchResult && !scratchResult.ok && scratchResult.errorVi && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
                  >
                    {scratchResult.errorVi}
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  <div className="md:col-span-8 rounded-xl border border-slate-200 bg-[#F8FAFC] overflow-hidden">
                    <ScratchStageSvg result={scratchResult} />
                  </div>
                  <div className="md:col-span-4 space-y-2.5">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Bong bóng nói (Say)
                      </p>
                      {scratchResult && scratchResult.sayHistory.length > 0 ? (
                        <div className="space-y-1">
                          {scratchResult.sayHistory.map((msg, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-bold text-purple-900 font-mono"
                            >
                              “{msg}”
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Chưa có lệnh say.</p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Biến số (Variables)
                      </p>
                      {scratchResult && Object.keys(scratchResult.variables).length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(scratchResult.variables).map(([k, v]) => (
                            <span
                              key={k}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FF8C1A] px-2.5 py-1 text-xs font-bold text-white font-mono tabular-nums"
                            >
                              {k} = {v}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Chưa có biến số.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ===================== BLOCKLY DEMO CODE WORKSPACE ===================== */}
          {subject === 'blockly' && (
            <>
              <BlocklyDemoWorkspace
                mode="blockly"
                initialState={workspaceInitialState}
                stateVersion={workspaceVersion}
                heightClass="h-[480px] sm:h-[520px]"
                onStateChange={(st) => setWorkspaceLiveState(st)}
                onRun={(st) => runBlocklyState(st)}
                onResetStarter={handleResetStarter}
                onLoadSolution={handleLoadSolution}
                runLabel="Chạy & Kiểm tra"
              />

              {/* Console Output & Variable Inspector */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-[#0F172A] text-slate-100 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                      <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                      Console Kết quả (print)
                    </span>
                    {blocklyResult && (
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {blocklyResult.executedSteps} bước
                      </span>
                    )}
                  </div>

                  {blocklyResult && !blocklyResult.ok && blocklyResult.errorVi && (
                    <p role="alert" className="text-xs text-rose-300 font-mono">
                      Lỗi: {blocklyResult.errorVi}
                    </p>
                  )}

                  {blocklyResult && blocklyResult.outputs.length > 0 ? (
                    <div className="font-mono text-xs space-y-1 text-emerald-300">
                      {blocklyResult.outputs.map((line, i) => (
                        <div key={i} className="flex gap-2">
                          <span className="text-slate-500 select-none">&gt;</span>
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic font-mono">
                      Bấm “Chạy & Kiểm tra” để xem kết quả in ra tại đây.
                    </p>
                  )}
                </div>

                <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Bảng giá trị biến
                  </p>
                  {blocklyResult && Object.keys(blocklyResult.variables).length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(blocklyResult.variables).map(([k, v]) => (
                        <span
                          key={k}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-900 font-mono tabular-nums"
                        >
                          <span>{k}</span>
                          <span className="text-purple-400">=</span>
                          <span>{v}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      Chưa có biến nào được gán giá trị.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ===================== PYTHON 3 + BLOCKLY-TO-PYTHON IDE ===================== */}
          {subject === 'python' && (
            <div className="space-y-4">
              {/* Mode Switcher: Direct Python 3 Code | Drag Blockly -> Python */}
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setPythonIdeMode('code')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    pythonIdeMode === 'code'
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Trình soạn thảo Python 3
                </button>
                <button
                  type="button"
                  onClick={() => setPythonIdeMode('blocks')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    pythonIdeMode === 'blocks'
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Blocks className="w-3.5 h-3.5" aria-hidden="true" />
                  Kéo khối Blockly → Python
                </button>
              </div>

              {pythonIdeMode === 'blocks' ? (
                <BlocklyDemoWorkspace
                  mode="blockly"
                  initialState={pythonBlockState}
                  stateVersion={pythonBlockVersion}
                  heightClass="h-[460px] sm:h-[500px]"
                  onStateChange={(st) => setPythonBlockState(st)}
                  onResetStarter={() => {
                    setPythonBlockState(DEFAULT_PYTHON_BLOCKLY_STATE);
                    setPythonBlockVersion((v) => v + 1);
                  }}
                  onSendPythonToEditor={(genPy) => {
                    setPythonCode(genPy);
                    setPythonIdeMode('code');
                  }}
                />
              ) : (
                <>
                  <div className="rounded-2xl border border-slate-200 bg-[#0F172A] text-slate-100 overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.08)]">
                    {/* Python IDE Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        <span className="font-mono text-xs font-bold text-slate-200">
                          main.py · Python 3
                        </span>
                        <span className="hidden sm:inline text-[11px] text-slate-400">
                          (Ctrl/Cmd + Enter để chạy nhanh)
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => runPythonNow()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white transition-colors active:scale-[0.98] cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          Chạy & Kiểm tra
                        </button>
                        <button
                          type="button"
                          onClick={handleResetStarter}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Đặt lại
                        </button>
                        <button
                          type="button"
                          onClick={handleLoadSolution}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-bold text-sky-200 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          Nạp mẫu
                        </button>
                      </div>
                    </div>

                    {/* Quick Python Snippet Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 bg-slate-900/60 border-b border-slate-800/90 text-[11px]">
                      <span className="text-slate-400 font-semibold mr-1">Chèn nhanh:</span>
                      {[
                        { label: 'for range', snippet: 'for i in range(1, 11):\n    print(i)\n' },
                        {
                          label: 'if / elif',
                          snippet: 'if x >= 80:\n    print("Pass")\nelse:\n    print("Try")\n',
                        },
                        { label: 'def hàm', snippet: 'def solve(n):\n    return n\n' },
                        { label: 'print()', snippet: 'print()\n' },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() =>
                            setPythonCode((prev) =>
                              prev.endsWith('\n') || !prev
                                ? `${prev}${item.snippet}`
                                : `${prev}\n${item.snippet}`
                            )
                          }
                          className="rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-2 py-0.5 font-mono text-sky-300 transition-colors cursor-pointer"
                        >
                          + {item.label}
                        </button>
                      ))}
                    </div>

                    {/* Numbered Editor Body */}
                    <div className="relative flex min-h-[290px] font-mono text-[13px] leading-6">
                      <div
                        aria-hidden="true"
                        className="select-none py-3 px-3 bg-slate-900/80 border-r border-slate-800 text-right text-slate-500 tabular-nums shrink-0"
                      >
                        {pythonCode.split('\n').map((_, idx) => (
                          <div key={idx}>{idx + 1}</div>
                        ))}
                      </div>
                      <textarea
                        value={pythonCode}
                        onChange={(e) => setPythonCode(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                            e.preventDefault();
                            runPythonNow();
                            return;
                          }
                          if (e.key === 'Tab') {
                            e.preventDefault();
                            const target = e.currentTarget;
                            const start = target.selectionStart;
                            const end = target.selectionEnd;
                            const updated = `${pythonCode.slice(0, start)}    ${pythonCode.slice(end)}`;
                            setPythonCode(updated);
                            requestAnimationFrame(() => {
                              target.selectionStart = target.selectionEnd = start + 4;
                            });
                          }
                        }}
                        spellCheck={false}
                        aria-label="Trình soạn thảo mã Python 3"
                        className="flex-1 w-full bg-transparent text-slate-100 p-3 outline-none resize-y min-h-[290px]"
                      />
                    </div>
                  </div>

                  {/* Python Terminal + Variable Inspector */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-[#0F172A] text-slate-100 p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                          <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                          Terminal Python 3
                        </span>
                        {pythonResult && (
                          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                            {pythonResult.executedSteps} bước
                          </span>
                        )}
                      </div>

                      {pythonResult && !pythonResult.ok && pythonResult.errorVi && (
                        <p role="alert" className="text-xs text-rose-300 font-mono">
                          {pythonResult.errorVi}
                        </p>
                      )}

                      {pythonResult && pythonResult.outputs.length > 0 ? (
                        <div className="font-mono text-xs space-y-1 text-emerald-300">
                          {pythonResult.outputs.map((line, i) => (
                            <div key={i} className="flex gap-2">
                              <span className="text-slate-500 select-none">&gt;&gt;&gt;</span>
                              <span>{line}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic font-mono">
                          Bấm “Chạy & Kiểm tra” (hoặc Ctrl/Cmd + Enter) để chạy mã Python.
                        </p>
                      )}
                    </div>

                    <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Biến đang lưu trong bộ nhớ
                      </p>
                      {pythonResult && Object.keys(pythonResult.variables).length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(pythonResult.variables).map(([k, v]) => (
                            <span
                              key={k}
                              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900 font-mono tabular-nums"
                            >
                              <span>{k}</span>
                              <span className="text-emerald-500">=</span>
                              <span>{v}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">
                          Chưa có biến toàn cục nào sau khi chạy.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <span className="sr-only" data-block-count={workspaceLiveState.blocks?.blocks.length ?? 0} />
    </section>
  );
};

/* ============================================================================
   SCRATCH 2D SVG STAGE (COORDINATES + PEN STROKES + ORIENTED SPRITE)
   ============================================================================ */

const ScratchStageSvg: React.FC<{ result: ScratchRunResult | null }> = ({ result }) => {
  const toSvgX = (x: number) => 160 + x;
  const toSvgY = (y: number) => 110 - y;

  const spriteX = result?.x ?? 0;
  const spriteY = result?.y ?? 0;
  const heading = result?.direction ?? 90;
  const lastSay = result?.sayHistory[result.sayHistory.length - 1];
  const svgAngle = heading - 90;

  return (
    <svg
      viewBox="0 0 320 220"
      className="w-full h-auto block"
      role="img"
      aria-label={`Sân khấu Scratch: nhân vật ở tọa độ (${spriteX}, ${spriteY}), hướng ${heading} độ`}
    >
      <defs>
        <pattern id="scratchStageGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="320" height="220" fill="#FFFFFF" />
      <rect width="320" height="220" fill="url(#scratchStageGrid)" />

      <line
        x1="0"
        y1="110"
        x2="320"
        y2="110"
        stroke="#CBD5E1"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <line
        x1="160"
        y1="0"
        x2="160"
        y2="220"
        stroke="#CBD5E1"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <text x="304" y="105" fontSize="9" fill="#64748B" fontWeight="700">
        +x
      </text>
      <text x="165" y="13" fontSize="9" fill="#64748B" fontWeight="700">
        +y
      </text>
      <text x="164" y="122" fontSize="8.5" fill="#94A3B8">
        (0,0)
      </text>

      {(result?.penSegments ?? []).map((seg, i) => (
        <line
          key={i}
          x1={toSvgX(seg.x1)}
          y1={toSvgY(seg.y1)}
          x2={toSvgX(seg.x2)}
          y2={toSvgY(seg.y2)}
          stroke="#0284C7"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}

      <g transform={`translate(${toSvgX(spriteX)}, ${toSvgY(spriteY)}) rotate(${svgAngle})`}>
        <circle r="11" fill="#FF8C1A" stroke="#0B2242" strokeWidth="2" />
        <polygon points="15,0 6,-5 6,5" fill="#0B2242" />
        <circle cx="-2" cy="-3" r="1.5" fill="#FFFFFF" />
        <circle cx="-2" cy="3" r="1.5" fill="#FFFFFF" />
      </g>

      {lastSay && (
        <g
          transform={`translate(${Math.min(235, Math.max(45, toSvgX(spriteX) + 14))}, ${Math.max(
            26,
            toSvgY(spriteY) - 24
          )})`}
        >
          <rect
            x="-4"
            y="-15"
            width={Math.max(38, Math.min(110, lastSay.length * 7.5 + 16))}
            height="22"
            rx="8"
            fill="#FFFFFF"
            stroke="#9966FF"
            strokeWidth="1.5"
          />
          <text x="4" y="-1" fontSize="10" fill="#4C1D95" fontWeight="700">
            {lastSay.slice(0, 14)}
          </text>
        </g>
      )}
    </svg>
  );
};

export default CodingPracticeLab;
