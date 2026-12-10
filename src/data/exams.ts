import { CourseSubject, ExamPaper, Question } from '../types/exam';
import { EXAMS_PART_1 } from './exams_part1';
import { EXAMS_PART_2 } from './exams_part2';
import { EXAMS_PART_3 } from './exams_part3';
import { BLOCKLY_PRACTICE_EXAMS } from './blocklyExams_practice';
import { BLOCKLY_VOL3_EXAMS } from './blocklyExams_vol3';
import { SCRATCH_EXAMS_PART_1 } from './scratchExams_part1';
import { SCRATCH_EXAMS_PART_2 } from './scratchExams_part2';
import { SCRATCH_EXAMS_PART_3 } from './scratchExams_part3';
import { SCRATCH_INTL_EXAMS } from './scratchExams_intl';
import { PYTHON_EXAMS_PART_1 } from './pythonExams_part1';
import { PYTHON_EXAMS_PART_2 } from './pythonExams_part2';
import { PYTHON_EXAMS_PART_3 } from './pythonExams_part3';

export const BLOCKLY_EXAMS: ExamPaper[] = [
  ...EXAMS_PART_1,
  ...EXAMS_PART_2,
  ...EXAMS_PART_3,
  ...BLOCKLY_PRACTICE_EXAMS,
  ...BLOCKLY_VOL3_EXAMS,
];

export const SCRATCH_EXAMS: ExamPaper[] = [
  ...SCRATCH_EXAMS_PART_1,
  ...SCRATCH_EXAMS_PART_2,
  ...SCRATCH_EXAMS_PART_3,
  ...SCRATCH_INTL_EXAMS,
];

export const PYTHON_EXAMS: ExamPaper[] = [
  ...PYTHON_EXAMS_PART_1,
  ...PYTHON_EXAMS_PART_2,
  ...PYTHON_EXAMS_PART_3,
];

export const ALL_EXAMS: ExamPaper[] = [
  ...SCRATCH_EXAMS,
  ...BLOCKLY_EXAMS,
  ...PYTHON_EXAMS,
];

export const ALL_QUESTIONS_MAP: Map<string, Question> = new Map(
  ALL_EXAMS.flatMap((exam) => exam.questions.map((q) => [q.id, q]))
);

export function getExamById(id: number): ExamPaper | undefined {
  return ALL_EXAMS.find((e) => e.id === id);
}

export function getExamsBySubject(subject: CourseSubject): ExamPaper[] {
  return ALL_EXAMS.filter((exam) => exam.subject === subject);
}

export function getExamSubject(examId: number): CourseSubject {
  return getExamById(examId)?.subject ?? 'blockly';
}

