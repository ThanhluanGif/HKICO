import React, { useMemo } from 'react';
import {
  BlockColor,
  BlockInlinePart,
  BlockVisualNode,
  QuestionVisual,
  ScratchSceneType,
} from '../types/exam';
import {
  renderBlockStacksToSvgDataUrl,
  renderOptionBlocksToAuthenticImageUrl,
  renderOptionCodeToAuthenticImageUrl,
  renderQuestionVisualToAuthenticImageUrl,
} from '../utils/authenticBlockImageRenderer';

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
  // Scratch 3.0 palette tuned for white-text legibility
  scratch_motion: { bg: '#3B82F6', border: '#2563EB', inner: '#60A5FA' },
  scratch_looks: { bg: '#7C3AED', border: '#6D28D9', inner: '#8B5CF6' },
  scratch_sound: { bg: '#B833B8', border: '#932693', inner: '#CF5CCF' },
  scratch_events: { bg: '#C98A00', border: '#A16D00', inner: '#DDA21A' },
  scratch_control: { bg: '#D97706', border: '#B45309', inner: '#EA9123' },
  scratch_sensing: { bg: '#1E88B5', border: '#166B90', inner: '#3CA3CE' },
  scratch_operators: { bg: '#389938', border: '#2A7A2A', inner: '#52B352' },
  scratch_variables: { bg: '#D96B14', border: '#B45309', inner: '#E98533' },
  scratch_list: { bg: '#C8441B', border: '#9E3312', inner: '#DC5E36' },
  scratch_pen: { bg: '#0D8B68', border: '#086C50', inner: '#19A780' },
  scratch_myblocks: { bg: '#DB445E', border: '#B32F46', inner: '#E9647B' },
};

function renderPart(
  part: BlockInlinePart,
  index: number,
  blockColor: BlockColor
): React.ReactNode {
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
          style={{
            backgroundColor: blockColor.startsWith('scratch_') ? '#D96B14' : '#9E3E6E',
          }}
        >
          {part.text}
          <span className="text-[10px] opacity-80">▾</span>
        </span>
      );
    case 'num':
      return (
        <span
          key={index}
          className="inline-flex items-center rounded-full bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900 shadow-sm tabular-nums"
        >
          {part.text}
        </span>
      );
    case 'str':
      return (
        <span
          key={index}
          className="inline-flex items-center rounded-full bg-white px-2 py-0.5 font-mono text-xs font-semibold text-emerald-900 shadow-sm"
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
    case 'color_swatch':
      return (
        <span
          key={index}
          aria-label={part.text ?? 'Màu sắc'}
          className="inline-block h-4 w-6 rounded-sm border-2 border-white/80 shadow-xs align-middle"
          style={{ backgroundColor: part.color ?? '#ef4444' }}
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
  const palette = BLOCK_BG[node.color] ?? BLOCK_BG.neutral;
  const hasCShape =
    node.children !== undefined ||
    node.elseChildren !== undefined ||
    (node.elseIfBranches && node.elseIfBranches.length > 0);

  const shapeRadiusClass =
    node.shape === 'hat'
      ? 'rounded-t-2xl rounded-b-md pt-2'
      : node.shape === 'reporter'
      ? 'rounded-full px-3'
      : node.shape === 'boolean'
      ? 'rounded-xl px-3 border-2'
      : node.shape === 'cap'
      ? 'rounded-t-md rounded-b-xs'
      : 'rounded-md';

  if (!hasCShape) {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 text-xs shadow-sm ${shapeRadiusClass} ${
          isNested ? 'border border-white/30' : 'border'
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
          {node.color.startsWith('scratch_') ? '' : 'do'}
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
              {node.color.startsWith('scratch_') ? '' : 'do'}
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

const CodeBlockView: React.FC<{
  language: 'javascript' | 'xml' | 'python';
  code: string;
  showLineNumbers?: boolean;
}> = ({ language, code, showLineNumbers = false }) => {
  const lines = code.split('\n');
  const langLabel =
    language === 'python' ? 'Python 3' : language === 'xml' ? 'XML' : 'JavaScript';

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3.5 py-1.5 text-[11px] font-mono text-slate-400">
        <span>{langLabel}</span>
        <span className="tabular-nums">{lines.length} dòng</span>
      </div>
      {showLineNumbers ? (
        <div className="overflow-x-auto p-3.5 font-mono text-xs sm:text-[13px] text-slate-100 leading-relaxed">
          {lines.map((line, i) => (
            <div key={i} className="flex gap-4">
              <span className="w-5 shrink-0 select-none text-right text-slate-500 tabular-nums">
                {i + 1}
              </span>
              <span className="whitespace-pre">{line || ' '}</span>
            </div>
          ))}
        </div>
      ) : (
        <pre className="p-4 font-mono text-xs sm:text-[13px] text-slate-100 overflow-x-auto leading-relaxed">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
};

const MazeVisual: React.FC<{ stacks: BlockVisualNode[][] }> = ({ stacks }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-lg border border-slate-200 bg-slate-50 p-4">
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 240 180"
        className="w-full max-w-[260px] rounded border border-slate-200 bg-[#efe8d8]"
        aria-label="Mê cung Blockly Games Level 2"
      >
        <rect x="0" y="0" width="240" height="180" fill="#efe8d8" />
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
        <circle cx="42" cy="135" r="10" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
        <polygon points="52,135 44,130 44,140" fill="#ffffff" />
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
      <rect x="35" y="15" width="185" height="155" fill="#f8fafc" stroke="#cbd5e1" />
      <line x1="127" y1="15" x2="127" y2="170" stroke="#94a3b8" strokeWidth="1" />
      <line x1="35" y1="170" x2="220" y2="170" stroke="#475569" strokeWidth="1.2" />
      <path d="M 35 20 Q 127.5 320 220 20" fill="none" stroke="#2563eb" strokeWidth="2.5" />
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

function renderScratchStageSvg(sceneType: ScratchSceneType): React.ReactNode {
  switch (sceneType) {
    case 'xy_grid':
      return (
        <svg viewBox="0 0 240 180" className="w-full max-w-[260px] rounded border border-slate-300 bg-white">
          <rect x="0" y="0" width="240" height="180" fill="#ffffff" />
          {/* Light grid */}
          {[40, 80, 120, 160, 200].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="180" stroke="#e2e8f0" strokeWidth="1" />
          ))}
          {[30, 60, 90, 120, 150].map((y) => (
            <line key={y} x1="0" y1={y} x2="240" y2={y} stroke="#e2e8f0" strokeWidth="1" />
          ))}
          <line x1="120" y1="8" x2="120" y2="172" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="8" y1="90" x2="232" y2="90" stroke="#ea580c" strokeWidth="1.8" />
          <circle cx="120" cy="90" r="4" fill="#0f172a" />
          <text x="124" y="16" fontSize="9" fontWeight="bold" fill="#0284c7">y: 180</text>
          <text x="124" y="172" fontSize="9" fontWeight="bold" fill="#0284c7">y: -180</text>
          <text x="10" y="84" fontSize="9" fontWeight="bold" fill="#ea580c">x: -240</text>
          <text x="198" y="84" fontSize="9" fontWeight="bold" fill="#ea580c">x: 240</text>
          <text x="125" y="102" fontSize="9" fill="#334155">(0, 0)</text>
        </svg>
      );
    case 'pen_square':
      return (
        <svg viewBox="0 0 200 160" className="w-full max-w-[220px] rounded border border-slate-300 bg-white">
          <rect x="45" y="25" width="110" height="110" fill="none" stroke="#1d4ed8" strokeWidth="3" />
          <text x="100" y="150" textAnchor="middle" fontSize="10" fill="#475569">
            Hình vuông 4 cạnh đều
          </text>
        </svg>
      );
    case 'pen_hexagon':
      return (
        <svg viewBox="0 0 200 160" className="w-full max-w-[220px] rounded border border-slate-300 bg-white">
          <polygon
            points="100,20 152,50 152,110 100,140 48,110 48,50"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="3"
          />
          <text x="100" y="154" textAnchor="middle" fontSize="10" fill="#475569">
            Hình lục giác đều (6 cạnh)
          </text>
        </svg>
      );
    case 'pen_rosette_12':
      return (
        <svg viewBox="0 0 200 180" className="w-full max-w-[220px] rounded border border-slate-300 bg-white">
          <g transform="translate(100,90)">
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={i}
                x="-32"
                y="-32"
                width="64"
                height="64"
                fill="none"
                stroke="#2563eb"
                strokeWidth="1.5"
                transform={`rotate(${i * 30})`}
              />
            ))}
          </g>
          <text x="100" y="172" textAnchor="middle" fontSize="9.5" fill="#475569">
            Hoa văn 12 hình vuông xoay đều (xoay 30°)
          </text>
        </svg>
      );
    case 'pen_rosette_15':
      return (
        <svg viewBox="0 0 200 180" className="w-full max-w-[220px] rounded border border-slate-300 bg-white">
          <g transform="translate(100,90)">
            {Array.from({ length: 15 }).map((_, i) => (
              <rect
                key={i}
                x="-34"
                y="-34"
                width="68"
                height="68"
                fill="none"
                stroke="#7c3aed"
                strokeWidth="1.4"
                transform={`rotate(${i * 24})`}
              />
            ))}
          </g>
          <text x="100" y="172" textAnchor="middle" fontSize="9.5" fill="#475569">
            Hoa văn 15 hình vuông xoay đều (360° / 15 = 24°)
          </text>
        </svg>
      );
    case 'pen_spiral_36':
      return (
        <svg viewBox="0 0 200 180" className="w-full max-w-[220px] rounded border border-slate-300 bg-white">
          <g transform="translate(100,90)">
            {Array.from({ length: 18 }).map((_, i) => {
              const size = 14 + i * 4.5;
              const colors = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed'];
              return (
                <rect
                  key={i}
                  x={-size / 2}
                  y={-size / 2}
                  width={size}
                  height={size}
                  fill="none"
                  stroke={colors[i % colors.length]}
                  strokeWidth="1.4"
                  transform={`rotate(${i * 10})`}
                />
              );
            })}
          </g>
          <text x="100" y="172" textAnchor="middle" fontSize="9.5" fill="#475569">
            Xoắn ốc đa sắc (36 bước đổi màu &amp; cỡ bút)
          </text>
        </svg>
      );
    case 'stage_cat_basketball':
      return (
        <svg viewBox="0 0 240 170" className="w-full max-w-[250px] rounded border border-slate-300 bg-sky-50">
          <rect x="0" y="128" width="240" height="42" fill="#fde68a" />
          {/* Cat sprite */}
          <circle cx="72" cy="108" r="18" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
          <polygon points="58,96 54,80 68,90" fill="#f97316" />
          <polygon points="86,96 90,80 76,90" fill="#f97316" />
          <text x="72" y="113" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fff">Mèo</text>
          {/* Basketball */}
          <circle cx="168" cy="110" r="15" fill="#ea580c" stroke="#7c2d12" strokeWidth="2" />
          <line x1="153" y1="110" x2="183" y2="110" stroke="#7c2d12" strokeWidth="1.2" />
          <line x1="168" y1="95" x2="168" y2="125" stroke="#7c2d12" strokeWidth="1.2" />
          <text x="168" y="148" textAnchor="middle" fontSize="10" fill="#334155">Bóng rổ</text>
        </svg>
      );
    case 'stage_cat_soccer':
      return (
        <svg viewBox="0 0 240 170" className="w-full max-w-[250px] rounded border border-slate-300 bg-emerald-50">
          <rect x="0" y="122" width="240" height="48" fill="#22c55e" />
          <circle cx="70" cy="104" r="18" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
          <text x="70" y="108" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fff">Mèo</text>
          <circle cx="172" cy="108" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <polygon points="172,100 178,105 175,113 169,113 166,105" fill="#0f172a" />
          <text x="172" y="145" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#ffffff">Bóng đá</text>
        </svg>
      );
    case 'stage_bat':
      return (
        <svg viewBox="0 0 240 160" className="w-full max-w-[240px] rounded border border-slate-300 bg-indigo-950">
          <path d="M 65 82 Q 95 45 120 82 Q 145 45 175 82 Q 145 96 120 88 Q 95 96 65 82 Z" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.5" />
          <circle cx="115" cy="76" r="2" fill="#fff" />
          <circle cx="125" cy="76" r="2" fill="#fff" />
          <text x="120" y="132" textAnchor="middle" fontSize="10.5" fill="#e2e8f0">
            Nhân vật Dơi (Bat) bay ngang
          </text>
        </svg>
      );
    case 'stage_pong_tunnel':
      return (
        <svg viewBox="0 0 240 160" className="w-full max-w-[240px] rounded border border-slate-300 bg-slate-900">
          <rect x="20" y="20" width="200" height="120" fill="#0f172a" stroke="#64748b" />
          {/* Red paddle/wall */}
          <rect x="20" y="128" width="200" height="12" fill="#ef4444" />
          {/* Blue paddle */}
          <rect x="85" y="114" width="70" height="8" rx="3" fill="#38bdf8" />
          <circle cx="120" cy="65" r="9" fill="#fde047" />
          <line x1="120" y1="65" x2="145" y2="95" stroke="#94a3b8" strokeDasharray="3 3" />
          <text x="120" y="38" textAnchor="middle" fontSize="9.5" fill="#cbd5e1">
            Bóng nảy khi chạm thanh xanh / đáy đỏ
          </text>
        </svg>
      );
    case 'stage_shark_fish':
      return (
        <svg viewBox="0 0 240 160" className="w-full max-w-[240px] rounded border border-slate-300 bg-cyan-900">
          {/* Shark */}
          <ellipse cx="75" cy="80" rx="34" ry="18" fill="#64748b" stroke="#e2e8f0" strokeWidth="1.5" />
          <polygon points="41,80 24,66 24,94" fill="#64748b" />
          <text x="75" y="84" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fff">Shark</text>
          {/* Fish1 */}
          <ellipse cx="176" cy="80" rx="18" ry="11" fill="#fb923c" stroke="#fff" strokeWidth="1.5" />
          <polygon points="194,80 206,71 206,89" fill="#fb923c" />
          <text x="176" y="114" textAnchor="middle" fontSize="10" fill="#fef3c7">Fish1</text>
        </svg>
      );
    case 'stage_three_cats':
      return (
        <svg viewBox="0 0 240 160" className="w-full max-w-[240px] rounded border border-slate-300 bg-white">
          {[56, 120, 184].map((cx, i) => (
            <g key={i}>
              <circle cx={cx} cy="80" r="18" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
              <text x={cx} y="84" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fff">
                #{i + 1}
              </text>
            </g>
          ))}
          <text x="120" y="135" textAnchor="middle" fontSize="10" fill="#475569">
            3 bản sao Mèo xếp hàng ngang
          </text>
        </svg>
      );
    case 'stage_clone_trail':
      return (
        <svg viewBox="0 0 240 160" className="w-full max-w-[240px] rounded border border-slate-300 bg-white">
          {[42, 72, 102, 132, 162, 192].map((cx, i) => (
            <circle
              key={i}
              cx={cx}
              cy={115 - i * 14}
              r="11"
              fill={i === 5 ? '#f97316' : '#fdba74'}
              stroke="#c2410c"
              strokeWidth="1.5"
            />
          ))}
          <text x="120" y="148" textAnchor="middle" fontSize="9.5" fill="#475569">
            Vệt bản sao đi chéo trên sân khấu
          </text>
        </svg>
      );
    case 'stage_cat_clones':
      return (
        <svg viewBox="0 0 240 160" className="w-full max-w-[240px] rounded border border-slate-300 bg-slate-50">
          {[65, 115, 165].map((cx, i) => (
            <g key={i}>
              <circle cx={cx} cy="56" r="14" fill="#f97316" stroke="#c2410c" strokeWidth="1.5" />
              <circle cx={cx} cy="108" r="14" fill="#f97316" stroke="#c2410c" strokeWidth="1.5" />
            </g>
          ))}
          <text x="120" y="146" textAnchor="middle" fontSize="9.5" fill="#475569">
            Các bản sao nhân vật trên sân khấu
          </text>
        </svg>
      );
    default:
      return null;
  }
}

const ScratchSceneVisual: React.FC<{
  sceneType: ScratchSceneType;
  stacks?: BlockVisualNode[][];
}> = ({ sceneType, stacks }) => {
  const stageNode = renderScratchStageSvg(sceneType);
  const stackImgUrl = useMemo(() => {
    if (!stacks || stacks.length === 0) return null;
    return renderBlockStacksToSvgDataUrl(stacks, { theme: 'scratch' });
  }, [stacks]);

  if (stacks && stacks.length > 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex justify-center">{stageNode}</div>
        {stackImgUrl ? (
          <div className="flex justify-center">
            <img
              src={stackImgUrl}
              alt="Kịch bản khối lệnh Scratch"
              className="max-w-full h-auto rounded-lg border border-slate-200 bg-white p-1.5"
              loading="lazy"
            />
          </div>
        ) : (
          <BlockStackList stacks={stacks} />
        )}
      </div>
    );
  }
  return (
    <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-50 p-4">
      {stageNode}
    </div>
  );
};

export const GeneratedOptionVisual: React.FC<{
  code?: string;
  codeLanguage?: 'python' | 'javascript' | 'xml';
  blocks?: BlockVisualNode[];
  compact?: boolean;
}> = ({ code, codeLanguage, blocks, compact = false }) => {
  const codeImageUrl = useMemo(
    () => (code ? renderOptionCodeToAuthenticImageUrl(code, codeLanguage) : null),
    [code, codeLanguage]
  );
  const blockImageUrl = useMemo(
    () => (blocks && blocks.length > 0 ? renderOptionBlocksToAuthenticImageUrl(blocks) : null),
    [blocks]
  );

  if (!codeImageUrl && !blockImageUrl) return null;

  return (
    <div className="flex flex-col items-start gap-1.5">
      {codeImageUrl && (
        <img
          src={codeImageUrl}
          alt={code || 'Đoạn mã lựa chọn'}
          className={`${compact ? 'max-h-36' : 'max-h-48'} w-auto max-w-full rounded-lg border border-slate-200 bg-white object-contain`}
          loading="lazy"
        />
      )}
      {blockImageUrl && (
        <img
          src={blockImageUrl}
          alt="Khối lệnh lựa chọn"
          className={`${compact ? 'max-h-36' : 'max-h-48'} w-auto max-w-full rounded-lg border border-slate-200 bg-white p-1 object-contain`}
          loading="lazy"
        />
      )}
    </div>
  );
};

export const QuestionVisualRenderer: React.FC<{ visual: QuestionVisual }> = ({ visual }) => {
  const authenticImageUrl = useMemo(
    () => renderQuestionVisualToAuthenticImageUrl(visual),
    [visual]
  );
  const blocksAndCodeImages = useMemo(() => {
    if (visual.kind !== 'blocks_and_code') return null;
    const stacksUrl =
      visual.stacks.length > 0
        ? renderQuestionVisualToAuthenticImageUrl({
            kind: 'blocks',
            stacks: visual.stacks,
            caption: visual.caption,
          })
        : null;
    const codeUrl = renderQuestionVisualToAuthenticImageUrl({
      kind: 'code',
      language: visual.language,
      code: visual.code,
    });
    return { stacksUrl, codeUrl };
  }, [visual]);

  if (authenticImageUrl && (visual.kind === 'blocks' || visual.kind === 'code')) {
    return (
      <div className="my-3 flex flex-col items-start gap-2">
        <div className="inline-block max-w-full rounded-xl border border-slate-200 bg-white p-2 shadow-2xs overflow-x-auto">
          <img
            src={authenticImageUrl}
            alt={visual.caption ?? 'Hình minh họa đề thi HKICO'}
            className="block max-w-full h-auto rounded-lg"
            loading="lazy"
          />
        </div>
      </div>
    );
  }

  if (visual.kind === 'blocks_and_code' && blocksAndCodeImages) {
    return (
      <div className="my-3 flex flex-col items-start gap-3">
        {blocksAndCodeImages.stacksUrl && (
          <div className="inline-block max-w-full rounded-xl border border-slate-200 bg-white p-2 shadow-2xs overflow-x-auto">
            <img
              src={blocksAndCodeImages.stacksUrl}
              alt={visual.caption ?? 'Khối lệnh minh họa'}
              className="block max-w-full h-auto rounded-lg"
              loading="lazy"
            />
          </div>
        )}
        {blocksAndCodeImages.codeUrl && (
          <div className="inline-block max-w-full rounded-xl border border-slate-200 bg-white p-2 shadow-2xs overflow-x-auto">
            <img
              src={blocksAndCodeImages.codeUrl}
              alt="Mã sinh ra tương ứng"
              className="block max-w-full h-auto rounded-lg"
              loading="lazy"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="my-3 space-y-2">
      {visual.caption && (
        <p className="text-xs font-medium text-slate-500">{visual.caption}</p>
      )}
      {visual.kind === 'blocks' && <BlockStackList stacks={visual.stacks} />}
      {visual.kind === 'code' && (
        <CodeBlockView
          language={visual.language}
          code={visual.code}
          showLineNumbers={visual.showLineNumbers}
        />
      )}
      {visual.kind === 'blocks_and_code' && (
        <div className="space-y-3">
          <BlockStackList stacks={visual.stacks} />
          <CodeBlockView language={visual.language} code={visual.code} />
        </div>
      )}
      {visual.kind === 'maze' && <MazeVisual stacks={visual.stacks} />}
      {visual.kind === 'star_turtle' && <StarTurtleVisual />}
      {visual.kind === 'parabola_graph' && <ParabolaGraphVisual stacks={visual.stacks} />}
      {visual.kind === 'mutator_diagram' && <MutatorDiagramVisual mode={visual.mode} />}
      {visual.kind === 'scratch_scene' && (
        <ScratchSceneVisual sceneType={visual.sceneType} stacks={visual.stacks} />
      )}
    </div>
  );
};
