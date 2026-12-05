import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALL_EXAMS } from '../data/exams';
import { EXAM_FIGURE_MANIFEST } from '../data/examFigureManifest';
import { SUBJECT_CURRICULUM_BUNDLES } from '../data/curriculumLibrary';
import {
  BLOCKLY_CURRICULUM_CHAPTERS,
  BLOCKLY_CURRICULUM_QUESTIONS,
} from '../data/blocklyCurriculum';
import { renderQuestionVisualToAuthenticImageUrl } from './authenticBlockImageRenderer';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');

function collectImageStrings(value: unknown, out: string[], depth = 0): void {
  if (!value || depth > 8) return;
  if (typeof value === 'string') {
    if (value.startsWith('/assets/')) {
      out.push(value);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectImageStrings(item, out, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    for (const v of Object.values(value)) collectImageStrings(v, out, depth + 1);
  }
}

test('visualAssets.ts references existing bundled assets and public brand logo', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/utils/visualAssets.ts'), 'utf8');
  const importMatches = [...src.matchAll(/from\s+'(\.\.[^']+\.(?:png|jpe?g|svg|webp))'/gi)].map(
    (m) => m[1]
  );
  assert.ok(importMatches.length >= 8, 'Expected visualAssets static asset imports');

  for (const rel of importMatches) {
    const resolved = path.resolve(ROOT, 'src/utils', rel);
    assert.ok(fs.existsSync(resolved), `Missing static asset: ${rel}`);
    assert.ok(fs.statSync(resolved).size > 0, `Empty static asset: ${rel}`);
  }

  const publicMatches = [...src.matchAll(/'(\/assets\/[^']+)'/g)].map((m) => m[1]);
  assert.ok(publicMatches.length >= 1, 'Expected brandLogo public asset path');
  for (const urlPath of publicMatches) {
    const fp = path.join(PUBLIC_DIR, urlPath);
    assert.ok(fs.existsSync(fp), `Missing public asset: ${urlPath}`);
    assert.ok(fs.statSync(fp).size > 0, `Empty public asset: ${urlPath}`);
  }
});

test('all exam, curriculum, and manifest /assets/ paths exist on disk', () => {
  const paths: string[] = [];
  collectImageStrings(ALL_EXAMS, paths);
  collectImageStrings(EXAM_FIGURE_MANIFEST, paths);
  collectImageStrings(SUBJECT_CURRICULUM_BUNDLES, paths);
  collectImageStrings(BLOCKLY_CURRICULUM_CHAPTERS, paths);
  collectImageStrings(BLOCKLY_CURRICULUM_QUESTIONS, paths);

  const uniquePaths = Array.from(new Set(paths));
  assert.ok(uniquePaths.length > 500, `Expected > 500 asset paths, got ${uniquePaths.length}`);

  for (const urlPath of uniquePaths) {
    const clean = urlPath.split('?')[0].split('#')[0];
    const fp = path.join(PUBLIC_DIR, clean);
    assert.ok(fs.existsSync(fp), `Missing asset on disk: ${urlPath}`);
    assert.ok(fs.statSync(fp).size > 0, `Zero-byte asset on disk: ${urlPath}`);
  }
});

test('StudentAvatar catalog uses verified cat asset URL, local assets, and full fallback SVG coverage', () => {
  const avatarSrc = fs.readFileSync(path.join(ROOT, 'src/components/StudentAvatar.tsx'), 'utf8');
  assert.equal(
    avatarSrc.includes('Cat%20face/3D/cat_face_3d.png'),
    false,
    'Broken 403 Cat%20face URL must stay removed'
  );
  assert.ok(
    avatarSrc.includes('/Cat/3D/cat_3d.png'),
    'Expected verified /Cat/3D/cat_3d.png URL for cat avatar'
  );
  assert.ok(
    avatarSrc.includes('StandardPortraitSvg'),
    'Expected StandardPortraitSvg full-color fallback portraits for CDN avatars'
  );

  const localAvatarPaths = [...avatarSrc.matchAll(/modelUrl:\s*'(\/assets\/[^']+)'/g)].map((m) => m[1]);
  assert.ok(localAvatarPaths.length >= 2, 'Expected local /assets/avatars entries');
  for (const p of localAvatarPaths) {
    const fp = path.join(PUBLIC_DIR, p);
    assert.ok(fs.existsSync(fp), `Missing local avatar asset: ${p}`);
  }
});

test('all question SVG block/code renders produce well-formed data:image/svg+xml URLs', () => {
  let renderedCount = 0;
  for (const ex of ALL_EXAMS) {
    for (const q of ex.questions) {
      if (!q.visual) continue;
      const dataUrl = renderQuestionVisualToAuthenticImageUrl(q.visual);
      if (!dataUrl) continue;
      renderedCount++;
      assert.ok(
        dataUrl.startsWith('data:image/svg+xml;charset=utf-8,'),
        `Unexpected SVG URL format in ${ex.id} Q${q.number}`
      );
      const svg = decodeURIComponent(dataUrl.slice('data:image/svg+xml;charset=utf-8,'.length));
      assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), `Invalid SVG envelope in ${ex.id} Q${q.number}`);
    }
  }
  assert.ok(renderedCount > 300, `Expected > 300 SVG visual renders, got ${renderedCount}`);
});
