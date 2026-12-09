import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Code2,
  Flag,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { CourseSubject } from '../types/exam';
import {
  type BlocklyBlockType,
  type BlocklyLabBlock,
  type BlocklyRunResult,
  type CodingLabExercise,
  type CompareOp,
  executeBlocklyProgram,
  executePythonCode,
  executeScratchProgram,
  generateBlocklyJsCode,
  getLabExercisesBySubject,
  type LabCheckResult,
  loadCompletedLabIds,
  type PythonRunResult,
  saveCompletedLabIds,
  type ScratchBlockType,
  type ScratchLabBlock,
  type ScratchRunResult,
} from '../utils/codingLabEngine';
import { getHkicoGroupBySubject } from '../utils/knowledgeGraph';
import { HKICO_GROUP_THEMES } from '../utils/hkicoTheme';

interface CodingPracticeLabProps {
  subject: CourseSubject;
  userScope?: string;
  initialChapterId?: string | null;
}

let uidCounter = 1;
const nextBlockId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${uidCounter++}`;

function cloneBlocks<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

const SCRATCH_COLORS: Record<ScratchBlockType, string> = {
  go_to: 'bg-[#4C97FF] border-[#3373CC] text-white',
  move: 'bg-[#4C97FF] border-[#3373CC] text-white',
  turn_right: 'bg-[#4C97FF] border-[#3373CC] text-white',
  turn_left: 'bg-[#4C97FF] border-[#3373CC] text-white',
  pen_down: 'bg-[#0FBD8C] border-[#0B8E69] text-white',
  pen_up: 'bg-[#0FBD8C] border-[#0B8E69] text-white',
  set_var: 'bg-[#FF8C1A] border-[#DB6E00] text-white',
  change_var: 'bg-[#FF8C1A] border-[#DB6E00] text-white',
  say: 'bg-[#9966FF] border-[#774DCB] text-white',
  repeat: 'bg-[#FFAB19] border-[#CF8B17] text-slate-950',
};

const BLOCKLY_COLORS: Record<BlocklyBlockType, string> = {
  set_var: 'bg-[#A55B80] border-[#824463] text-white',
  change_var: 'bg-[#A55B80] border-[#824463] text-white',
  count_loop: 'bg-[#5BA55B] border-[#458245] text-white',
  repeat: 'bg-[#5BA55B] border-[#458245] text-white',
  if_compare: 'bg-[#5B80A5] border-[#456382] text-white',
  print: 'bg-[#5BA58C] border-[#43826D] text-white',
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

  // Per-language editor state
  const [scratchBlocks, setScratchBlocks] = useState<ScratchLabBlock[]>([]);
  const [blocklyBlocks, setBlocklyBlocks] = useState<BlocklyLabBlock[]>([]);
  const [pythonCode, setPythonCode] = useState<string>('');

  // Execution results
  const [scratchResult, setScratchResult] = useState<ScratchRunResult | null>(null);
  const [blocklyResult, setBlocklyResult] = useState<BlocklyRunResult | null>(null);
  const [pythonResult, setPythonResult] = useState<PythonRunResult | null>(null);
  const [checkResults, setCheckResults] = useState<LabCheckResult[]>([]);

  useEffect(() => {
    setCompletedIds(loadCompletedLabIds(userScope));
  }, [userScope]);

  // Pick initial exercise when subject or initialChapterId changes
  useEffect(() => {
    const byChap = initialChapterId
      ? exercises.find((e) => e.chapterId === initialChapterId)
      : undefined;
    const target = byChap ?? exercises[0];
    if (target) {
      setSelectedId(target.id);
    }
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
      const init = cloneBlocks(activeEx.starterScratch ?? []);
      setScratchBlocks(init);
      setScratchResult(executeScratchProgram(init));
    } else if (activeEx.subject === 'blockly') {
      const init = cloneBlocks(activeEx.starterBlockly ?? []);
      setBlocklyBlocks(init);
      setBlocklyResult(executeBlocklyProgram(init));
    } else {
      setPythonCode(activeEx.starterPython ?? '');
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

  const handleRunAndCheck = () => {
    if (!activeEx) return;
    if (activeEx.subject === 'scratch') {
      const res = executeScratchProgram(scratchBlocks);
      setScratchResult(res);
      const checks = activeEx.evaluateScratch ? activeEx.evaluateScratch(res) : [];
      setCheckResults(checks);
      if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
        markLabCompleted(activeEx.id);
      }
    } else if (activeEx.subject === 'blockly') {
      const res = executeBlocklyProgram(blocklyBlocks);
      setBlocklyResult(res);
      const checks = activeEx.evaluateBlockly ? activeEx.evaluateBlockly(res) : [];
      setCheckResults(checks);
      if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
        markLabCompleted(activeEx.id);
      }
    } else {
      const res = executePythonCode(pythonCode);
      setPythonResult(res);
      const checks = activeEx.evaluatePython ? activeEx.evaluatePython(res) : [];
      setCheckResults(checks);
      if (res.ok && checks.length > 0 && checks.every((c) => c.passed)) {
        markLabCompleted(activeEx.id);
      }
    }
  };

  const handleResetStarter = () => {
    if (!activeEx) return;
    setCheckResults([]);
    if (activeEx.subject === 'scratch') {
      const init = cloneBlocks(activeEx.starterScratch ?? []);
      setScratchBlocks(init);
      setScratchResult(executeScratchProgram(init));
    } else if (activeEx.subject === 'blockly') {
      const init = cloneBlocks(activeEx.starterBlockly ?? []);
      setBlocklyBlocks(init);
      setBlocklyResult(executeBlocklyProgram(init));
    } else {
      setPythonCode(activeEx.starterPython ?? '');
      setPythonResult(null);
    }
  };

  const handleApplySolution = () => {
    if (!activeEx) return;
    if (activeEx.subject === 'scratch' && activeEx.solutionScratch) {
      setScratchBlocks(cloneBlocks(activeEx.solutionScratch));
    } else if (activeEx.subject === 'blockly' && activeEx.solutionBlockly) {
      setBlocklyBlocks(cloneBlocks(activeEx.solutionBlockly));
    } else if (activeEx.subject === 'python' && activeEx.solutionPython) {
      setPythonCode(activeEx.solutionPython);
    }
  };

  /* ---------------- Scratch Block Mutators ---------------- */
  const createDefaultScratchBlock = (type: ScratchBlockType): ScratchLabBlock => {
    switch (type) {
      case 'go_to':
        return { id: nextBlockId('sc'), type, x: 0, y: 0 };
      case 'move':
        return { id: nextBlockId('sc'), type, steps: 40 };
      case 'turn_right':
        return { id: nextBlockId('sc'), type, degrees: 90 };
      case 'turn_left':
        return { id: nextBlockId('sc'), type, degrees: 90 };
      case 'pen_down':
      case 'pen_up':
        return { id: nextBlockId('sc'), type };
      case 'set_var':
        return { id: nextBlockId('sc'), type, varName: 'score', value: 10 };
      case 'change_var':
        return { id: nextBlockId('sc'), type, varName: 'score', value: 5 };
      case 'say':
        return { id: nextBlockId('sc'), type, text: 'score' };
      case 'repeat':
        return {
          id: nextBlockId('sc'),
          type,
          times: 4,
          children: [{ id: nextBlockId('sc'), type: 'move', steps: 50 }],
        };
    }
  };

  const updateScratchBlockById = (
    list: ScratchLabBlock[],
    id: string,
    patch: Partial<ScratchLabBlock>
  ): ScratchLabBlock[] =>
    list.map((b) =>
      b.id === id
        ? { ...b, ...patch }
        : b.children
        ? { ...b, children: updateScratchBlockById(b.children, id, patch) }
        : b
    );

  const removeScratchBlockById = (
    list: ScratchLabBlock[],
    id: string
  ): ScratchLabBlock[] =>
    list
      .filter((b) => b.id !== id)
      .map((b) =>
        b.children ? { ...b, children: removeScratchBlockById(b.children, id) } : b
      );

  const moveScratchBlock = (idx: number, delta: -1 | 1) => {
    setScratchBlocks((prev) => {
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  /* ---------------- Blockly Block Mutators ---------------- */
  const createDefaultBlocklyBlock = (type: BlocklyBlockType): BlocklyLabBlock => {
    switch (type) {
      case 'set_var':
        return { id: nextBlockId('blk'), type, varName: 'tong', expr: '0' };
      case 'change_var':
        return { id: nextBlockId('blk'), type, varName: 'tong', expr: '1' };
      case 'count_loop':
        return {
          id: nextBlockId('blk'),
          type,
          loopVar: 'i',
          from: 1,
          to: 5,
          by: 1,
          children: [{ id: nextBlockId('blk'), type: 'change_var', varName: 'tong', expr: 'i' }],
        };
      case 'repeat':
        return {
          id: nextBlockId('blk'),
          type,
          times: 3,
          children: [{ id: nextBlockId('blk'), type: 'change_var', varName: 'tong', expr: '2' }],
        };
      case 'if_compare':
        return {
          id: nextBlockId('blk'),
          type,
          varName: 'diem',
          op: '>=',
          compareValue: 80,
          children: [{ id: nextBlockId('blk'), type: 'change_var', varName: 'thuong', expr: '10' }],
        };
      case 'print':
        return { id: nextBlockId('blk'), type, expr: 'tong' };
    }
  };

  const updateBlocklyBlockById = (
    list: BlocklyLabBlock[],
    id: string,
    patch: Partial<BlocklyLabBlock>
  ): BlocklyLabBlock[] =>
    list.map((b) =>
      b.id === id
        ? { ...b, ...patch }
        : b.children
        ? { ...b, children: updateBlocklyBlockById(b.children, id, patch) }
        : b
    );

  const removeBlocklyBlockById = (
    list: BlocklyLabBlock[],
    id: string
  ): BlocklyLabBlock[] =>
    list
      .filter((b) => b.id !== id)
      .map((b) =>
        b.children ? { ...b, children: removeBlocklyBlockById(b.children, id) } : b
      );

  const moveBlocklyBlock = (idx: number, delta: -1 | 1) => {
    setBlocklyBlocks((prev) => {
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const liveBlocklyJs = useMemo(
    () => (subject === 'blockly' ? generateBlocklyJsCode(blocklyBlocks) : ''),
    [subject, blocklyBlocks]
  );

  const completedCountInSubject = useMemo(
    () => exercises.filter((e) => completedIds.includes(e.id)).length,
    [exercises, completedIds]
  );

  const allChecksPassed =
    checkResults.length > 0 && checkResults.every((c) => c.passed);

  const activeIdx = exercises.findIndex((e) => e.id === activeEx?.id);
  const nextEx = activeIdx >= 0 ? exercises[activeIdx + 1] : undefined;

  if (!activeEx) return null;

  const renderScratchRow = (
    blk: ScratchLabBlock,
    idx: number,
    isChild = false,
    parentTotal = scratchBlocks.length
  ) => {
    const colorClass = SCRATCH_COLORS[blk.type];
    return (
      <div key={blk.id} className="space-y-1.5">
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold shadow-2xs ${colorClass}`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {blk.type === 'go_to' && (
              <>
                <span>go to x:</span>
                <input
                  type="number"
                  value={blk.x ?? 0}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { x: Number(e.target.value) })
                    )
                  }
                  className="w-14 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>y:</span>
                <input
                  type="number"
                  value={blk.y ?? 0}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { y: Number(e.target.value) })
                    )
                  }
                  className="w-14 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}
            {blk.type === 'move' && (
              <>
                <span>move</span>
                <input
                  type="number"
                  value={blk.steps ?? 0}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { steps: Number(e.target.value) })
                    )
                  }
                  className="w-16 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>steps</span>
              </>
            )}
            {(blk.type === 'turn_right' || blk.type === 'turn_left') && (
              <>
                <span>{blk.type === 'turn_right' ? 'turn ↻' : 'turn ↺'}</span>
                <input
                  type="number"
                  value={blk.degrees ?? 90}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { degrees: Number(e.target.value) })
                    )
                  }
                  className="w-16 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>degrees</span>
              </>
            )}
            {blk.type === 'pen_down' && <span>pen down (hạ bút vẽ)</span>}
            {blk.type === 'pen_up' && <span>pen up (nhấc bút)</span>}
            {(blk.type === 'set_var' || blk.type === 'change_var') && (
              <>
                <span>{blk.type === 'set_var' ? 'set' : 'change'}</span>
                <input
                  type="text"
                  value={blk.varName ?? 'score'}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { varName: e.target.value })
                    )
                  }
                  className="w-20 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>{blk.type === 'set_var' ? 'to' : 'by'}</span>
                <input
                  type="number"
                  value={blk.value ?? 0}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { value: Number(e.target.value) })
                    )
                  }
                  className="w-16 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}
            {blk.type === 'say' && (
              <>
                <span>say</span>
                <input
                  type="text"
                  value={blk.text ?? ''}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { text: e.target.value })
                    )
                  }
                  className="w-28 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}
            {blk.type === 'repeat' && (
              <>
                <span>repeat</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={blk.times ?? 4}
                  onChange={(e) =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, { times: Number(e.target.value) })
                    )
                  }
                  className="w-14 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>lần</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!isChild && (
              <>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveScratchBlock(idx, -1)}
                  aria-label="Di chuyển lên"
                  className="rounded p-1 bg-black/15 hover:bg-black/25 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={idx >= parentTotal - 1}
                  onClick={() => moveScratchBlock(idx, 1)}
                  aria-label="Di chuyển xuống"
                  className="rounded p-1 bg-black/15 hover:bg-black/25 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                setScratchBlocks((prev) => removeScratchBlockById(prev, blk.id))
              }
              aria-label="Xóa khối"
              className="rounded p-1 bg-black/15 hover:bg-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {blk.type === 'repeat' && (
          <div className="ml-4 border-l-4 border-[#FFAB19] pl-3 space-y-1.5">
            {(blk.children ?? []).map((child, cIdx) =>
              renderScratchRow(child, cIdx, true, (blk.children ?? []).length)
            )}
            <div className="flex flex-wrap gap-1 pt-0.5">
              {(['move', 'turn_right', 'change_var'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setScratchBlocks((prev) =>
                      updateScratchBlockById(prev, blk.id, {
                        children: [...(blk.children ?? []), createDefaultScratchBlock(t)],
                      })
                    )
                  }
                  className="inline-flex items-center gap-0.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {t === 'move' ? 'move' : t === 'turn_right' ? 'turn ↻' : 'change var'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderBlocklyRow = (
    blk: BlocklyLabBlock,
    idx: number,
    isChild = false,
    parentTotal = blocklyBlocks.length
  ) => {
    const colorClass = BLOCKLY_COLORS[blk.type];
    const hasChildren =
      blk.type === 'count_loop' || blk.type === 'repeat' || blk.type === 'if_compare';

    return (
      <div key={blk.id} className="space-y-1.5">
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold shadow-2xs ${colorClass}`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {(blk.type === 'set_var' || blk.type === 'change_var') && (
              <>
                <span>{blk.type === 'set_var' ? 'set' : 'change'}</span>
                <input
                  type="text"
                  value={blk.varName ?? 'tong'}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { varName: e.target.value })
                    )
                  }
                  className="w-18 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>{blk.type === 'set_var' ? 'to' : 'by'}</span>
                <input
                  type="text"
                  value={blk.expr ?? '0'}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { expr: e.target.value })
                    )
                  }
                  className="w-24 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}

            {blk.type === 'count_loop' && (
              <>
                <span>count</span>
                <input
                  type="text"
                  value={blk.loopVar ?? 'i'}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { loopVar: e.target.value })
                    )
                  }
                  className="w-10 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>from</span>
                <input
                  type="number"
                  value={blk.from ?? 1}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { from: Number(e.target.value) })
                    )
                  }
                  className="w-12 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>to</span>
                <input
                  type="number"
                  value={blk.to ?? 5}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { to: Number(e.target.value) })
                    )
                  }
                  className="w-12 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>by</span>
                <input
                  type="number"
                  value={blk.by ?? 1}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { by: Number(e.target.value) })
                    )
                  }
                  className="w-12 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}

            {blk.type === 'repeat' && (
              <>
                <span>repeat</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={blk.times ?? 3}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { times: Number(e.target.value) })
                    )
                  }
                  className="w-14 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <span>times</span>
              </>
            )}

            {blk.type === 'if_compare' && (
              <>
                <span>if</span>
                <input
                  type="text"
                  value={blk.varName ?? 'diem'}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { varName: e.target.value })
                    )
                  }
                  className="w-16 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
                <select
                  value={blk.op ?? '>='}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, {
                        op: e.target.value as CompareOp,
                      })
                    )
                  }
                  className="rounded-md bg-white px-1 py-0.5 font-mono text-xs text-slate-900"
                >
                  {(['==', '!=', '>', '>=', '<', '<='] as const).map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={blk.compareValue ?? 80}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, {
                        compareValue: Number(e.target.value),
                      })
                    )
                  }
                  className="w-16 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}

            {blk.type === 'print' && (
              <>
                <span>print</span>
                <input
                  type="text"
                  value={blk.expr ?? 'tong'}
                  onChange={(e) =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, { expr: e.target.value })
                    )
                  }
                  className="w-24 rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900"
                />
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!isChild && (
              <>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveBlocklyBlock(idx, -1)}
                  aria-label="Di chuyển lên"
                  className="rounded p-1 bg-black/15 hover:bg-black/25 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={idx >= parentTotal - 1}
                  onClick={() => moveBlocklyBlock(idx, 1)}
                  aria-label="Di chuyển xuống"
                  className="rounded p-1 bg-black/15 hover:bg-black/25 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                setBlocklyBlocks((prev) => removeBlocklyBlockById(prev, blk.id))
              }
              aria-label="Xóa khối"
              className="rounded p-1 bg-black/15 hover:bg-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {hasChildren && (
          <div className="ml-4 border-l-4 border-slate-300 pl-3 space-y-1.5">
            {(blk.children ?? []).map((child, cIdx) =>
              renderBlocklyRow(child, cIdx, true, (blk.children ?? []).length)
            )}
            <div className="flex flex-wrap gap-1 pt-0.5">
              {(['set_var', 'change_var', 'print'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setBlocklyBlocks((prev) =>
                      updateBlocklyBlockById(prev, blk.id, {
                        children: [...(blk.children ?? []), createDefaultBlocklyBlock(t)],
                      })
                    )
                  }
                  className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {t === 'set_var' ? 'set' : t === 'change_var' ? 'change' : 'print'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Scratch stage coordinate mapper: Scratch (-160..160, -120..120) -> SVG (0..320, 0..240)
  const toSvgX = (sx: number) => 160 + sx;
  const toSvgY = (sy: number) => 120 - sy;

  return (
    <div className="grid gap-5 lg:grid-cols-12 items-start">
      {/* ================= LEFT COLUMN: STEP-BY-STEP EXERCISES ================= */}
      <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
        {/* Exercise Switcher Strip */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#0B2242]">
                Bài thực hành {theme.languageLabel}
              </h2>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Hoàn thành {completedCountInSubject}/{exercises.length} bài
              </p>
            </div>
            <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${theme.badgeClass}`}>
              {theme.groupLabel}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {exercises.map((ex) => {
              const active = ex.id === activeEx.id;
              const done = completedIds.includes(ex.id);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedId(ex.id)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0B2242] bg-[#0B2242] text-white'
                      : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>Bài {ex.number}</span>
                  {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Exercise Step-by-Step Guide */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                {activeEx.difficulty}
              </span>
              {completedIds.includes(activeEx.id) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã vượt qua
                </span>
              )}
            </div>
            <h3 className="text-base font-extrabold text-[#0B2242] leading-snug">
              Bài {activeEx.number}: {activeEx.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {activeEx.goal}
            </p>
          </div>

          {/* Step-by-step interactive checklist */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-[#0B2242]">
              Làm theo từng bước (Step-by-step):
            </p>
            <div className="space-y-1.5">
              {activeEx.steps.map((stepText, idx) => {
                const key = `${activeEx.id}-st-${idx}`;
                const checked = Boolean(checkedSteps[key]);
                return (
                  <label
                    key={key}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                        : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setCheckedSteps((prev) => ({
                          ...prev,
                          [key]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    <span className="leading-snug">
                      <strong>Bước {idx + 1}:</strong> {stepText}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Automated Test Case Checks */}
          {checkResults.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <p className="text-xs font-extrabold text-[#0B2242]">
                Kết quả kiểm tra tự động:
              </p>
              <div className="space-y-1.5">
                {checkResults.map((c, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                      c.passed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border-rose-200 bg-rose-50 text-rose-950'
                    }`}
                  >
                    {c.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold leading-snug">{c.label}</p>
                      <p className="text-[11px] opacity-85">{c.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              {allChecksPassed && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    Xuất sắc! Bạn đã hoàn thành bài này!
                  </span>
                  {nextEx && (
                    <button
                      type="button"
                      onClick={() => setSelectedId(nextEx.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      Bài tiếp
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Hints & Helper Actions */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            {hintIndex > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950 space-y-1">
                {activeEx.hints.slice(0, hintIndex).map((h, i) => (
                  <p key={i} className="leading-snug">
                    <strong>Gợi ý {i + 1}:</strong> {h}
                  </p>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {hintIndex < activeEx.hints.length && (
                <button
                  type="button"
                  onClick={() => setHintIndex((i) => i + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Xem gợi ý
                </button>
              )}
              <button
                type="button"
                onClick={handleApplySolution}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Nạp mẫu chuẩn
              </button>
              <button
                type="button"
                onClick={handleResetStarter}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Đặt lại
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ================= RIGHT COLUMN: INTERACTIVE CODE / BLOCK WORKSPACE ================= */}
      <div className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Workspace Header & Run CTA */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-sky-700" aria-hidden="true" />
            <span className="text-sm font-extrabold text-[#0B2242]">
              Môi trường lập trình {theme.languageLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRunAndCheck}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 active:scale-[0.98] transition-colors cursor-pointer"
          >
            {subject === 'scratch' ? (
              <Flag className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            {subject === 'scratch' ? 'Chạy Cờ Xanh & Kiểm tra' : 'Chạy & Kiểm tra'}
          </button>
        </div>

        {/* ---------- SCRATCH 3.0 INTERACTIVE WORKSPACE ---------- */}
        {subject === 'scratch' && (
          <div className="p-4 space-y-4">
            {/* Block Palette */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['go_to', '+ go to (x,y)'],
                  ['move', '+ move'],
                  ['turn_right', '+ turn ↻'],
                  ['pen_down', '+ pen down'],
                  ['set_var', '+ set var'],
                  ['change_var', '+ change var'],
                  ['say', '+ say'],
                  ['repeat', '+ repeat'],
                ] as const
              ).map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setScratchBlocks((prev) => [...prev, createDefaultScratchBlock(type)])
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-opacity hover:opacity-90 cursor-pointer ${SCRATCH_COLORS[type]}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 xl:grid-cols-12 items-start">
              {/* Block Stack Editor */}
              <div className="xl:col-span-6 space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 min-h-[280px]">
                <div className="inline-flex items-center gap-1.5 rounded-t-2xl rounded-b-lg bg-[#FFBF00] border border-[#CC9900] px-3 py-1.5 text-xs font-extrabold text-slate-950">
                  <Flag className="h-3.5 w-3.5 text-emerald-700 fill-emerald-600" />
                  when green flag clicked
                </div>
                {scratchBlocks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Bấm các khối màu ở trên để lắp chương trình Scratch.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {scratchBlocks.map((b, idx) => renderScratchRow(b, idx))}
                  </div>
                )}
              </div>

              {/* Live 2D Scratch Stage Canvas */}
              <div className="xl:col-span-6 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-2 overflow-hidden">
                  <svg
                    viewBox="0 0 320 240"
                    className="w-full h-auto rounded-lg bg-[#F8FAFC] border border-slate-100"
                    role="img"
                    aria-label="Sân khấu Scratch 2D"
                  >
                    {/* Coordinate Grid */}
                    <line x1="0" y1="120" x2="320" y2="120" stroke="#CBD5E1" strokeDasharray="3 3" />
                    <line x1="160" y1="0" x2="160" y2="240" stroke="#CBD5E1" strokeDasharray="3 3" />
                    <text x="304" y="114" fontSize="9" fill="#64748B" fontFamily="monospace">
                      x
                    </text>
                    <text x="165" y="12" fontSize="9" fill="#64748B" fontFamily="monospace">
                      y
                    </text>

                    {/* Drawn Pen Segments */}
                    {(scratchResult?.penSegments ?? []).map((seg, i) => (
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

                    {/* Cat Sprite Marker */}
                    {scratchResult && (
                      <g
                        transform={`translate(${toSvgX(scratchResult.x)}, ${toSvgY(
                          scratchResult.y
                        )})`}
                      >
                        <circle
                          r="11"
                          fill="#F59E0B"
                          stroke="#B45309"
                          strokeWidth="2"
                        />
                        <polygon
                          points="0,-14 5,-6 -5,-6"
                          fill="#0B2242"
                          transform={`rotate(${scratchResult.direction})`}
                        />
                        {scratchResult.sayHistory.length > 0 && (
                          <g transform="translate(14, -26)">
                            <rect
                              x="0"
                              y="0"
                              width={Math.max(
                                36,
                                scratchResult.sayHistory[scratchResult.sayHistory.length - 1]
                                  .length *
                                  8 +
                                  16
                              )}
                              height="22"
                              rx="8"
                              fill="#FFFFFF"
                              stroke="#0284C7"
                              strokeWidth="1.5"
                            />
                            <text
                              x="8"
                              y="14"
                              fontSize="11"
                              fontWeight="700"
                              fill="#0B2242"
                              fontFamily="monospace"
                            >
                              {scratchResult.sayHistory[scratchResult.sayHistory.length - 1]}
                            </text>
                          </g>
                        )}
                      </g>
                    )}
                  </svg>
                </div>

                {/* Live Stage Telemetry */}
                {scratchResult && (
                  <div className="flex flex-wrap gap-2 text-xs font-mono tabular-nums">
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-800">
                      x: <strong>{scratchResult.x}</strong>
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-800">
                      y: <strong>{scratchResult.y}</strong>
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-800">
                      hướng: <strong>{scratchResult.direction}°</strong>
                    </span>
                    {Object.entries(scratchResult.variables).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900"
                      >
                        {k} = <strong>{v}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---------- BLOCKLY INTERACTIVE WORKSPACE ---------- */}
        {subject === 'blockly' && (
          <div className="p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['set_var', '+ set biến'],
                  ['change_var', '+ change biến'],
                  ['count_loop', '+ count with'],
                  ['repeat', '+ repeat'],
                  ['if_compare', '+ if ...'],
                  ['print', '+ print'],
                ] as const
              ).map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setBlocklyBlocks((prev) => [...prev, createDefaultBlocklyBlock(type)])
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-opacity hover:opacity-90 cursor-pointer ${BLOCKLY_COLORS[type]}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 xl:grid-cols-12 items-start">
              {/* Blockly Blocks Area */}
              <div className="xl:col-span-7 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 min-h-[280px]">
                {blocklyBlocks.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    Bấm các khối Blockly ở trên để lắp thuật toán.
                  </p>
                ) : (
                  blocklyBlocks.map((b, idx) => renderBlocklyRow(b, idx))
                )}
              </div>

              {/* Live JavaScript + Output Console */}
              <div className="xl:col-span-5 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-[#0F172A] text-slate-100 overflow-hidden">
                  <div className="border-b border-slate-800 px-3 py-1.5 text-[11px] font-mono text-sky-300">
                    JavaScript tương đương (tự sinh)
                  </div>
                  <pre className="p-3 font-mono text-xs leading-relaxed overflow-x-auto text-slate-200">
                    {liveBlocklyJs || '// Chưa có khối lệnh'}
                  </pre>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B2242]">
                    <Terminal className="h-3.5 w-3.5 text-sky-700" />
                    Kết quả chạy (Output)
                  </div>
                  {blocklyResult?.errorVi ? (
                    <p className="text-xs font-semibold text-rose-700">
                      {blocklyResult.errorVi}
                    </p>
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0B2242] min-h-[40px]">
                      {blocklyResult && blocklyResult.outputs.length > 0
                        ? blocklyResult.outputs.map((line, i) => <div key={i}>{line}</div>)
                        : <span className="text-slate-400">(Chưa có lệnh print)</span>}
                    </div>
                  )}

                  {blocklyResult && Object.keys(blocklyResult.variables).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[11px]">
                      {Object.entries(blocklyResult.variables).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-purple-900"
                        >
                          {k} = <strong>{v}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------- PYTHON 3 CODE WORKSPACE ---------- */}
        {subject === 'python' && (
          <div className="p-4 space-y-3">
            {/* Quick Insert Snippets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500">Chèn nhanh:</span>
                {(
                  [
                    ['for i in range(1, 11):\n    ', '+ for range'],
                    ['if x % 2 == 0:\n    ', '+ if'],
                    ['def ham(n):\n    return n\n', '+ def'],
                  ] as const
                ).map(([snippet, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPythonCode((prev) => `${prev}${prev.endsWith('\n') || !prev ? '' : '\n'}${snippet}`)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Mẹo: Tab thụt lề · Ctrl/Cmd + Enter để chạy
              </span>
            </div>

            {/* Code Editor with Line Numbers */}
            <div className="rounded-xl border border-slate-300 bg-[#0F172A] overflow-hidden flex font-mono text-xs sm:text-[13px]">
              <div
                aria-hidden="true"
                className="select-none border-r border-slate-800 bg-slate-950/60 px-3 py-3 text-right text-slate-500 leading-6 tabular-nums"
              >
                {pythonCode.split('\n').map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                aria-label="Trình soạn thảo mã Python 3"
                value={pythonCode}
                onChange={(e) => setPythonCode(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunAndCheck();
                    return;
                  }
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const next =
                      pythonCode.slice(0, start) + '    ' + pythonCode.slice(end);
                    setPythonCode(next);
                    window.requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 4;
                    });
                  }
                }}
                rows={10}
                spellCheck={false}
                className="flex-1 bg-transparent p-3 text-slate-100 leading-6 focus:outline-none resize-y"
              />
            </div>

            {/* Python Output Terminal */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#0B2242]">
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-emerald-700" />
                  Terminal Python 3
                </span>
                {pythonResult && (
                  <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                    {pythonResult.executedSteps} bước chạy
                  </span>
                )}
              </div>

              {pythonResult?.errorVi ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-800">
                  {pythonResult.errorVi}
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0B2242] min-h-[48px] whitespace-pre-wrap">
                  {pythonResult
                    ? pythonResult.outputs.length > 0
                      ? pythonResult.outputs.join('\n')
                      : '(Chương trình chạy xong, không có lệnh print)'
                    : 'Bấm "Chạy & Kiểm tra" để thực thi mã Python của bạn.'}
                </div>
              )}

              {pythonResult && Object.keys(pythonResult.variables).length > 0 && (
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {Object.entries(pythonResult.variables).map(([k, v]) => (
                    <span
                      key={k}
                      className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-900"
                    >
                      {k} = <strong>{v}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
