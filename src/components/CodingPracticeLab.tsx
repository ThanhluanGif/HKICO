import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Blocks,
  CheckCircle2,
  Code2,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { CourseSubject } from '../types/exam';
import {
  type BlocklyRunResult,
  type CodingLabExercise,
  executePythonCode,
  getLabExercisesBySubject,
  type LabCheckResult,
  loadCompletedLabIds,
  type PythonRunResult,
  saveCompletedLabIds,
  type ScratchRunResult,
} from '../utils/codingLabEngine';
import {
  blocklyBlocksToBlocklyState,
  executeBlocklyWorkspaceState,
  executeScratchWorkspaceState,
  scratchBlocksToBlocklyState,
  type BlocklyWorkspaceState,
} from '../utils/blocklyLabAdapter';
import { getHkicoGroupBySubject } from '../utils/knowledgeGraph';
import { HKICO_GROUP_THEMES } from '../utils/hkicoTheme';
import { BlocklyDemoWorkspace } from './BlocklyDemoWorkspace';

interface CodingPracticeLabProps {
  subject: CourseSubject;
  userScope?: string;
  initialChapterId?: string | null;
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
}) => {
  const exercises = useMemo(() => getLabExercisesBySubject(subject), [subject]);
  const group = getHkicoGroupBySubject(subject);
  const theme = HKICO_GROUP_THEMES[group];

  const [selectedId, setSelectedId] = useState<string>(exercises[0]?.id ?? '');
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    loadCompletedLabIds(userScope)
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [hintIndex, setHintIndex] = useState(0);

  // Blockly / Scratch workspace states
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

  useEffect(() => {
    setCompletedIds(loadCompletedLabIds(userScope));
  }, [userScope]);

  // Select matching exercise when subject or initialChapterId changes
  useEffect(() => {
    const byChap = initialChapterId
      ? exercises.find((e) => e.chapterId === initialChapterId)
      : undefined;
    const target = byChap ?? exercises[0];
    if (target) setSelectedId(target.id);
  }, [exercises, initialChapterId]);

  const activeEx: CodingLabExercise | undefined = useMemo(
    () => exercises.find((e) => e.id === selectedId) ?? exercises[0],
    [exercises, selectedId]
  );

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

  const runScratchState = (state: BlocklyWorkspaceState) => {
    if (!activeEx) return;
    const res = executeScratchWorkspaceState(state);
    setScratchResult(res);
    const checks = activeEx.evaluateScratch ? activeEx.evaluateScratch(res) : [];
    setCheckResults(checks);
    if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
      markLabCompleted(activeEx.id);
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
    }
  };

  const runPythonNow = (codeOverride?: string) => {
    if (!activeEx) return;
    const res = executePythonCode(codeOverride ?? pythonCode);
    setPythonResult(res);
    const checks = activeEx.evaluatePython ? activeEx.evaluatePython(res) : [];
    setCheckResults(checks);
    if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
      markLabCompleted(activeEx.id);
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

  if (!activeEx) return null;

  const subjectDoneCount = exercises.filter((ex) => completedIds.includes(ex.id)).length;
  const allChecksPassed = checkResults.length > 0 && checkResults.every((c) => c.passed);
  const activeIdx = exercises.findIndex((e) => e.id === activeEx.id);
  const nextEx = activeIdx >= 0 && activeIdx < exercises.length - 1 ? exercises[activeIdx + 1] : null;

  return (
    <section aria-label="Phòng thực hành lập trình trực tiếp" className="space-y-4">
      {/* Compact Top Exercise Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-white shrink-0 ${theme.accentDotClass}`}
            >
              {subject === 'python' ? (
                <Terminal className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Blocks className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242] leading-tight">
                {subject === 'scratch'
                  ? 'Phòng thực hành Scratch 3.0 (Kéo-thả khối trực tiếp)'
                  : subject === 'blockly'
                  ? 'Phòng thực hành Blockly Demo Code (Kéo-thả & Sinh mã)'
                  : 'Phòng thực hành Python 3 & Blockly → Python'}
              </h2>
              <p className="text-xs text-slate-500">
                Chọn bài bên dưới → kéo thả khối hoặc viết mã → bấm Chạy để chấm tự động.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0B2242] tabular-nums">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            Hoàn thành {subjectDoneCount}/{exercises.length} bài
          </div>
        </div>

        {/* Horizontal Exercise Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {exercises.map((ex) => {
            const isSelected = ex.id === activeEx.id;
            const isDone = completedIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedId(ex.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-[#0B2242] text-white border-[#0B2242] shadow-xs'
                    : isDone
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-mono tabular-nums ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isDone ? '✓' : ex.number}
                </span>
                <span>{ex.title}</span>
              </button>
            );
          })}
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
                  Bài {activeEx.number}/{exercises.length}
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
                    Đã đạt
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
                      {nextEx && (
                        <button
                          type="button"
                          onClick={() => setSelectedId(nextEx.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                        >
                          Sang Bài {nextEx.number}: {nextEx.title}
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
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
                        { label: 'if / elif', snippet: 'if x >= 80:\n    print("Pass")\nelse:\n    print("Try")\n' },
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

      {/* Keep reference to live state to avoid unused warnings while allowing future autosave */}
      <span className="sr-only" data-block-count={workspaceLiveState.blocks?.blocks.length ?? 0} />
    </section>
  );
};

/* ============================================================================
   SCRATCH 2D SVG STAGE (COORDINATES + PEN STROKES + ORIENTED SPRITE)
   ============================================================================ */

const ScratchStageSvg: React.FC<{ result: ScratchRunResult | null }> = ({ result }) => {
  // Stage coordinates: x in [-160, 160], y in [-110, 110] -> SVG viewBox 320 x 220
  const toSvgX = (x: number) => 160 + x;
  const toSvgY = (y: number) => 110 - y;

  const spriteX = result?.x ?? 0;
  const spriteY = result?.y ?? 0;
  const heading = result?.direction ?? 90;
  const lastSay = result?.sayHistory[result.sayHistory.length - 1];

  // SVG rotation: Scratch heading 90 = right (0 deg in SVG), 0 = up (-90 deg)
  const svgAngle = heading - 90;

  return (
    <svg
      viewBox="0 0 320 220"
      className="w-full h-auto block"
      role="img"
      aria-label={`Sân khấu Scratch: nhân vật ở tọa độ (${spriteX}, ${spriteY}), hướng ${heading} độ`}
    >
      {/* Subtle 20px grid */}
      <defs>
        <pattern id="scratchStageGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="320" height="220" fill="#FFFFFF" />
      <rect width="320" height="220" fill="url(#scratchStageGrid)" />

      {/* Center axes x=0, y=0 */}
      <line x1="0" y1="110" x2="320" y2="110" stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="4 3" />
      <line x1="160" y1="0" x2="160" y2="220" stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="304" y="105" fontSize="9" fill="#64748B" fontWeight="700">
        +x
      </text>
      <text x="165" y="13" fontSize="9" fill="#64748B" fontWeight="700">
        +y
      </text>
      <text x="164" y="122" fontSize="8.5" fill="#94A3B8">
        (0,0)
      </text>

      {/* Pen Segments */}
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

      {/* Oriented Sprite Marker */}
      <g transform={`translate(${toSvgX(spriteX)}, ${toSvgY(spriteY)}) rotate(${svgAngle})`}>
        <circle r="11" fill="#FF8C1A" stroke="#0B2242" strokeWidth="2" />
        <polygon points="15,0 6,-5 6,5" fill="#0B2242" />
        <circle cx="-2" cy="-3" r="1.5" fill="#FFFFFF" />
        <circle cx="-2" cy="3" r="1.5" fill="#FFFFFF" />
      </g>

      {/* Speech Bubble */}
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
