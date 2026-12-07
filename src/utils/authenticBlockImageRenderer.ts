import {
  BlockColor,
  BlockInlinePart,
  BlockVisualNode,
  QuestionVisual,
} from '../types/exam';

interface BlockPaletteEntry {
  fill: string;
  stroke: string;
  inner: string;
  text: string;
}

const AUTHENTIC_PALETTE: Record<BlockColor, BlockPaletteEntry> = {
  // Classic Google Blockly palette (exact HKICO textbook/exam tones)
  variables: { fill: '#A55B80', stroke: '#844464', inner: '#BD789B', text: '#FFFFFF' },
  loops: { fill: '#5BA55B', stroke: '#448244', inner: '#72B872', text: '#FFFFFF' },
  logic: { fill: '#5B80A5', stroke: '#456484', inner: '#7597B8', text: '#FFFFFF' },
  math: { fill: '#5B67A5', stroke: '#454F84', inner: '#7480B8', text: '#FFFFFF' },
  text: { fill: '#5BA58C', stroke: '#44826D', inner: '#72B8A0', text: '#FFFFFF' },
  lists: { fill: '#745BA5', stroke: '#594484', inner: '#8C74B8', text: '#FFFFFF' },
  colour: { fill: '#A5745B', stroke: '#845944', inner: '#B88C74', text: '#FFFFFF' },
  functions: { fill: '#995BA5', stroke: '#774484', inner: '#AE74B8', text: '#FFFFFF' },
  turtle: { fill: '#00979D', stroke: '#007378', inner: '#1BB0B6', text: '#FFFFFF' },
  neutral: { fill: '#64748B', stroke: '#475569', inner: '#94A3B8', text: '#FFFFFF' },

  // Authentic Scratch 3.0 palette (exact MIT Scratch 3 colors)
  scratch_motion: { fill: '#4C97FF', stroke: '#3373CC', inner: '#3D82E6', text: '#FFFFFF' },
  scratch_looks: { fill: '#9966FF', stroke: '#774DCB', inner: '#855CD6', text: '#FFFFFF' },
  scratch_sound: { fill: '#CF63CF', stroke: '#A64AA6', inner: '#BA55BA', text: '#FFFFFF' },
  scratch_events: { fill: '#FFBF00', stroke: '#CC9900', inner: '#E6AC00', text: '#FFFFFF' },
  scratch_control: { fill: '#FFAB19', stroke: '#CF8B17', inner: '#EC9C13', text: '#FFFFFF' },
  scratch_sensing: { fill: '#5CB1D6', stroke: '#2E8EB8', inner: '#47A1C7', text: '#FFFFFF' },
  scratch_operators: { fill: '#59C059', stroke: '#389438', inner: '#46B046', text: '#FFFFFF' },
  scratch_variables: { fill: '#FF8C1A', stroke: '#DB6E00', inner: '#E87E14', text: '#FFFFFF' },
  scratch_list: { fill: '#FF661A', stroke: '#D94D00', inner: '#E65912', text: '#FFFFFF' },
  scratch_pen: { fill: '#0FBD8C', stroke: '#0B8E69', inner: '#0DA57A', text: '#FFFFFF' },
  scratch_myblocks: { fill: '#FF6680', stroke: '#E64D66', inner: '#F05670', text: '#FFFFFF' },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function approxTextWidth(text: string, fontSize = 12.5, bold = false): number {
  let width = 0;
  for (const ch of text) {
    if ('ilI.,:;!| '.includes(ch)) width += fontSize * 0.36;
    else if ('mwMW@%#'.includes(ch)) width += fontSize * 0.84;
    else if (/[0-9]/.test(ch)) width += fontSize * 0.6;
    else if (/[A-Z]/.test(ch)) width += fontSize * 0.68;
    else width += fontSize * 0.58;
  }
  return Math.ceil(width * (bold ? 1.06 : 1));
}

function isScratchNode(node: BlockVisualNode): boolean {
  return node.color.startsWith('scratch_');
}

interface MeasuredPart {
  part: BlockInlinePart;
  width: number;
  height: number;
  nested?: MeasuredBlock;
}

interface MeasuredRow {
  parts: MeasuredPart[];
  width: number;
  height: number;
}

interface MeasuredBlock {
  node: BlockVisualNode;
  isScratch: boolean;
  hasCShape: boolean;
  header: MeasuredRow;
  bodyBlocks: MeasuredBlock[];
  bodyHeight: number;
  bodyWidth: number;
  elseIfMeasured: Array<{ header: MeasuredRow; blocks: MeasuredBlock[]; height: number; width: number }>;
  elseBlocks: MeasuredBlock[] | null;
  elseHeight: number;
  elseWidth: number;
  width: number;
  height: number;
}

const PART_GAP = 6;
const TAB_GAP = 6;
const PAD_X = 11;
const MIN_ROW_H = 31;
const C_SPINE_W = 24;
const C_FOOTER_H = 15;
const C_EMPTY_H = 26;
const STACK_OVERLAP = 1;

function hasBlocklyPuzzleTab(part: BlockInlinePart, isScratch: boolean): boolean {
  if (isScratch) return false;
  if (part.type === 'str' || part.type === 'var' || part.type === 'num') return true;
  if (part.type === 'block' && part.block && part.block.shape !== 'boolean') return true;
  return false;
}

function isNestedValueBlock(part: BlockInlinePart, isScratch: boolean, blockColor?: BlockColor): boolean {
  if (isScratch) return false;
  if (part.type === 'str') return true;
  if (part.type === 'var' && blockColor !== 'variables') return true;
  if (part.type === 'num' && blockColor !== 'math') return true;
  return false;
}

function measureParts(
  parts: BlockInlinePart[],
  isScratch: boolean,
  blockColor?: BlockColor
): MeasuredRow {
  const measured: MeasuredPart[] = [];
  let totalW = 0;
  let maxH = 22;

  for (const part of parts) {
    let w = 24;
    let h = 22;
    let nested: MeasuredBlock | undefined;

    switch (part.type) {
      case 'label':
        w = Math.max(8, approxTextWidth(part.text ?? '', 12.5, true));
        h = 20;
        break;
      case 'num':
        if (isNestedValueBlock(part, isScratch, blockColor)) {
          w = Math.max(32, approxTextWidth(part.text ?? '0', 12, true) + 22);
          h = 25;
        } else {
          w = Math.max(26, approxTextWidth(part.text ?? '0', 12, true) + 14);
          h = 22;
        }
        break;
      case 'str':
        if (!isScratch) {
          w = Math.max(56, approxTextWidth(part.text ?? '', 12, false) + 38);
          h = 25;
        } else {
          w = Math.max(30, approxTextWidth(part.text ?? '', 12, false) + 22);
          h = 22;
        }
        break;
      case 'var':
        if (isNestedValueBlock(part, isScratch, blockColor)) {
          w = Math.max(46, approxTextWidth(part.text ?? 'x', 12, true) + 32);
          h = 25;
        } else {
          w = Math.max(34, approxTextWidth(part.text ?? 'x', 12, true) + 22);
          h = 22;
        }
        break;
      case 'dropdown':
        w = Math.max(36, approxTextWidth(part.text ?? '', 12, true) + 22);
        h = 22;
        break;
      case 'gear':
        w = 20;
        h = 20;
        break;
      case 'hole':
        w = 34;
        h = 22;
        break;
      case 'color_swatch':
        w = 24;
        h = 18;
        break;
      case 'block':
        if (part.block) {
          nested = measureBlock(part.block, true);
          w = nested.width;
          h = nested.height;
        }
        break;
      default:
        break;
    }

    const extraGap =
      !isScratch &&
      (part.type === 'block'
        ? hasBlocklyPuzzleTab(part, false)
        : isNestedValueBlock(part, false, blockColor))
        ? TAB_GAP
        : 0;
    if (measured.length > 0) totalW += PART_GAP + extraGap;
    measured.push({ part, width: w, height: h, nested });
    totalW += w;
    if (h > maxH) maxH = h;
  }

  const extraPad = isScratch ? 4 : 2;
  return {
    parts: measured,
    width: totalW + PAD_X * 2 + extraPad,
    height: Math.max(MIN_ROW_H, maxH + 8),
  };
}

function measureStackList(nodes: BlockVisualNode[]): {
  measured: MeasuredBlock[];
  width: number;
  height: number;
} {
  if (nodes.length === 0) {
    return { measured: [], width: 110, height: C_EMPTY_H };
  }
  const measured = nodes.map((n) => measureBlock(n, false));
  let totalH = 0;
  let maxW = 110;
  for (let i = 0; i < measured.length; i += 1) {
    totalH += measured[i].height;
    if (i > 0) totalH -= STACK_OVERLAP;
    if (measured[i].width > maxW) maxW = measured[i].width;
  }
  return { measured, width: maxW, height: Math.max(C_EMPTY_H, totalH) };
}

function measureBlock(node: BlockVisualNode, isNested: boolean): MeasuredBlock {
  const scratch = isScratchNode(node);
  const hasCShape =
    node.children !== undefined ||
    node.elseChildren !== undefined ||
    (node.elseIfBranches && node.elseIfBranches.length > 0);

  const header = measureParts(node.parts, scratch, node.color);
  const isHat = node.shape === 'hat';
  const hatBump = isHat ? 12 : 0;

  if (!hasCShape) {
    const extraW =
      node.shape === 'boolean' ? 14 : node.shape === 'reporter' ? 6 : 0;
    const h = isNested ? Math.max(25, header.height - 2) : header.height + hatBump;
    return {
      node,
      isScratch: scratch,
      hasCShape: false,
      header,
      bodyBlocks: [],
      bodyHeight: 0,
      bodyWidth: 0,
      elseIfMeasured: [],
      elseBlocks: null,
      elseHeight: 0,
      elseWidth: 0,
      width: Math.max(isNested ? 52 : 76, header.width + extraW),
      height: h,
    };
  }

  const body = measureStackList(node.children ?? []);
  const elseIfMeasured = (node.elseIfBranches ?? []).map((br) => {
    const brHeader = measureParts(br.parts, scratch, node.color);
    const brBody = measureStackList(br.children);
    return {
      header: brHeader,
      blocks: brBody.measured,
      height: brBody.height,
      width: brBody.width,
    };
  });
  const elseStack = node.elseChildren !== undefined ? measureStackList(node.elseChildren) : null;

  let totalW = Math.max(header.width, C_SPINE_W + body.width + 14);
  let totalH = header.height + hatBump + body.height + 6;

  for (const br of elseIfMeasured) {
    totalW = Math.max(totalW, br.header.width, C_SPINE_W + br.width + 14);
    totalH += br.header.height + br.height + 6;
  }

  if (elseStack) {
    totalW = Math.max(totalW, C_SPINE_W + elseStack.width + 14);
    totalH += 26 + elseStack.height + 6;
  }

  totalH += C_FOOTER_H;

  return {
    node,
    isScratch: scratch,
    hasCShape: true,
    header,
    bodyBlocks: body.measured,
    bodyHeight: body.height,
    bodyWidth: body.width,
    elseIfMeasured,
    elseBlocks: elseStack ? elseStack.measured : null,
    elseHeight: elseStack ? elseStack.height : 0,
    elseWidth: elseStack ? elseStack.width : 0,
    width: Math.max(130, totalW),
    height: totalH,
  };
}

function buildBlocklyTabValuePath(w: number, h: number): string {
  const r = 2.5;
  const mid = h / 2;
  return [
    `M ${r},0`,
    `L ${w - r},0 Q ${w},0 ${w},${r}`,
    `L ${w},${h - r} Q ${w},${h} ${w - r},${h}`,
    `L ${r},${h} Q 0,${h} 0,${h - r}`,
    `L 0,${mid + 6}`,
    `C -1.4,${mid + 6} -2.6,${mid + 2.8} -4.6,${mid + 2.8}`,
    `C -6.8,${mid + 2.8} -7.4,${mid + 5.2} -7.4,${mid}`,
    `C -7.4,${mid - 5.2} -6.8,${mid - 2.8} -4.6,${mid - 2.8}`,
    `C -2.6,${mid - 2.8} -1.4,${mid - 6} 0,${mid - 6}`,
    `L 0,${r} Q 0,0 ${r},0 Z`,
  ].join(' ');
}

function renderBlocklyValueShell(
  x: number,
  y: number,
  w: number,
  h: number,
  palette: BlockPaletteEntry
): string {
  const d = buildBlocklyTabValuePath(w, h);
  return (
    `<g transform="translate(${x}, ${y})">` +
    `<path d="${d}" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="1"/>` +
    `<path d="M 1.5,1 L ${w - 1.5},1" stroke="rgba(255,255,255,0.34)" stroke-width="1" fill="none"/>` +
    `</g>`
  );
}

function renderFrostedDropdownSvg(
  x: number,
  y: number,
  w: number,
  h: number,
  centerY: number,
  text: string,
  textColor = '#1E293B'
): string {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="rgba(255,255,255,0.74)" stroke="rgba(0,0,0,0.12)" stroke-width="0.9"/>` +
    `<text x="${x + 8}" y="${centerY + 4.2}" fill="${textColor}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="11.8" font-weight="600">${escapeXml(text)}</text>` +
    `<polygon points="${x + w - 11},${centerY - 2} ${x + w - 5},${centerY - 2} ${x + w - 8},${centerY + 3}" fill="#64748B"/>`
  );
}

function buildStatementPath(
  w: number,
  h: number,
  shape?: BlockVisualNode['shape'],
  isNested?: boolean,
  isScratch?: boolean
): string {
  if (shape === 'boolean') {
    const tip = Math.min(12, h / 2);
    return `M ${tip},0 L ${w - tip},0 L ${w},${h / 2} L ${w - tip},${h} L ${tip},${h} L 0,${h / 2} Z`;
  }
  if (isNested && !isScratch) {
    return buildBlocklyTabValuePath(w, h);
  }
  if (shape === 'reporter' && !isScratch) {
    return buildBlocklyTabValuePath(w, h);
  }
  if (shape === 'reporter' || isNested) {
    const r = Math.min(13, h / 2);
    return `M ${r},0 L ${w - r},0 A ${r},${r} 0 0 1 ${w - r},${h} L ${r},${h} A ${r},${r} 0 0 1 ${r},0 Z`;
  }
  if (shape === 'hat') {
    const archW = Math.min(96, Math.max(66, w * 0.56));
    const topY = 12;
    return [
      `M 0,${topY}`,
      `C 14,0 ${archW - 14},0 ${archW},${topY}`,
      `L ${w - 4},${topY}`,
      `Q ${w},${topY} ${w},${topY + 4}`,
      `L ${w},${h - 4}`,
      `Q ${w},${h} ${w - 4},${h}`,
      `L 38,${h} L 34,${h + 4} L 22,${h + 4} L 18,${h}`,
      `L 4,${h} Q 0,${h} 0,${h - 4} Z`,
    ].join(' ');
  }

  const hasBottomNotch = shape !== 'cap';
  const bottomPart = hasBottomNotch
    ? `L 38,${h} L 34,${h + 4} L 22,${h + 4} L 18,${h}`
    : '';
  return [
    `M 4,0`,
    `L 18,0 L 22,4 L 34,4 L 38,0`,
    `L ${w - 4},0 Q ${w},0 ${w},4`,
    `L ${w},${h - 4} Q ${w},${h} ${w - 4},${h}`,
    bottomPart,
    `L 4,${h} Q 0,${h} 0,${h - 4}`,
    `L 0,4 Q 0,0 4,0 Z`,
  ].join(' ');
}

function renderRowPartsSvg(
  row: MeasuredRow,
  x: number,
  y: number,
  palette: BlockPaletteEntry,
  isScratch: boolean,
  offsetX = PAD_X,
  blockColor?: BlockColor
): string {
  const pieces: string[] = [];
  let cursorX = x + offsetX;
  const centerY = y + row.height / 2;

  for (let i = 0; i < row.parts.length; i += 1) {
    const mp = row.parts[i];
    const { part, width, height, nested } = mp;

    if (
      i > 0 &&
      !isScratch &&
      (part.type === 'block'
        ? hasBlocklyPuzzleTab(part, false)
        : isNestedValueBlock(part, false, blockColor))
    ) {
      cursorX += TAB_GAP;
    }

    const py = centerY - height / 2;

    switch (part.type) {
      case 'label': {
        const text = part.text ?? '';
        // Render green flag icon nicely if Scratch hat contains ⚑
        if (isScratch && text.includes('⚑')) {
          const [before, after] = text.split('⚑');
          let lx = cursorX;
          if (before) {
            pieces.push(
              `<text x="${lx}" y="${centerY + 4.5}" fill="${palette.text}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="12.5" font-weight="700">${escapeXml(before)}</text>`
            );
            lx += approxTextWidth(before, 12.5, true) + 3;
          }
          // Green flag mini SVG
          pieces.push(
            `<g transform="translate(${lx}, ${centerY - 7})"><rect x="0" y="0" width="2" height="14" rx="1" fill="#15803D"/><path d="M 2,1 Q 7,-1 12,2 Q 14,3 14,8 Q 9,6 2,9 Z" fill="#22C55E" stroke="#15803D" stroke-width="0.9"/></g>`
          );
          lx += 18;
          if (after) {
            pieces.push(
              `<text x="${lx}" y="${centerY + 4.5}" fill="${palette.text}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="12.5" font-weight="700">${escapeXml(after)}</text>`
            );
          }
        } else {
          pieces.push(
            `<text x="${cursorX}" y="${centerY + 4.5}" fill="${palette.text}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="12.5" font-weight="700">${escapeXml(text)}</text>`
          );
        }
        break;
      }
      case 'num': {
        if (isScratch) {
          pieces.push(
            `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="11" fill="#FFFFFF" stroke="${palette.stroke}" stroke-width="1"/>` +
              `<text x="${cursorX + width / 2}" y="${centerY + 4.2}" text-anchor="middle" fill="#0F172A" font-family="'JetBrains Mono', Consolas, monospace" font-size="12" font-weight="700">${escapeXml(part.text ?? '0')}</text>`
          );
        } else if (isNestedValueBlock(part, false, blockColor)) {
          const mathPalette = AUTHENTIC_PALETTE.math;
          const innerW = Math.max(20, width - 10);
          const innerH = Math.max(18, height - 6);
          const innerY = centerY - innerH / 2;
          pieces.push(
            renderBlocklyValueShell(cursorX, py, width, height, mathPalette) +
              `<rect x="${cursorX + 5}" y="${innerY}" width="${innerW}" height="${innerH}" rx="4" fill="rgba(255,255,255,0.78)"/>` +
              `<text x="${cursorX + width / 2}" y="${centerY + 4.2}" text-anchor="middle" fill="#0F172A" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="600">${escapeXml(part.text ?? '0')}</text>`
          );
        } else {
          pieces.push(
            `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="4" fill="rgba(255,255,255,0.8)" stroke="rgba(0,0,0,0.12)" stroke-width="0.9"/>` +
              `<text x="${cursorX + width / 2}" y="${centerY + 4.2}" text-anchor="middle" fill="#0F172A" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="600">${escapeXml(part.text ?? '0')}</text>`
          );
        }
        break;
      }
      case 'str': {
        if (isScratch) {
          pieces.push(
            `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="11" fill="#FFFFFF" stroke="${palette.stroke}" stroke-width="1"/>` +
              `<text x="${cursorX + width / 2}" y="${centerY + 4.2}" text-anchor="middle" fill="#065F46" font-family="'JetBrains Mono', Consolas, monospace" font-size="11.5" font-weight="600">${escapeXml(part.text ?? '')}</text>`
          );
        } else {
          const textPalette = AUTHENTIC_PALETTE.text;
          const rawText = part.text ?? '';
          const innerW = Math.max(24, width - 28);
          const innerH = Math.max(18, height - 6);
          const innerY = centerY - innerH / 2;
          const pillX = cursorX + 14;
          pieces.push(
            renderBlocklyValueShell(cursorX, py, width, height, textPalette) +
              `<text x="${cursorX + 4}" y="${centerY + 5.2}" fill="#FFFFFF" font-family="Georgia, serif" font-size="16" font-weight="700">“</text>` +
              `<rect x="${pillX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="4" fill="#D5EBE2"/>` +
              `<text x="${pillX + innerW / 2}" y="${centerY + 4.1}" text-anchor="middle" fill="#0F172A" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="11.8" font-weight="600">${escapeXml(rawText)}</text>` +
              `<text x="${pillX + innerW + 2}" y="${centerY + 5.2}" fill="#FFFFFF" font-family="Georgia, serif" font-size="16" font-weight="700">”</text>`
          );
        }
        break;
      }
      case 'var': {
        if (isScratch) {
          pieces.push(
            `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="11" fill="#E87E14" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>` +
              `<text x="${cursorX + 8}" y="${centerY + 4.2}" fill="#FFFFFF" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="11.8" font-weight="700">${escapeXml(part.text ?? 'x')}</text>` +
              `<polygon points="${cursorX + width - 11},${centerY - 2} ${cursorX + width - 5},${centerY - 2} ${cursorX + width - 8},${centerY + 3}" fill="#FFFFFF" opacity="0.9"/>`
          );
        } else if (isNestedValueBlock(part, false, blockColor)) {
          const varPalette = AUTHENTIC_PALETTE.variables;
          const innerW = Math.max(32, width - 12);
          const innerH = Math.max(18, height - 6);
          const innerY = centerY - innerH / 2;
          pieces.push(
            renderBlocklyValueShell(cursorX, py, width, height, varPalette) +
              renderFrostedDropdownSvg(cursorX + 6, innerY, innerW, innerH, centerY, part.text ?? 'x')
          );
        } else {
          pieces.push(
            renderFrostedDropdownSvg(cursorX, py, width, height, centerY, part.text ?? 'x')
          );
        }
        break;
      }
      case 'dropdown': {
        if (isScratch) {
          pieces.push(
            `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="4" fill="${palette.inner}" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>` +
              `<text x="${cursorX + 8}" y="${centerY + 4.2}" fill="#FFFFFF" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="11.8" font-weight="700">${escapeXml(part.text ?? '')}</text>` +
              `<polygon points="${cursorX + width - 11},${centerY - 2} ${cursorX + width - 5},${centerY - 2} ${cursorX + width - 8},${centerY + 3}" fill="#FFFFFF" opacity="0.9"/>`
          );
        } else {
          pieces.push(
            renderFrostedDropdownSvg(cursorX, py, width, height, centerY, part.text ?? '')
          );
        }
        break;
      }
      case 'gear': {
        pieces.push(
          `<rect x="${cursorX}" y="${py}" width="20" height="20" rx="4" fill="#3B82F6" stroke="#FFFFFF" stroke-width="1.2"/>` +
            `<text x="${cursorX + 10}" y="${centerY + 4.2}" text-anchor="middle" fill="#FFFFFF" font-size="12">⚙</text>`
        );
        break;
      }
      case 'hole': {
        pieces.push(
          `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="${isScratch ? 11 : 4}" fill="#F8FAFC" stroke="${part.highlightRedCircle ? '#EF4444' : palette.stroke}" stroke-width="${part.highlightRedCircle ? 2.5 : 1}"/>`
        );
        break;
      }
      case 'color_swatch': {
        pieces.push(
          `<rect x="${cursorX}" y="${py}" width="${width}" height="${height}" rx="3" fill="${escapeXml(part.color ?? '#ef4444')}" stroke="#FFFFFF" stroke-width="1.5"/>`
        );
        break;
      }
      case 'block': {
        if (nested) {
          pieces.push(renderBlockSvg(nested, cursorX, py, true));
        }
        break;
      }
      default:
        break;
    }

    cursorX += width + PART_GAP;
  }

  return pieces.join('');
}

function renderBlockSvg(mb: MeasuredBlock, x: number, y: number, isNested: boolean): string {
  const palette = AUTHENTIC_PALETTE[mb.node.color] ?? AUTHENTIC_PALETTE.neutral;
  const parts: string[] = [];

  if (!mb.hasCShape) {
    const pathD = buildStatementPath(mb.width, mb.height, mb.node.shape, isNested, mb.isScratch);
    const hatOffset = mb.node.shape === 'hat' ? 12 : 0;
    const textOffset = mb.node.shape === 'boolean' ? PAD_X + 6 : PAD_X;
    const bevelLine = !mb.isScratch && mb.node.shape !== 'boolean'
      ? `<path d="M 3,${hatOffset + 1} L ${mb.width - 3},${hatOffset + 1}" stroke="rgba(255,255,255,0.3)" stroke-width="1" fill="none"/>`
      : '';
    parts.push(
      `<g transform="translate(${x}, ${y})">` +
        `<path d="${pathD}" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="1.15"/>` +
        bevelLine +
        renderRowPartsSvg(mb.header, 0, hatOffset, palette, mb.isScratch, textOffset, mb.node.color) +
        `</g>`
    );
    return parts.join('');
  }

  // C-shape block (loops / if / else-if / else / function definition)
  const w = mb.width;
  const hatOffset = mb.node.shape === 'hat' ? 12 : 0;
  const sections: Array<{
    kind: 'main' | 'elseif' | 'else';
    headerY: number;
    headerH: number;
    bodyY: number;
    bodyH: number;
    headerRow?: MeasuredRow;
    blocks: MeasuredBlock[];
  }> = [];

  let cy = hatOffset;
  sections.push({
    kind: 'main',
    headerY: cy,
    headerH: mb.header.height,
    bodyY: cy + mb.header.height,
    bodyH: mb.bodyHeight + 6,
    headerRow: mb.header,
    blocks: mb.bodyBlocks,
  });
  cy += mb.header.height + mb.bodyHeight + 6;

  for (const br of mb.elseIfMeasured) {
    sections.push({
      kind: 'elseif',
      headerY: cy,
      headerH: br.header.height,
      bodyY: cy + br.header.height,
      bodyH: br.height + 6,
      headerRow: br.header,
      blocks: br.blocks,
    });
    cy += br.header.height + br.height + 6;
  }

  if (mb.elseBlocks !== null) {
    sections.push({
      kind: 'else',
      headerY: cy,
      headerH: 26,
      bodyY: cy + 26,
      bodyH: mb.elseHeight + 6,
      blocks: mb.elseBlocks,
    });
    cy += 26 + mb.elseHeight + 6;
  }

  const totalH = cy + C_FOOTER_H;
  const mouthX = C_SPINE_W;

  // Build authentic continuous C-block outer contour with inner mouths and jigsaw notches
  const d: string[] = [];
  d.push(`M 4,${hatOffset}`);
  d.push(`L 18,${hatOffset} L 22,${hatOffset + 4} L 34,${hatOffset + 4} L 38,${hatOffset}`);
  d.push(`L ${w - 4},${hatOffset} Q ${w},${hatOffset} ${w},${hatOffset + 4}`);

  for (const sec of sections) {
    const hdrBottom = sec.headerY + sec.headerH;
    const bodyBottom = sec.bodyY + sec.bodyH;
    // Right edge of header bar
    d.push(`L ${w},${hdrBottom - 3} Q ${w},${hdrBottom} ${w - 3},${hdrBottom}`);
    // Inner top edge into C-mouth (with inner notch)
    d.push(`L ${mouthX + 36},${hdrBottom} L ${mouthX + 32},${hdrBottom + 4} L ${mouthX + 20},${hdrBottom + 4} L ${mouthX + 16},${hdrBottom}`);
    d.push(`L ${mouthX + 4},${hdrBottom} Q ${mouthX},${hdrBottom} ${mouthX},${hdrBottom + 4}`);
    // Inner spine down
    d.push(`L ${mouthX},${bodyBottom - 4} Q ${mouthX},${bodyBottom} ${mouthX + 4},${bodyBottom}`);
    // Inner bottom edge out to right
    d.push(`L ${w - 3},${bodyBottom} Q ${w},${bodyBottom} ${w},${bodyBottom + 3}`);
  }

  // Footer right edge + bottom with notch
  const hasBottomNotch = mb.node.shape !== 'cap';
  d.push(`L ${w},${totalH - 4} Q ${w},${totalH} ${w - 4},${totalH}`);
  if (hasBottomNotch) {
    d.push(`L 38,${totalH} L 34,${totalH + 4} L 22,${totalH + 4} L 18,${totalH}`);
  }
  d.push(`L 4,${totalH} Q 0,${totalH} 0,${totalH - 4}`);
  d.push(`L 0,${hatOffset + 4} Q 0,${hatOffset} 4,${hatOffset} Z`);

  const innerContent: string[] = [];
  innerContent.push(
    `<path d="${d.join(' ')}" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="1.2"/>`
  );

  for (const sec of sections) {
    if (sec.headerRow) {
      innerContent.push(
        renderRowPartsSvg(sec.headerRow, 0, sec.headerY, palette, mb.isScratch, PAD_X, mb.node.color)
      );
    } else if (sec.kind === 'else') {
      innerContent.push(
        `<text x="11" y="${sec.headerY + 17}" fill="${palette.text}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="12.5" font-weight="700">${escapeXml(mb.node.elseLabel ?? 'else')}</text>`
      );
    }

    if (!mb.isScratch && sec.kind !== 'else') {
      innerContent.push(
        `<text x="${C_SPINE_W / 2}" y="${sec.bodyY + 16}" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="10.5" font-weight="700">do</text>`
      );
    }

    let childY = sec.bodyY + 3;
    for (const child of sec.blocks) {
      innerContent.push(renderBlockSvg(child, mouthX + 1, childY, false));
      childY += child.height - STACK_OVERLAP;
    }
  }

  parts.push(`<g transform="translate(${x}, ${y})">${innerContent.join('')}</g>`);
  return parts.join('');
}

/**
 * Renders Blockly or Scratch 3.0 block stacks into a crisp exam-sheet SVG data URL
 * suitable for direct rendering inside `<img src={...} />`.
 */
export function renderBlockStacksToSvgDataUrl(
  stacks: BlockVisualNode[][],
  options?: {
    caption?: string;
    theme?: 'blockly' | 'scratch';
  }
): string {
  void options;
  const pad = 14;
  const stackGap = 14;
  const measuredStacks = stacks.map((st) => measureStackList(st));

  const maxStackW = measuredStacks.reduce((acc, s) => Math.max(acc, s.width), 180);
  const totalStacksH =
    measuredStacks.reduce((acc, s) => acc + s.height, 0) +
    Math.max(0, measuredStacks.length - 1) * stackGap;

  const svgW = Math.max(220, maxStackW + pad * 2 + 8);
  const svgH = Math.max(70, totalStacksH + pad * 2 + 6);

  const pieces: string[] = [];
  // Authentic edge-to-edge Blockly / Scratch workspace dot-cross grid (no inner frame or caption clutter)
  pieces.push(
    `<defs>` +
      `<pattern id="wsgrid" width="18" height="18" patternUnits="userSpaceOnUse">` +
      `<path d="M 3,1 L 3,5 M 1,3 L 5,3" stroke="#CBD5E1" stroke-width="1" stroke-linecap="round"/>` +
      `</pattern>` +
      `<filter id="bshadow" x="-4%" y="-4%" width="108%" height="112%">` +
      `<feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#0F172A" flood-opacity="0.08"/>` +
      `</filter>` +
      `</defs>`
  );
  pieces.push(`<rect x="0" y="0" width="${svgW}" height="${svgH}" fill="#FFFFFF"/>`);
  pieces.push(`<rect x="0" y="0" width="${svgW}" height="${svgH}" fill="url(#wsgrid)" opacity="0.72"/>`);

  let y = pad;

  pieces.push(`<g filter="url(#bshadow)">`);
  for (const st of measuredStacks) {
    let sy = y;
    for (const block of st.measured) {
      pieces.push(renderBlockSvg(block, pad, sy, false));
      sy += block.height - STACK_OVERLAP;
    }
    y += st.height + stackGap;
  }
  pieces.push(`</g>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">${pieces.join('')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const PYTHON_KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
  'True', 'False', 'None', 'break', 'continue', 'pass', 'import', 'from', 'as',
]);
const PYTHON_BUILTINS = new Set([
  'print', 'len', 'range', 'int', 'str', 'float', 'list', 'sum', 'min', 'max', 'abs', 'sorted', 'round', 'type',
]);

function highlightPythonLineToTspans(line: string): string {
  // Tokenize comments, strings, numbers, identifiers, and punctuation cleanly
  const tokens: Array<{ text: string; color: string; bold?: boolean }> = [];
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '#') {
      tokens.push({ text: line.slice(i), color: '#64748B' });
      break;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length && line[j] !== quote) {
        if (line[j] === '\\' && j + 1 < line.length) j += 2;
        else j += 1;
      }
      const str = line.slice(i, Math.min(line.length, j + 1));
      tokens.push({ text: str, color: '#047857' });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(ch) && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      let j = i;
      while (j < line.length && /[0-9.]/.test(line[j])) j += 1;
      tokens.push({ text: line.slice(i, j), color: '#1D4ED8', bold: true });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j += 1;
      const word = line.slice(i, j);
      if (PYTHON_KEYWORDS.has(word)) {
        tokens.push({ text: word, color: '#C2410C', bold: true });
      } else if (PYTHON_BUILTINS.has(word)) {
        tokens.push({ text: word, color: '#7C3AED', bold: true });
      } else {
        tokens.push({ text: word, color: '#0F172A' });
      }
      i = j;
      continue;
    }
    tokens.push({ text: ch, color: '#334155' });
    i += 1;
  }

  return tokens
    .map(
      (t) =>
        `<tspan fill="${t.color}"${t.bold ? ' font-weight="700"' : ''}>${escapeXml(t.text)}</tspan>`
    )
    .join('');
}

/**
 * Renders Python / JS / XML code into an authentic HKICO printed exam-paper figure SVG data URL.
 */
export function renderCodeToExamSheetSvgDataUrl(
  code: string,
  options?: {
    language?: 'python' | 'javascript' | 'xml';
    caption?: string;
    showLineNumbers?: boolean;
  }
): string {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  const showNums = options?.showLineNumbers !== false;
  const longestLen = lines.reduce((m, l) => Math.max(m, l.length), 24);
  const lineH = 22;
  const gutterW = showNums ? 38 : 14;
  const headerH = 30;
  const svgW = Math.max(380, Math.min(760, gutterW + longestLen * 8.4 + 34));
  const svgH = headerH + lines.length * lineH + 22;
  const langTitle =
    options?.language === 'javascript'
      ? 'JavaScript'
      : options?.language === 'xml'
      ? 'XML'
      : 'Python 3';

  const pieces: string[] = [];
  pieces.push(`<rect x="0" y="0" width="${svgW}" height="${svgH}" fill="#FFFFFF"/>`);
  // Crisp minimal header bar without double border
  pieces.push(`<rect x="0" y="0" width="${svgW}" height="${headerH}" fill="#F8FAFC"/>`);
  pieces.push(
    `<line x1="0" y1="${headerH}" x2="${svgW}" y2="${headerH}" stroke="#E2E8F0" stroke-width="1"/>`
  );
  pieces.push(
    `<text x="14" y="19" fill="#334155" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700">${escapeXml(langTitle)}</text>`
  );
  pieces.push(
    `<text x="${svgW - 14}" y="19" text-anchor="end" fill="#64748B" font-family="'JetBrains Mono', Consolas, monospace" font-size="10.5">${lines.length} dòng</text>`
  );

  if (showNums) {
    pieces.push(
      `<line x1="${gutterW}" y1="${headerH}" x2="${gutterW}" y2="${svgH - 1}" stroke="#E2E8F0" stroke-width="1"/>`
    );
  }

  lines.forEach((line, idx) => {
    const y = headerH + 20 + idx * lineH;
    if (showNums) {
      pieces.push(
        `<text x="${gutterW - 9}" y="${y}" text-anchor="end" fill="#94A3B8" font-family="'JetBrains Mono', Consolas, monospace" font-size="11.5">${idx + 1}</text>`
      );
    }
    const contentSvg =
      !options?.language || options.language === 'python'
        ? highlightPythonLineToTspans(line)
        : `<tspan fill="#0F172A">${escapeXml(line)}</tspan>`;
    pieces.push(
      `<text x="${gutterW + 12}" y="${y}" xml:space="preserve" font-family="'JetBrains Mono', Consolas, 'Courier New', monospace" font-size="13">${contentSvg || ' '}</text>`
    );
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">${pieces.join('')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Renders an option's code snippet as a clean exam-sheet SVG image data URL.
 */
export function renderOptionCodeToAuthenticImageUrl(
  code: string,
  language?: 'python' | 'javascript' | 'xml'
): string {
  const showLineNumbers = code.includes('\n');
  return renderCodeToExamSheetSvgDataUrl(code, {
    language: language ?? 'python',
    caption: language === 'javascript' ? 'JavaScript' : language === 'xml' ? 'XML' : 'Python',
    showLineNumbers,
  });
}

/**
 * Renders an option's Scratch / Blockly block stack as a crisp SVG image data URL.
 */
export function renderOptionBlocksToAuthenticImageUrl(
  blocks: BlockVisualNode[]
): string | null {
  if (!blocks || blocks.length === 0) return null;
  const isScratch = blocks.some((n) => n.color.startsWith('scratch_'));
  return renderBlockStacksToSvgDataUrl([blocks], {
    theme: isScratch ? 'scratch' : 'blockly',
  });
}

/**
 * Converts a QuestionVisual (blocks, code, or blocks_and_code) directly into crisp exam-sheet image data URLs.
 */
export function renderQuestionVisualToAuthenticImageUrl(
  visual: QuestionVisual
): string | null {
  if (visual.kind === 'blocks' && visual.stacks.length > 0) {
    const isScratch = visual.stacks.some((st) => st.some((n) => n.color.startsWith('scratch_')));
    return renderBlockStacksToSvgDataUrl(visual.stacks, {
      caption: visual.caption,
      theme: isScratch ? 'scratch' : 'blockly',
    });
  }
  if (visual.kind === 'code') {
    return renderCodeToExamSheetSvgDataUrl(visual.code, {
      language: visual.language,
      caption: visual.caption,
      showLineNumbers: visual.showLineNumbers ?? true,
    });
  }
  return null;
}
