import type { CourseSubject, Question } from '../types/exam';
import type { UnifiedCurriculumChapter } from '../data/curriculumLibrary';
import { getHkicoGroupBySubject } from './knowledgeGraph';
import { HKICO_GROUP_THEMES } from './hkicoTheme';
import { getTopicLabelForSubject } from '../types/exam';

export type LessonSlideKind =
  | 'cover'
  | 'concepts'
  | 'visual_example'
  | 'pitfalls'
  | 'interactive_quiz'
  | 'summary';

export interface LessonSlideBase {
  id: string;
  index: number;
  kind: LessonSlideKind;
  badge: string;
  title: string;
  subtitle?: string;
  /** Ghi chú sư phạm hiển thị khi bật chế độ Giảng dạy trên lớp */
  teacherNote: string;
}

export interface CoverSlide extends LessonSlideBase {
  kind: 'cover';
  englishTitle: string;
  summary: string;
  pageRange: string;
  estimatedMinutes: number;
  topicLabels: string[];
  outcomes: string[];
}

export interface ConceptsSlide extends LessonSlideBase {
  kind: 'concepts';
  takeaways: Array<{
    step: number;
    text: string;
  }>;
}

export interface VisualExampleSlide extends LessonSlideBase {
  kind: 'visual_example';
  figureTitle: string;
  caption: string;
  imageUrl: string;
  pdfPage: number;
  stepBullets: string[];
}

export interface PitfallsSlide extends LessonSlideBase {
  kind: 'pitfalls';
  pitfalls: Array<{
    questionRef: string;
    mistake: string;
    fixTip: string;
  }>;
}

export interface InteractiveQuizSlide extends LessonSlideBase {
  kind: 'interactive_quiz';
  question: Question;
  quizOrder: number;
  quizTotal: number;
}

export interface SummarySlide extends LessonSlideBase {
  kind: 'summary';
  recapPoints: string[];
  practiceQuestionCount: number;
  chapterId: string;
}

export type LessonSlide =
  | CoverSlide
  | ConceptsSlide
  | VisualExampleSlide
  | PitfallsSlide
  | InteractiveQuizSlide
  | SummarySlide;

export interface ChapterLessonDeck {
  chapterId: string;
  chapterNumber: number;
  subject: CourseSubject;
  groupLabel: string;
  languageLabel: string;
  title: string;
  englishTitle: string;
  estimatedMinutes: number;
  slides: LessonSlide[];
  quizCount: number;
  visualCount: number;
}

export interface LessonProgressRecord {
  completedChapterIds: string[];
  quizScores: Record<string, { correct: number; total: number; updatedAt: string }>;
}

const STORAGE_KEY_PREFIX = 'hkico_lesson_progress_v1_';

export function getLessonProgressStorageKey(userScope: string): string {
  const clean = userScope.trim() || 'guest';
  return `${STORAGE_KEY_PREFIX}${clean}`;
}

export function loadLessonProgress(userScope: string): LessonProgressRecord {
  try {
    const raw = localStorage.getItem(getLessonProgressStorageKey(userScope));
    if (!raw) return { completedChapterIds: [], quizScores: {} };
    const parsed = JSON.parse(raw) as Partial<LessonProgressRecord>;
    return {
      completedChapterIds: Array.isArray(parsed.completedChapterIds)
        ? parsed.completedChapterIds.filter((x): x is string => typeof x === 'string')
        : [],
      quizScores:
        parsed.quizScores && typeof parsed.quizScores === 'object'
          ? parsed.quizScores
          : {},
    };
  } catch {
    return { completedChapterIds: [], quizScores: {} };
  }
}

export function saveLessonProgress(
  userScope: string,
  record: LessonProgressRecord
): void {
  try {
    localStorage.setItem(
      getLessonProgressStorageKey(userScope),
      JSON.stringify(record)
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function buildTeacherNoteForFigure(
  subject: CourseSubject,
  title: string,
  caption: string
): string {
  if (subject === 'scratch') {
    return `Cho học sinh đọc to từng khối từ trên xuống dưới trong "${title}", sau đó hỏi cả lớp đoán nhân vật sẽ di chuyển/nói gì trước khi chốt: ${caption}`;
  }
  if (subject === 'python') {
    return `Cho học sinh lần vết giá trị từng biến theo từng dòng code trong "${title}" trước khi bấm chạy nhẩm; lưu ý: ${caption}`;
  }
  return `Mời 1 học sinh lên đọc lần lượt từng khối Blockly trong "${title}" và chỉ rõ giá trị biến thay đổi ra sao (${caption}).`;
}

/**
 * Tự động chuyển hóa 1 chương giáo trình thật (tài liệu PDF + hình cắt chuẩn + câu hỏi chương)
 * thành 1 bộ Bài giảng & Slide tương tác dùng được cho cả Học sinh tự học và Giáo viên trình chiếu.
 */
export function buildLessonDeckForChapter(
  chapter: UnifiedCurriculumChapter,
  chapterQuestions: Question[]
): ChapterLessonDeck {
  const group = getHkicoGroupBySubject(chapter.subject);
  const theme = HKICO_GROUP_THEMES[group];
  const topicLabels = chapter.topics.map((t) =>
    getTopicLabelForSubject(t, chapter.subject)
  );

  // Chọn tối đa 3 hình minh họa sắc nét nhất (hoặc tối đa 4 nếu chương dài) để giữ bài giảng 10-15 phút gọn gàng
  const selectedFigures = chapter.figures.slice(0, 4);
  // Chọn tối đa 2 câu hỏi thực hành đại diện để nhúng làm Mini-Quiz trực tiếp trong slide
  const quizQuestions = chapterQuestions.slice(0, 2);

  // Gom các bẫy lỗi phổ biến từ câu hỏi của chương
  const pitfalls = chapterQuestions
    .filter((q) => q.commonMistakeVi && q.commonMistakeVi.trim().length > 8)
    .slice(0, 3)
    .map((q, idx) => ({
      questionRef: `Tình huống #${idx + 1}`,
      mistake: q.commonMistakeVi.trim(),
      fixTip: q.explanationVi.trim(),
    }));

  const slides: LessonSlide[] = [];
  let slideIdx = 1;

  // Slide 1: Cover & Learning Objectives
  const estimatedMinutes = Math.max(
    8,
    Math.min(18, 4 + selectedFigures.length * 2 + quizQuestions.length * 2)
  );
  slides.push({
    id: `${chapter.id}-cover`,
    index: slideIdx++,
    kind: 'cover',
    badge: `Bài ${chapter.number} · ${theme.groupLabel} (${theme.languageLabel})`,
    title: chapter.title,
    subtitle: chapter.englishTitle,
    englishTitle: chapter.englishTitle,
    summary: chapter.summary,
    pageRange: chapter.pageRange,
    estimatedMinutes,
    topicLabels,
    outcomes: chapter.keyTakeaways.slice(0, 3),
    teacherNote: `Mở đầu 2 phút: giới thiệu chủ đề "${chapter.title}" và hỏi học sinh xem các bạn đã từng gặp dạng bài ${topicLabels[0] ?? 'này'} trong đề thi thử chưa.`,
  });

  // Slide 2: Core Concepts & Golden Rules
  slides.push({
    id: `${chapter.id}-concepts`,
    index: slideIdx++,
    kind: 'concepts',
    badge: 'Kiến thức trọng tâm',
    title: 'Quy tắc vàng cần nhớ trong bài',
    subtitle: `${chapter.keyTakeaways.length} nguyên tắc cốt lõi để giải nhanh và không nhầm bẫy HKICO`,
    takeaways: chapter.keyTakeaways.map((text, idx) => ({
      step: idx + 1,
      text,
    })),
    teacherNote:
      'Đi chậm từng quy tắc một; sau mỗi quy tắc yêu cầu học sinh tự lấy 1 ví dụ ngắn với con số nhỏ (ví dụ 2, 3, 5) để kiểm tra độ hiểu.',
  });

  // Slides 3..K: Visual Examples from Real Curriculum Figures
  selectedFigures.forEach((fig, idx) => {
    const relatedTakeaway =
      chapter.keyTakeaways[idx % Math.max(1, chapter.keyTakeaways.length)] ??
      chapter.summary;
    slides.push({
      id: `${chapter.id}-fig-${fig.id}`,
      index: slideIdx++,
      kind: 'visual_example',
      badge: `Minh họa ${idx + 1}/${selectedFigures.length} · Trang ${fig.pdfPage}`,
      title: fig.title,
      subtitle: 'Quan sát kỹ cấu trúc khối lệnh / mã nguồn từ tài liệu chuẩn HKICO',
      figureTitle: fig.title,
      caption: fig.caption,
      imageUrl: fig.imageUrl,
      pdfPage: fig.pdfPage,
      stepBullets: [
        `Điểm mấu chốt: ${fig.caption}`,
        `Liên hệ quy tắc: ${relatedTakeaway}`,
        'Mẹo đọc đề: Đọc từ trên xuống dưới, ghi nháp giá trị biến sau từng bước để không tính nhẩm nhầm.',
      ],
      teacherNote: buildTeacherNoteForFigure(
        chapter.subject,
        fig.title,
        fig.caption
      ),
    });
  });

  // Slide K+1: Common HKICO Pitfalls
  if (pitfalls.length > 0) {
    slides.push({
      id: `${chapter.id}-pitfalls`,
      index: slideIdx++,
      kind: 'pitfalls',
      badge: 'Né bẫy đề thi HKICO',
      title: 'Những lỗi sai học sinh hay mắc nhất',
      subtitle: 'Hiểu rõ bẫy để giữ trọn điểm khi thi thật',
      pitfalls,
      teacherNote:
        'Hỏi học sinh trước: "Nếu làm vội thì câu này dễ chọn nhầm đáp án nào?" rồi mới chiếu phần cách tránh bẫy.',
    });
  }

  // Slides K+2..K+3: Embedded Interactive Mini-Quiz Slides
  quizQuestions.forEach((q, idx) => {
    slides.push({
      id: `${chapter.id}-quiz-${q.id}`,
      index: slideIdx++,
      kind: 'interactive_quiz',
      badge: `Kiểm tra nhanh ${idx + 1}/${quizQuestions.length}`,
      title: `Thực hành ngay · Câu hỏi mẫu #${idx + 1}`,
      subtitle:
        'Học sinh bấm chọn đáp án trực tiếp · Giáo viên dùng nút Hiện đáp án khi giảng lớp',
      question: q,
      quizOrder: idx + 1,
      quizTotal: quizQuestions.length,
      teacherNote: `Cho học sinh 45–60 giây tự nháp đáp án trên giấy/bảng con trước khi bấm "Hiện đáp án". Đáp án đúng: ${q.correctAnswer}.`,
    });
  });

  // Final Slide: Recap & Next Action
  slides.push({
    id: `${chapter.id}-summary`,
    index: slideIdx++,
    kind: 'summary',
    badge: 'Tổng kết bài học',
    title: `Hoàn thành: ${chapter.title}`,
    subtitle: 'Chốt kiến thức và bắt tay luyện bộ câu hỏi thực chiến ngay',
    recapPoints: chapter.keyTakeaways.slice(0, 3),
    practiceQuestionCount: chapterQuestions.length,
    chapterId: chapter.id,
    teacherNote:
      'Giao ngay bộ câu hỏi thực hành của chương này làm bài tập về nhà (5–10 phút) để củng cố trí nhớ ngay trong ngày.',
  });

  return {
    chapterId: chapter.id,
    chapterNumber: chapter.number,
    subject: chapter.subject,
    groupLabel: theme.groupLabel,
    languageLabel: theme.languageLabel,
    title: chapter.title,
    englishTitle: chapter.englishTitle,
    estimatedMinutes,
    slides,
    quizCount: quizQuestions.length,
    visualCount: selectedFigures.length,
  };
}
