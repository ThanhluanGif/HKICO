import { ExamPaper, Question } from '../types/exam';
import { EXAMS_PART_1 } from './exams_part1';
import { EXAMS_PART_2 } from './exams_part2';
import { EXAMS_PART_3 } from './exams_part3';

export const ALL_EXAMS: ExamPaper[] = [
  ...EXAMS_PART_1,
  ...EXAMS_PART_2,
  ...EXAMS_PART_3,
];

export const ALL_QUESTIONS_MAP: Map<string, Question> = new Map(
  ALL_EXAMS.flatMap((exam) => exam.questions.map((q) => [q.id, q]))
);

export function getExamById(id: number): ExamPaper | undefined {
  return ALL_EXAMS.find((e) => e.id === id);
}
