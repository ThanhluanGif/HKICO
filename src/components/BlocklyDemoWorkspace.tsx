import React, { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly';
import { javascriptGenerator, Order as JsOrder } from 'blockly/javascript';
import { pythonGenerator, Order as PyOrder } from 'blockly/python';
import {
  Blocks,
  Check,
  Code2,
  Copy,
  Flag,
  Play,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  ArrowUpRight,
} from 'lucide-react';
import {
  BLOCKLY_DEMO_TOOLBOX,
  SCRATCH_3_TOOLBOX,
  type BlocklyWorkspaceState,
} from '../utils/blocklyLabAdapter';

export type BlocklyWorkspaceMode = 'blockly' | 'scratch';
type CodeViewTab = 'blocks' | 'javascript' | 'python';

interface BlocklyDemoWorkspaceProps {
  mode: BlocklyWorkspaceMode;
  initialState: BlocklyWorkspaceState;
  stateVersion: number;
  heightClass?: string;
  onStateChange: (state: BlocklyWorkspaceState) => void;
  onRun?: (state: BlocklyWorkspaceState) => void;
  onResetStarter?: () => void;
  onLoadSolution?: () => void;
  onSendPythonToEditor?: (pythonCode: string) => void;
  runLabel?: string;
}

let customBlocksRegistered = false;

function registerScratchBlocksAndGenerators(): void {
  if (customBlocksRegistered) return;
  customBlocksRegistered = true;

  Blockly.defineBlocksWithJsonArray([
    {
      type: 'scratch_when_flag',
      message0: 'when ⚑ clicked',
      nextStatement: null,
      colour: '#FFBF00',
      tooltip: 'Bắt đầu chạy chương trình khi bấm Cờ Xanh',
      hat: 'cap',
    },
    {
      type: 'scratch_go_to',
      message0: 'go to x: %1 y: %2',
      args0: [
        { type: 'input_value', name: 'X', check: 'Number' },
        { type: 'input_value', name: 'Y', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Đưa nhân vật tới tọa độ (x, y)',
    },
    {
      type: 'scratch_move',
      message0: 'move %1 steps',
      args0: [{ type: 'input_value', name: 'STEPS', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Di chuyển nhân vật theo hướng hiện tại',
    },
    {
      type: 'scratch_turn_right',
      message0: 'turn ↻ %1 degrees',
      args0: [{ type: 'input_value', name: 'DEGREES', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Xoay nhân vật sang phải theo chiều kim đồng hồ',
    },
    {
      type: 'scratch_turn_left',
      message0: 'turn ↺ %1 degrees',
      args0: [{ type: 'input_value', name: 'DEGREES', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Xoay nhân vật sang trái ngược chiều kim đồng hồ',
    },
    {
      type: 'scratch_point_in_direction',
      message0: 'point in direction %1',
      args0: [{ type: 'input_value', name: 'DIR', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4C97FF',
      tooltip: 'Đặt hướng nhân vật (90 = phải, 0 = lên, -90 = trái, 180 = xuống)',
    },
    {
      type: 'scratch_pen_down',
      message0: 'pen down',
      previousStatement: null,
      nextStatement: null,
      colour: '#0FBD8C',
      tooltip: 'Hạ bút vẽ để vẽ nét khi nhân vật di chuyển',
    },
    {
      type: 'scratch_pen_up',
      message0: 'pen up',
      previousStatement: null,
      nextStatement: null,
      colour: '#0FBD8C',
      tooltip: 'Nhấc bút lên để dừng vẽ nét',
    },
    {
      type: 'scratch_pen_clear',
      message0: 'erase all',
      previousStatement: null,
      nextStatement: null,
      colour: '#0FBD8C',
      tooltip: 'Xóa toàn bộ nét vẽ trên sân khấu',
    },
    {
      type: 'scratch_set_var',
      message0: 'set %1 to %2',
      args0: [
        { type: 'field_input', name: 'VAR', text: 'score' },
        { type: 'input_value', name: 'VALUE', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#FF8C1A',
      tooltip: 'Đặt giá trị cho biến',
    },
    {
      type: 'scratch_change_var',
      message0: 'change %1 by %2',
      args0: [
        { type: 'field_input', name: 'VAR', text: 'score' },
        { type: 'input_value', name: 'DELTA', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#FF8C1A',
      tooltip: 'Cộng thêm một lượng vào biến',
    },
    {
      type: 'scratch_var_reporter',
      message0: '%1',
      args0: [{ type: 'field_input', name: 'VAR', text: 'score' }],
      output: null,
      colour: '#FF8C1A',
      tooltip: 'Đọc giá trị hiện tại của biến',
    },
    {
      type: 'scratch_say',
      message0: 'say %1',
      args0: [{ type: 'input_value', name: 'MSG' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#9966FF',
      tooltip: 'Nhân vật nói ra chữ hoặc giá trị biến',
    },
    {
      type: 'scratch_repeat',
      message0: 'repeat %1',
      args0: [{ type: 'input_value', name: 'TIMES', check: 'Number' }],
      message1: '%1',
      args1: [{ type: 'input_statement', name: 'DO' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#FFAB19',
      tooltip: 'Lặp lại các khối bên trong đúng N lần',
    },
    {
      type: 'scratch_if',
      message0: 'if %1 then',
      args0: [{ type: 'input_value', name: 'COND', check: 'Boolean' }],
      message1: '%1',
      args1: [{ type: 'input_statement', name: 'DO' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#FFAB19',
      tooltip: 'Nếu điều kiện đúng thì thực hiện các khối bên trong',
    },
  ]);

  // JavaScript generators for Scratch blocks
  javascriptGenerator.forBlock.scratch_when_flag = () => '// when ⚑ clicked\n';
  javascriptGenerator.forBlock.scratch_go_to = (block, gen) => {
    const x = gen.valueToCode(block, 'X', JsOrder.NONE) || '0';
    const y = gen.valueToCode(block, 'Y', JsOrder.NONE) || '0';
    return `goTo(${x}, ${y});\n`;
  };
  javascriptGenerator.forBlock.scratch_move = (block, gen) => {
    const steps = gen.valueToCode(block, 'STEPS', JsOrder.NONE) || '0';
    return `move(${steps});\n`;
  };
  javascriptGenerator.forBlock.scratch_turn_right = (block, gen) => {
    const deg = gen.valueToCode(block, 'DEGREES', JsOrder.NONE) || '0';
    return `turnRight(${deg});\n`;
  };
  javascriptGenerator.forBlock.scratch_turn_left = (block, gen) => {
    const deg = gen.valueToCode(block, 'DEGREES', JsOrder.NONE) || '0';
    return `turnLeft(${deg});\n`;
  };
  javascriptGenerator.forBlock.scratch_point_in_direction = (block, gen) => {
    const dir = gen.valueToCode(block, 'DIR', JsOrder.NONE) || '90';
    return `pointInDirection(${dir});\n`;
  };
  javascriptGenerator.forBlock.scratch_pen_down = () => 'penDown();\n';
  javascriptGenerator.forBlock.scratch_pen_up = () => 'penUp();\n';
  javascriptGenerator.forBlock.scratch_pen_clear = () => 'eraseAll();\n';
  javascriptGenerator.forBlock.scratch_set_var = (block, gen) => {
    const name = block.getFieldValue('VAR') || 'score';
    const val = gen.valueToCode(block, 'VALUE', JsOrder.ASSIGNMENT) || '0';
    return `let ${name} = ${val};\n`;
  };
  javascriptGenerator.forBlock.scratch_change_var = (block, gen) => {
    const name = block.getFieldValue('VAR') || 'score';
    const delta = gen.valueToCode(block, 'DELTA', JsOrder.ASSIGNMENT) || '1';
    return `${name} += ${delta};\n`;
  };
  javascriptGenerator.forBlock.scratch_var_reporter = (block) => {
    const name = block.getFieldValue('VAR') || 'score';
    return [name, JsOrder.ATOMIC];
  };
  javascriptGenerator.forBlock.scratch_say = (block, gen) => {
    const msg = gen.valueToCode(block, 'MSG', JsOrder.NONE) || "''";
    return `say(${msg});\n`;
  };
  javascriptGenerator.forBlock.scratch_repeat = (block, gen) => {
    const times = gen.valueToCode(block, 'TIMES', JsOrder.NONE) || '0';
    const branch = gen.statementToCode(block, 'DO');
    return `for (let _i = 0; _i < ${times}; _i++) {\n${branch}}\n`;
  };
  javascriptGenerator.forBlock.scratch_if = (block, gen) => {
    const cond = gen.valueToCode(block, 'COND', JsOrder.NONE) || 'false';
    const branch = gen.statementToCode(block, 'DO');
    return `if (${cond}) {\n${branch}}\n`;
  };

  // Python generators for Scratch blocks
  pythonGenerator.forBlock.scratch_when_flag = () => '# when flag clicked\n';
  pythonGenerator.forBlock.scratch_go_to = (block, gen) => {
    const x = gen.valueToCode(block, 'X', PyOrder.NONE) || '0';
    const y = gen.valueToCode(block, 'Y', PyOrder.NONE) || '0';
    return `go_to(${x}, ${y})\n`;
  };
  pythonGenerator.forBlock.scratch_move = (block, gen) => {
    const steps = gen.valueToCode(block, 'STEPS', PyOrder.NONE) || '0';
    return `move(${steps})\n`;
  };
  pythonGenerator.forBlock.scratch_turn_right = (block, gen) => {
    const deg = gen.valueToCode(block, 'DEGREES', PyOrder.NONE) || '0';
    return `turn_right(${deg})\n`;
  };
  pythonGenerator.forBlock.scratch_turn_left = (block, gen) => {
    const deg = gen.valueToCode(block, 'DEGREES', PyOrder.NONE) || '0';
    return `turn_left(${deg})\n`;
  };
  pythonGenerator.forBlock.scratch_point_in_direction = (block, gen) => {
    const dir = gen.valueToCode(block, 'DIR', PyOrder.NONE) || '90';
    return `point_in_direction(${dir})\n`;
  };
  pythonGenerator.forBlock.scratch_pen_down = () => 'pen_down()\n';
  pythonGenerator.forBlock.scratch_pen_up = () => 'pen_up()\n';
  pythonGenerator.forBlock.scratch_pen_clear = () => 'erase_all()\n';
  pythonGenerator.forBlock.scratch_set_var = (block, gen) => {
    const name = block.getFieldValue('VAR') || 'score';
    const val = gen.valueToCode(block, 'VALUE', PyOrder.NONE) || '0';
    return `${name} = ${val}\n`;
  };
  pythonGenerator.forBlock.scratch_change_var = (block, gen) => {
    const name = block.getFieldValue('VAR') || 'score';
    const delta = gen.valueToCode(block, 'DELTA', PyOrder.NONE) || '1';
    return `${name} += ${delta}\n`;
  };
  pythonGenerator.forBlock.scratch_var_reporter = (block) => {
    const name = block.getFieldValue('VAR') || 'score';
    return [name, PyOrder.ATOMIC];
  };
  pythonGenerator.forBlock.scratch_say = (block, gen) => {
    const msg = gen.valueToCode(block, 'MSG', PyOrder.NONE) || "''";
    return `print(${msg})\n`;
  };
  pythonGenerator.forBlock.scratch_repeat = (block, gen) => {
    const times = gen.valueToCode(block, 'TIMES', PyOrder.NONE) || '0';
    const branch = gen.statementToCode(block, 'DO') || gen.PASS;
    return `for _ in range(${times}):\n${branch}`;
  };
  pythonGenerator.forBlock.scratch_if = (block, gen) => {
    const cond = gen.valueToCode(block, 'COND', PyOrder.NONE) || 'False';
    const branch = gen.statementToCode(block, 'DO') || gen.PASS;
    return `if ${cond}:\n${branch}`;
  };
}

const DEMO_LIGHT_THEME = Blockly.Theme.defineTheme('hkicoDemoLight', {
  name: 'hkicoDemoLight',
  base: Blockly.Themes.Classic,
  fontStyle: {
    family: '"Be Vietnam Pro", "Plus Jakarta Sans", system-ui, sans-serif',
    weight: '600',
    size: 12,
  },
  componentStyles: {
    workspaceBackgroundColour: '#FFFFFF',
    toolboxBackgroundColour: '#F8FAFC',
    toolboxForegroundColour: '#1E293B',
    flyoutBackgroundColour: '#F1F5F9',
    flyoutForegroundColour: '#0F172A',
    flyoutOpacity: 0.96,
    scrollbarColour: '#CBD5E1',
    scrollbarOpacity: 0.7,
    insertionMarkerColour: '#0284C7',
    insertionMarkerOpacity: 0.35,
  },
});

export const BlocklyDemoWorkspace: React.FC<BlocklyDemoWorkspaceProps> = ({
  mode,
  initialState,
  stateVersion,
  heightClass = 'h-[500px]',
  onStateChange,
  onRun,
  onResetStarter,
  onLoadSolution,
  onSendPythonToEditor,
  runLabel,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const suppressChangeRef = useRef(false);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const [activeTab, setActiveTab] = useState<CodeViewTab>('blocks');
  const [generatedJs, setGeneratedJs] = useState<string>('');
  const [generatedPy, setGeneratedPy] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  const syncFromWorkspace = (ws: Blockly.WorkspaceSvg) => {
    const saved = Blockly.serialization.workspaces.save(ws) as BlocklyWorkspaceState;
    let js = '';
    let py = '';
    try {
      js = javascriptGenerator.workspaceToCode(ws).trim();
    } catch {
      js = '// Không thể sinh mã JavaScript cho khối hiện tại';
    }
    try {
      py = pythonGenerator.workspaceToCode(ws).trim();
    } catch {
      py = '# Không thể sinh mã Python cho khối hiện tại';
    }
    setGeneratedJs(js);
    setGeneratedPy(py);
    onStateChangeRef.current(saved);
    return saved;
  };

  // Mount & inject real Google Blockly workspace whenever mode changes
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    registerScratchBlocksAndGenerators();

    const ws = Blockly.inject(el, {
      toolbox: mode === 'scratch' ? SCRATCH_3_TOOLBOX : BLOCKLY_DEMO_TOOLBOX,
      renderer: mode === 'scratch' ? 'zelos' : 'geras',
      theme: DEMO_LIGHT_THEME,
      sounds: false,
      trashcan: true,
      move: {
        scrollbars: { horizontal: true, vertical: true },
        drag: true,
        wheel: false,
      },
      grid: {
        spacing: 20,
        length: 2.5,
        colour: '#CBD5E1',
        snap: true,
      },
      zoom: {
        controls: true,
        wheel: true,
        startScale: mode === 'scratch' ? 0.84 : 0.94,
        maxScale: 2.2,
        minScale: 0.45,
        scaleSpeed: 1.15,
      },
    });

    workspaceRef.current = ws;

    const changeListener = (ev: Blockly.Events.Abstract) => {
      if (suppressChangeRef.current || ws.isDragging()) return;
      if (
        ev.type === Blockly.Events.BLOCK_CHANGE ||
        ev.type === Blockly.Events.BLOCK_CREATE ||
        ev.type === Blockly.Events.BLOCK_DELETE ||
        ev.type === Blockly.Events.BLOCK_MOVE ||
        ev.type === Blockly.Events.VAR_CREATE ||
        ev.type === Blockly.Events.VAR_DELETE ||
        ev.type === Blockly.Events.VAR_RENAME
      ) {
        syncFromWorkspace(ws);
      }
    };
    ws.addChangeListener(changeListener);

    const resizeObserver = new ResizeObserver(() => {
      if (workspaceRef.current) {
        Blockly.svgResize(workspaceRef.current);
      }
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      ws.removeChangeListener(changeListener);
      ws.dispose();
      workspaceRef.current = null;
    };
  }, [mode]);

  // Load initialState whenever exercise / reset / loadSolution changes
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;

    suppressChangeRef.current = true;
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(initialState, ws);
      Blockly.svgResize(ws);
      ws.scroll(0, 0);
    } finally {
      suppressChangeRef.current = false;
    }
    syncFromWorkspace(ws);
    setActiveTab('blocks');
  }, [mode, stateVersion, initialState]);

  // Re-measure SVG when switching back to Blocks tab
  useEffect(() => {
    if (activeTab === 'blocks' && workspaceRef.current) {
      requestAnimationFrame(() => {
        if (workspaceRef.current) Blockly.svgResize(workspaceRef.current);
      });
    }
  }, [activeTab]);

  const handleRunClick = () => {
    const ws = workspaceRef.current;
    if (!ws || !onRun) return;
    const saved = syncFromWorkspace(ws);
    onRun(saved);
  };

  const handleClearCanvas = () => {
    const ws = workspaceRef.current;
    if (!ws) return;
    ws.clear();
    if (mode === 'scratch') {
      Blockly.serialization.workspaces.load(
        { blocks: { languageVersion: 0, blocks: [{ type: 'scratch_when_flag', x: 32, y: 26 }] } },
        ws
      );
    }
    syncFromWorkspace(ws);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeCodeText = activeTab === 'javascript' ? generatedJs : generatedPy;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] overflow-hidden flex flex-col">
      {/* Classic Blockly Demo Code Top Tab & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 bg-slate-100/90 border-b border-slate-200">
        {/* Left: Blockly Demo Tabs (Blocks | JavaScript | Python) */}
        <div role="tablist" aria-label="Chế độ xem Blockly Demo Code" className="flex items-end gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'blocks'}
            onClick={() => setActiveTab('blocks')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-t-xl border border-b-0 transition-colors cursor-pointer ${
              activeTab === 'blocks'
                ? 'bg-white text-[#0B2242] border-slate-200 shadow-[0_-1px_3px_rgba(15,23,42,0.04)] -mb-px'
                : 'bg-slate-200/60 text-slate-600 border-transparent hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Blocks className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
            {mode === 'scratch' ? 'Khối Scratch' : 'Khối Blockly'}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'javascript'}
            onClick={() => setActiveTab('javascript')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-t-xl border border-b-0 transition-colors cursor-pointer ${
              activeTab === 'javascript'
                ? 'bg-white text-[#0B2242] border-slate-200 shadow-[0_-1px_3px_rgba(15,23,42,0.04)] -mb-px'
                : 'bg-slate-200/60 text-slate-600 border-transparent hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            JavaScript
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'python'}
            onClick={() => setActiveTab('python')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-t-xl border border-b-0 transition-colors cursor-pointer ${
              activeTab === 'python'
                ? 'bg-white text-[#0B2242] border-slate-200 shadow-[0_-1px_3px_rgba(15,23,42,0.04)] -mb-px'
                : 'bg-slate-200/60 text-slate-600 border-transparent hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            Python
          </button>
        </div>

        {/* Right: Run / Undo / Redo / Reset / Solution / Trash Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 pb-2">
          {onRun && (
            <button
              type="button"
              onClick={handleRunClick}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-xs transition-colors active:scale-[0.98] cursor-pointer ${
                mode === 'scratch'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#0284C7] hover:bg-[#0369A1]'
              }`}
            >
              {mode === 'scratch' ? (
                <Flag className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              )}
              {runLabel ?? (mode === 'scratch' ? 'Chạy Cờ Xanh' : 'Chạy & Kiểm tra')}
            </button>
          )}

          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => workspaceRef.current?.undo(false)}
              title="Hoàn tác (Ctrl+Z)"
              aria-label="Hoàn tác"
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => workspaceRef.current?.undo(true)}
              title="Làm lại (Ctrl+Y)"
              aria-label="Làm lại"
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-l border-slate-200 transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {onResetStarter && (
            <button
              type="button"
              onClick={onResetStarter}
              title="Khôi phục khối ban đầu của bài tập"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Đặt lại</span>
            </button>
          )}

          {onLoadSolution && (
            <button
              type="button"
              onClick={onLoadSolution}
              title="Nạp bộ khối đáp án mẫu vào vùng làm việc"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-sky-200 bg-sky-50 text-[11px] font-bold text-sky-800 hover:bg-sky-100 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Nạp mẫu</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClearCanvas}
            title="Xóa hết khối trên bảng"
            aria-label="Xóa hết khối"
            className="p-1.5 rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Keep Blockly Canvas Mounted so Undo/Pan/Blocks Persist */}
      <div className={`relative w-full ${heightClass} bg-white`}>
        <div
          ref={containerRef}
          className={`hkico-blockly-host absolute inset-0 w-full h-full ${
            activeTab === 'blocks' ? 'visible opacity-100 z-10' : 'invisible opacity-0 pointer-events-none z-0'
          }`}
        />

        {activeTab !== 'blocks' && (
          <div className="absolute inset-0 z-20 flex flex-col bg-[#0F172A] text-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/90 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-sky-300 uppercase tracking-wider">
                  {activeTab === 'javascript' ? 'JavaScript sinh tự động' : 'Python 3 sinh tự động'}
                </span>
                <span className="text-[11px] text-slate-400">
                  (Cập nhật tức thì khi kéo khối)
                </span>
              </div>
              <div className="flex items-center gap-2">
                {activeTab === 'python' && onSendPythonToEditor && generatedPy && (
                  <button
                    type="button"
                    onClick={() => onSendPythonToEditor(generatedPy)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    Chuyển sang trình soạn Python
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeCodeText)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Chép mã
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-6">
              {activeCodeText ? (
                <pre className="whitespace-pre-wrap text-emerald-200">
                  {activeCodeText.split('\n').map((line, i) => (
                    <div key={i} className="flex gap-4">
                      <span className="select-none w-6 text-right text-slate-500 tabular-nums shrink-0">
                        {i + 1}
                      </span>
                      <span className="flex-1">{line || ' '}</span>
                    </div>
                  ))}
                </pre>
              ) : (
                <p className="text-slate-400 italic">
                  Kéo khối từ danh mục bên trái vào bảng để xem mã nguồn sinh tự động tại đây.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Subtle Bottom Helper Hint */}
      <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Kéo khối từ cột danh mục bên trái thả vào bảng · Nhấp trực tiếp vào ô số/chữ trên khối để sửa · Kéo thả vào thùng rác để xóa.
        </span>
        <span className="font-semibold text-slate-600 tabular-nums">
          Lăn chuột để phóng to / thu nhỏ vùng khối
        </span>
      </div>
    </div>
  );
};
