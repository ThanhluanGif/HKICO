import fs from 'node:fs';
import path from 'node:path';
import { ALL_EXAMS } from '../src/data/exams';
import {
  KNOWLEDGE_GRAPH_EDGES,
  KNOWLEDGE_GRAPH_SKILLS,
} from '../src/data/knowledgeGraphSeed';
import {
  generateQuestionSkillDraftReport,
  validateKnowledgeGraph,
} from '../src/utils/knowledgeGraph';

const OUTPUT_DIR = path.resolve(process.cwd(), 'data-drafts');

/**
 * Bảo vệ chống CSV/Excel Formula Injection:
 * Nếu chuỗi bắt đầu bằng =, +, -, @, \t hoặc \r thì thêm dấu nháy đơn ở đầu.
 */
function sanitizeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const formulaGuarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = formulaGuarded.replace(/"/g, '""');
  return `"${escaped}"`;
}

function main() {
  const validation = validateKnowledgeGraph(
    KNOWLEDGE_GRAPH_SKILLS,
    KNOWLEDGE_GRAPH_EDGES
  );
  if (!validation.valid) {
    console.error('❌ Knowledge Graph không hợp lệ:');
    for (const err of validation.errors) {
      console.error('  -', err);
    }
    process.exit(1);
  }

  const report = generateQuestionSkillDraftReport(ALL_EXAMS);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // 1. Xuất JSON đầy đủ (gồm catalog skills + edges + 692 bản ghi nháp)
  const jsonPath = path.join(OUTPUT_DIR, 'question_skill_tags_draft.json');
  fs.writeFileSync(
    jsonPath,
    JSON.stringify(
      {
        ...report,
        skillsCatalog: KNOWLEDGE_GRAPH_SKILLS,
        skillEdgesCatalog: KNOWLEDGE_GRAPH_EDGES,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  // 2. Xuất CSV (UTF-8 BOM) để chủ dự án mở nhanh bằng Excel / Google Sheets rà soát
  const csvPath = path.join(OUTPUT_DIR, 'question_skill_tags_draft.csv');
  const csvHeaders = [
    'questionId',
    'examId',
    'examTitle',
    'subject',
    'group',
    'topic',
    'difficulty_1_5',
    'legacyDifficulty',
    'skillIds',
    'confidence',
    'reason',
    'approved',
  ];
  const csvLines = [
    csvHeaders.join(','),
    ...report.items.map((item) =>
      [
        item.questionId,
        item.examId,
        item.examTitle,
        item.subject,
        item.group,
        item.topic,
        item.difficulty,
        item.legacyDifficulty,
        item.skillIds.join('|'),
        item.confidence,
        item.reason,
        item.approved ? 'TRUE' : 'FALSE',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    ),
  ];
  fs.writeFileSync(csvPath, '\uFEFF' + csvLines.join('\n') + '\n', 'utf8');

  // 3. Xuất hướng dẫn rà soát nhanh
  const readmePath = path.join(OUTPUT_DIR, 'README.md');
  const readmeContent = `# Bản nháp gắn thẻ Mạng lưới Kiến thức (692 câu HKICO)

> **Trạng thái:** \`draft_pending_review\` — **CHƯA ghi đè vào dữ liệu đề thi chính (\`src/data/*Exams*.ts\`)**.

## Thống kê bản nháp vừa sinh
- Tổng đề: **${report.sourceBankTotals.exams}** đề · Tổng câu hỏi: **${report.sourceBankTotals.questions}** câu
- Số kỹ năng (\`skills\`): **${report.skillsCount}** kỹ năng (phủ **${report.summary.skillsCoveredCount}/${report.summary.totalSkillsCount}** kỹ năng trong ngân hàng đề)
- Số cạnh liên kết (\`skill_edges\`): **${report.edgesCount}** cạnh (\`prerequisite\`, \`reinforces\`, \`extends\`, \`sibling\`)
- Phân bố nhóm HKICO 2026:
  - Nhóm A (Lớp 2–4, Scratch): **${report.summary.byGroup.A}** câu
  - Nhóm B (Lớp 5–7, Blockly): **${report.summary.byGroup.B}** câu
  - Nhóm C (Lớp 8–12, Python): **${report.summary.byGroup.C}** câu
- Phân bố độ khó (1–5):
  - Mức 1: **${report.summary.byDifficulty[1]}** · Mức 2: **${report.summary.byDifficulty[2]}** · Mức 3: **${report.summary.byDifficulty[3]}** · Mức 4: **${report.summary.byDifficulty[4]}** · Mức 5: **${report.summary.byDifficulty[5]}**
- Mức độ tin cậy tự động:
  - \`high\`: **${report.summary.byConfidence.high}** · \`medium\`: **${report.summary.byConfidence.medium}** · \`review\` (ưu tiên kiểm tra trước): **${report.summary.byConfidence.review}**

## Cách chủ dự án duyệt bản nháp
1. Mở [question_skill_tags_draft.csv](./question_skill_tags_draft.csv) bằng Excel / Google Sheets (hoặc xem [question_skill_tags_draft.json](./question_skill_tags_draft.json)).
2. Lọc cột \`confidence = review\` trước để kiểm tra và chỉnh lại \`skillIds\` hoặc \`difficulty_1_5\` nếu cần.
3. Đánh dấu \`approved = TRUE\` cho các câu đã duyệt.
4. Sau khi chủ dự án xác nhận duyệt bản nháp, bước hợp nhất dữ liệu chính thức sẽ đọc từ file đã duyệt (không tự ý ghi đè trước khi có xác nhận).

## Sinh lại bản nháp
\`\`\`bash
npm run draft:skills
\`\`\`
`;
  fs.writeFileSync(readmePath, readmeContent, 'utf8');

  console.log(
    `✅ Đã xuất bản nháp gắn thẻ cho ${report.sourceBankTotals.questions}/${report.sourceBankTotals.questions} câu hỏi:`
  );
  console.log(`   - ${path.relative(process.cwd(), jsonPath)}`);
  console.log(`   - ${path.relative(process.cwd(), csvPath)}`);
  console.log(`   - ${path.relative(process.cwd(), readmePath)}`);
  console.log(
    `   - Nhóm: A=${report.summary.byGroup.A}, B=${report.summary.byGroup.B}, C=${report.summary.byGroup.C}`
  );
  console.log(
    `   - Độ khó 1..5: ${JSON.stringify(report.summary.byDifficulty)}`
  );
  console.log(
    `   - Tin cậy: high=${report.summary.byConfidence.high}, medium=${report.summary.byConfidence.medium}, review=${report.summary.byConfidence.review}`
  );
  console.log(
    `   - Phủ kỹ năng: ${report.summary.skillsCoveredCount}/${report.summary.totalSkillsCount} skills, ${report.edgesCount} edges`
  );
}

main();
