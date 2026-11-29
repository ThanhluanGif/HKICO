import React from 'react';
import {
  BlockColor,
  BlockInlinePart,
  BlockVisualNode,
  QuestionVisual,
} from '../types/exam';

const BLOCK_BG: Record<BlockColor, { bg: string; border: string; inner: string }> = {
  variables: { bg: '#A55B80', border: '#874465', inner: '#BA7899' },
  loops: { bg: '#5BA55B', border: '#468546', inner: '#72B872' },
  logic: { bg: '#5B80A5', border: '#466687', inner: '#7596B8' },
  math: { bg: '#5B67A5', border: '#455087', inner: '#7580B8' },
  text: { bg: '#5BA58C', border: '#458570', inner: '#73B8A1' },
  lists: { bg: '#745BA5', border: '#5B4587', inner: '#8C75B8' },
  colour: { bg: '#A5745B', border: '#875B44', inner: '#B88B75' },
  functions: { bg: '#995BA5', border: '#7A4587', inner: '#AE75B8' },
  turtle: { bg: '#00979D', border: '#00757A', inner: '#1BB0B6' },
  neutral: { bg: '#64748B', border: '#475569', inner: '#94A3B8' },
};

function renderPart(part: BlockInlinePart, index: number, blockColor: BlockColor): React.ReactNode {
  const palette = BLOCK_BG[blockColor];
  switch (part.type) {
    case 'label':
      return (
        <span key={index} className="font-medium text-white select-none leading-tight">
          {part.text}
        </span>
      );
    case 'var':
      return (
        <span
          key={index}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold text-white shadow-inner border border-white/25"
          style={{ backgroundColor: '#9E3E6E' }}
        >
          {part.text}
          <span className="text-[10px] opacity-80">▾</span>
        </span>
      );
    case 'num':
      return (
        <span
          key={index}
          className="inline-flex items-center rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900 shadow-sm tabular-nums"
        >
          {part.text}
        </span>
      );
    case 'str':
      return (
        <span
          key={index}
          className="inline-flex items-center rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold text-emerald-900 shadow-sm"
        >
          “{part.text}”
        </span>
      );
    case 'dropdown':
      return (
        <span
          key={index}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold text-white border border-white/30"
          style={{ backgroundColor: palette.inner }}
        >
          {part.text}
          <span className="text-[10px] opacity-85">▾</span>
        </span>
      );
    case 'gear':
      return (
        <span
          key={index}
          title="Mutator / Configuration"
          className="inline-flex h-5 w-5 items-center justify-center rounded bg-blue-600/90 text-[11px] text-white border border-white/40"
        >
          ⚙
        </span>
      );
    case 'hole':
      return (
        <span
          key={index}
          className={`inline-block h-6 w-9 rounded bg-white/85 border border-black/15 align-middle ${
            part.highlightRedCircle ? 'ring-3 ring-red-500 ring-offset-1' : ''
          }`}
        />
      );
    case 'block':
      if (!part.block) return null;
      return (
        <div key={index} className="inline-block align-middle">
          <BlockNodeView node={part.block} isNested />
        </div>
      );
    default:
      return null;
  }
}

export const BlockNodeView: React.FC<{ node: BlockVisualNode; isNested?: boolean }> = ({
  node,
  isNested = false,
}) => {
  const palette = BLOCK_BG[node.color];
  const hasCShape =
    node.children !== undefined ||
    node.elseChildren !== undefined ||
    (node.elseIfBranches && node.elseIfBranches.length > 0);

  if (!hasCShape) {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs shadow-sm ${
          isNested ? 'border border-white/25' : 'border'
        }`}
        style={{
          backgroundColor: palette.bg,
          borderColor: palette.border,
        }}
      >
        {node.parts.map((part, i) => renderPart(part, i, node.color))}
      </div>
    );
  }

  return (
    <div
      className="inline-flex flex-col items-stretch rounded-md text-xs shadow-sm overflow-hidden border"
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5">
        {node.parts.map((part, i) => renderPart(part, i, node.color))}
      </div>

      {/* Main C-body */}
      <div className="flex items-stretch">
        <div className="w-5 shrink-0 flex items-center justify-center text-[11px] font-semibold text-white/95 py-2">
          do
        </div>
        <div className="relative flex-1 bg-slate-50/95 rounded-tl-md rounded-bl-md p-2 min-h-[34px] flex flex-col gap-1 items-start border-l border-t border-b border-black/10">
          {node.children && node.children.length > 0 ? (
            node.children.map((child, idx) => <BlockNodeView key={idx} node={child} />)
          ) : (
            <span className="text-[11px] text-slate-400 italic select-none">
              (trống — có thể gắn khối vào đây)
            </span>
          )}
          {node.highlightBottomGapRedCircle && (
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="inline-block h-4 w-7 rounded-full border-2 border-red-500 bg-red-500/15" />
              <span className="text-[11px] font-semibold text-red-600">Vị trí khoanh đỏ</span>
            </div>
          )}
        </div>
      </div>

      {/* Optional else-if branches */}
      {node.elseIfBranches?.map((branch, bIdx) => (
        <React.Fragment key={bIdx}>
          <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5">
            {branch.parts.map((part, i) => renderPart(part, i, node.color))}
          </div>
          <div className="flex items-stretch">
            <div className="w-5 shrink-0 flex items-center justify-center text-[11px] font-semibold text-white/95 py-2">
              do
            </div>
            <div className="flex-1 bg-slate-50/95 rounded-tl-md rounded-bl-md p-2 min-h-[30px] flex flex-col gap-1 items-start border-l border-t border-b border-black/10">
              {branch.children.map((child, idx) => (
                <BlockNodeView key={idx} node={child} />
              ))}
            </div>
          </div>
        </React.Fragment>
      ))}

      {/* Optional else branch */}
      {node.elseChildren !== undefined && (
        <>
          <div className="px-2.5 py-1 font-semibold text-white text-xs">
            {node.elseLabel ?? 'else'}
          </div>
          <div className="flex items-stretch">
            <div className="w-5 shrink-0" />
            <div className="flex-1 bg-slate-50/95 rounded-tl-md rounded-bl-md p-2 min-h-[30px] flex flex-col gap-1 items-start border-l border-t border-b border-black/10">
              {node.elseChildren.length > 0 ? (
                node.elseChildren.map((child, idx) => <BlockNodeView key={idx} node={child} />)
              ) : (
                <span className="text-[11px] text-slate-400 italic">(trống)</span>
              )}
            </div>
          </div>
        </>
      )}

      {/* C-block footer lip */}
      <div className="h-2.5" />
    </div>
  );
};

export const BlockStackList: React.FC<{ stacks: BlockVisualNode[][] }> = ({ stacks }) => (
  <div className="flex flex-col gap-3">
    {stacks.map((stack, sIdx) => (
      <div
        key={sIdx}
        className="flex flex-col items-start gap-1 rounded-lg bg-slate-100/80 p-3 border border-slate-200 overflow-x-auto"
      >
        {stack.map((node, nIdx) => (
          <BlockNodeView key={nIdx} node={node} />
        ))}
      </div>
    ))}
  </div>
);

const MazeVisual: React.FC<{ stacks: BlockVisualNode[][] }> = ({ stacks }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-lg border border-slate-200 bg-slate-50 p-4">
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 240 180"
        className="w-full max-w-[260px] rounded border border-slate-200 bg-[#efe8d8]"
        aria-label="Mê cung Blockly Games Level 2"
      >
        {/* Background tiles */}
        <rect x="0" y="0" width="240" height="180" fill="#efe8d8" />
        {/* Path: start bottom-left (40, 140), go right to (100,140), go up to (100,80), go right to (160,80) */}
        <path
          d="M 40 135 L 105 135 L 105 85 L 165 85"
          fill="none"
          stroke="#facc15"
          strokeWidth="26"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M 40 135 L 105 135 L 105 85 L 165 85"
          fill="none"
          stroke="#fde047"
          strokeWidth="20"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Character facing right */}
        <circle cx="42" cy="135" r="10" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
        <polygon points="52,135 44,130 44,140" fill="#ffffff" />
        {/* Goal pin */}
        <circle cx="165" cy="85" r="7" fill="#dc2626" />
        <circle cx="165" cy="85" r="3" fill="#ffffff" />
        <text x="14" y="168" fontSize="10" fill="#475569" fontFamily="sans-serif">
          Hướng mặt ban đầu: sang phải →
        </text>
      </svg>
    </div>
    <BlockStackList stacks={stacks} />
  </div>
);

const StarTurtleVisual: React.FC = () => (
  <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-950 p-5">
    <svg viewBox="0 0 180 180" className="h-44 w-44" aria-label="Hình vẽ ngôi sao 5 cánh màu đỏ">
      <polygon
        points="90,22 110,82 172,82 122,118 141,175 90,140 39,175 58,118 8,82 70,82"
        fill="none"
        stroke="none"
      />
      {/* 5-pointed star drawn with continuous stroke */}
      <path
        d="M 90 20 L 128 145 L 25 68 L 155 68 L 52 145 Z"
        fill="none"
        stroke="#ef4444"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="90" cy="145" r="9" fill="none" stroke="#ef4444" strokeWidth="3" />
    </svg>
  </div>
);

const ParabolaGraphVisual: React.FC<{ stacks: BlockVisualNode[][] }> = ({ stacks }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-lg border border-slate-200 bg-white p-4">
    <svg viewBox="0 0 240 200" className="w-full max-w-[260px] mx-auto" aria-label="Đồ thị parabol y = x^2">
      {/* Grid */}
      <rect x="35" y="15" width="185" height="155" fill="#f8fafc" stroke="#cbd5e1" />
      <line x1="127" y1="15" x2="127" y2="170" stroke="#94a3b8" strokeWidth="1" />
      <line x1="35" y1="170" x2="220" y2="170" stroke="#475569" strokeWidth="1.2" />
      {/* Parabola y = x^2 from -10 to 10 -> x maps 35..220 (center 127.5, step 9.25), y maps 170..20 (100 -> 150px) */}
      <path
        d="M 35 20 Q 127.5 320 220 20"
        fill="none"
        stroke="#2563eb"
        strokeWidth="2.5"
      />
      <text x="8" y="24" fontSize="9" fill="#475569">100</text>
      <text x="14" y="95" fontSize="9" fill="#475569">50</text>
      <text x="18" y="172" fontSize="9" fill="#475569">0</text>
      <text x="30" y="185" fontSize="9" fill="#475569">-10</text>
      <text x="77" y="185" fontSize="9" fill="#475569">-5</text>
      <text x="125" y="185" fontSize="9" fill="#475569">0</text>
      <text x="171" y="185" fontSize="9" fill="#475569">5</text>
      <text x="213" y="185" fontSize="9" fill="#475569">10</text>
    </svg>
    <BlockStackList stacks={stacks} />
  </div>
);

const MutatorDiagramVisual: React.FC<{ mode: 'explain' | 'count_elseif' }> = ({ mode }) => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col gap-3 items-start">
    <div className="flex flex-wrap items-center gap-4">
      <div className="rounded-lg border-2 border-blue-200 bg-white p-3 flex items-center gap-4 shadow-sm">
        <div className="flex flex-col gap-2 bg-slate-100 p-2 rounded">
          <span className="px-2.5 py-1 rounded bg-[#5B80A5] text-white text-xs font-semibold">else if</span>
          <span className="px-2.5 py-1 rounded bg-[#5B80A5] text-white text-xs font-semibold">else</span>
        </div>
        <div className="rounded bg-[#5B80A5] p-2.5 text-white text-xs font-semibold min-w-[90px]">
          <div>if</div>
          {mode === 'count_elseif' ? (
            <div className="mt-1 h-12 w-16 rounded bg-red-600 flex items-center justify-center text-[10px] font-bold text-white border border-white/50">
              Vùng đỏ
            </div>
          ) : (
            <div className="mt-1 h-10 w-14 rounded bg-white/90" />
          )}
        </div>
      </div>
      <div className="text-xs text-slate-600 max-w-xs">
        {mode === 'explain' ? (
          <span>
            <strong>Editor UI</strong> mở ra khi nhấn nút bánh răng (<strong>Dialog button</strong>) trên khối <code className="font-mono bg-slate-200 px-1 rounded">if</code>.
          </span>
        ) : (
          <span>
            Khối kết quả bên dưới gồm: <strong>if → do → else if → do → else if → do → else</strong>.
          </span>
        )}
      </div>
    </div>
  </div>
);

export const QuestionVisualRenderer: React.FC<{ visual: QuestionVisual }> = ({ visual }) => {
  return (
    <div className="my-3 space-y-2">
      {visual.caption && (
        <p className="text-xs font-medium text-slate-500">{visual.caption}</p>
      )}
      {visual.kind === 'blocks' && <BlockStackList stacks={visual.stacks} />}
      {visual.kind === 'code' && (
        <pre className="rounded-lg border border-slate-800 bg-slate-900 p-4 font-mono text-xs text-slate-100 overflow-x-auto leading-relaxed">
          <code>{visual.code}</code>
        </pre>
      )}
      {visual.kind === 'blocks_and_code' && (
        <div className="space-y-3">
          <BlockStackList stacks={visual.stacks} />
          <pre className="rounded-lg border border-slate-800 bg-slate-900 p-4 font-mono text-xs text-slate-100 overflow-x-auto leading-relaxed">
            <code>{visual.code}</code>
          </pre>
        </div>
      )}
      {visual.kind === 'maze' && <MazeVisual stacks={visual.stacks} />}
      {visual.kind === 'star_turtle' && <StarTurtleVisual />}
      {visual.kind === 'parabola_graph' && <ParabolaGraphVisual stacks={visual.stacks} />}
      {visual.kind === 'mutator_diagram' && <MutatorDiagramVisual mode={visual.mode} />}
    </div>
  );
};
