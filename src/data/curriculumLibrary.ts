import {
  BLOCKLY_CURRICULUM_CHAPTERS,
  BLOCKLY_CURRICULUM_EXAM_ID,
  BLOCKLY_CURRICULUM_PDF_URL,
  BLOCKLY_CURRICULUM_QUESTION_META,
  BLOCKLY_CURRICULUM_QUESTIONS,
  BLOCKLY_GENERATED_EXAM_ID,
  CurriculumFigureNote,
} from './blocklyCurriculum';
import { EXAM_FIGURE_MANIFEST } from './examFigureManifest';
import { PYTHON_EXAMS, SCRATCH_EXAMS } from './exams';
import { CourseSubject, Question, TopicCategory } from '../types/exam';

export const SCRATCH_CURRICULUM_EXAM_ID = 191;
export const SCRATCH_GENERATED_EXAM_ID = 192;
export const PYTHON_CURRICULUM_EXAM_ID = 291;
export const PYTHON_GENERATED_EXAM_ID = 292;

export interface SubjectStudyPdfLink {
  label: string;
  url: string;
  badge: string;
}

export interface UnifiedCurriculumChapter {
  id: string;
  subject: CourseSubject;
  number: number;
  title: string;
  englishTitle: string;
  pageRange: string;
  pdfUrl: string;
  pdfStartPage: number;
  summary: string;
  topics: TopicCategory[];
  keyTakeaways: string[];
  figures: CurriculumFigureNote[];
}

export interface SubjectCurriculumBundle {
  subject: CourseSubject;
  headline: string;
  subtitle: string;
  studyPdfs: SubjectStudyPdfLink[];
  chapters: UnifiedCurriculumChapter[];
  curriculumExamId: number;
  generatedExamId: number;
  /** Extra curriculum-only questions (with real PDF images) */
  extraQuestions: Question[];
  /** Map from chapterId -> real image-backed Question list for 1-click chapter drill */
  chapterQuestionsMap: Record<string, Question[]>;
}

const SC_FIG = (name: string) => `/assets/curriculum-figures/scratch/${name}`;
const PY_FIG = (name: string) => `/assets/exam-figures/python/${name}`;

/**
 * 8 brand-new authentic Scratch 3.0 HKICO International questions built strictly
 * from the crisp screenshots extracted from "Scratch - HKICO Quốc Tế 1 & 2".
 */
export const SCRATCH_CURRICULUM_QUESTIONS: Question[] = [
  {
    id: 'sc-cur-01',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 1,
    topic: 'blockly_core',
    difficulty: 'basic',
    prompt:
      'Quan sát 4 cụm khối Scratch trong hình. Sau khi bấm Cờ xanh, người dùng nhấn phím [b] rồi nhấn phím [c]. Tọa độ (x, y) cuối cùng của nhân vật (hướng mặc định sang phải 90°) là bao nhiêu?',
    figureUrls: [SC_FIG('s1_p2_09.png')],
    options: [
      { letter: 'A', text: 'x = -40, y = 10' },
      { letter: 'B', text: 'x = -60, y = 10' },
      { letter: 'C', text: 'x = 180, y = 60' },
      { letter: 'D', text: 'x = -80, y = 70' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Bấm Cờ xanh đặt nhân vật ở (-60, 40). Nhấn phím [b] thực hiện change y by -30 → y = 40 - 30 = 10. Nhấn phím [c] thực hiện move 20 steps theo hướng 90° (sang phải) → x = -60 + 20 = -40. Vậy tọa độ cuối là (-40, 10).',
    commonMistakeVi: 'Nhầm lẫn giữa phím [a] (glide tới 180, 90) hoặc quên cộng bước di chuyển vào x.',
  },
  {
    id: 'sc-cur-02',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 2,
    topic: 'variables',
    difficulty: 'basic',
    prompt:
      'Quan sát đoạn lệnh Scratch trong hình. Khi bấm Cờ xanh, nhân vật sẽ nói (say) giá trị nào?',
    figureUrls: [SC_FIG('s1_p6_21.png')],
    options: [
      { letter: 'A', text: '5' },
      { letter: 'B', text: '6' },
      { letter: 'C', text: '11' },
      { letter: 'D', text: '30' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Biến [number of days] được đặt bằng 6, sau đó tăng thêm 5 (change by 5) → 6 + 5 = 11. Khối say nói 11.',
    commonMistakeVi: 'Nhầm change by 5 thành set to 5 nên chọn đáp án 5.',
  },
  {
    id: 'sc-cur-03',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 3,
    topic: 'variables',
    difficulty: 'basic',
    prompt:
      'Quan sát đoạn lệnh Scratch trong hình. Sau khi bấm Cờ xanh, nhân vật sẽ nói giá trị nào?',
    figureUrls: [SC_FIG('s1_p6_22.png')],
    options: [
      { letter: 'A', text: '-10' },
      { letter: 'B', text: '4' },
      { letter: 'C', text: '14' },
      { letter: 'D', text: '24' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối set đặt [number of days] = 14. Khối change by -10 cộng thêm -10 (tức trừ 10) → 14 + (-10) = 4.',
    commonMistakeVi: 'Quên dấu trừ và cộng 14 + 10 = 24, hoặc tưởng set to -10.',
  },
  {
    id: 'sc-cur-04',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 4,
    topic: 'loops',
    difficulty: 'basic',
    prompt:
      'Quan sát chương trình Scratch dùng vòng lặp repeat trong hình. Khi bấm Cờ xanh, nhân vật nói ra số nào?',
    figureUrls: [SC_FIG('s1_p7_23.png')],
    options: [
      { letter: 'A', text: '6' },
      { letter: 'B', text: '8' },
      { letter: 'C', text: '9' },
      { letter: 'D', text: '12' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Ban đầu number of days = 3. Vòng lặp repeat 2 thực hiện change by 3 hai lần: 3 → 6 → 9. Cuối cùng say 9.',
    commonMistakeVi: 'Bỏ qua giá trị khởi tạo 3 và chỉ lấy 2 × 3 = 6.',
  },
  {
    id: 'sc-cur-05',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 5,
    topic: 'logic',
    difficulty: 'intermediate',
    prompt:
      'Quan sát đoạn lệnh rẽ nhánh if-else kết hợp kiểm tra chuỗi trong hình. Khi bấm Cờ xanh, nhân vật sẽ nói giá trị nào?',
    figureUrls: [SC_FIG('s2_p6_21.png')],
    options: [
      { letter: 'A', text: '0' },
      { letter: 'B', text: '5' },
      { letter: 'C', text: '6' },
      { letter: 'D', text: '9' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Điều kiện <apple contains b?> là SAI (false) vì từ "apple" không chứa chữ "b". Do đó chương trình bỏ qua nhánh if và chạy nhánh else: đặt number of days = 5 → say 5.',
    commonMistakeVi: 'Không kiểm tra kỹ điều kiện contains nên tính theo nhánh if (3 + 2×3 = 9).',
  },
  {
    id: 'sc-cur-06',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 6,
    topic: 'logic',
    difficulty: 'intermediate',
    prompt:
      'Quan sát chương trình Scratch trong hình. Khi bấm Cờ xanh, kết quả nhân vật nói ra là bao nhiêu?',
    figureUrls: [SC_FIG('s2_p6_22.png')],
    options: [
      { letter: 'A', text: '5' },
      { letter: 'B', text: '6' },
      { letter: 'C', text: '7' },
      { letter: 'D', text: '8' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Từ "bat" có chứa chữ "b" → điều kiện <bat contains b?> là ĐÚNG (true). Nhánh if chạy: đặt number of days = 1, sau đó lặp 6 lần tăng thêm 1 → 1 + 6 = 7. Nhánh else bị bỏ qua → say 7.',
    commonMistakeVi: 'Quên giá trị khởi đầu 1 trong nhánh if nên chọn 6, hoặc tưởng chạy luôn nhánh else.',
  },
  {
    id: 'sc-cur-07',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 7,
    topic: 'loops',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối lặp repeat until trong hình. Nhân vật đang ở vị trí x = 0 và có một vạch màu cam nằm tại x = 50 (hướng mặt sang phải 90°). Khối [move 10 steps] chạy mấy lần thì nhân vật dừng lại?',
    figureUrls: [SC_FIG('s2_p7_24.png')],
    options: [
      { letter: 'A', text: '4 lần' },
      { letter: 'B', text: '5 lần' },
      { letter: 'C', text: '10 lần' },
      { letter: 'D', text: 'Chạy mãi mãi không dừng' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Vòng lặp repeat until <touching color orange?> lặp lại cho tới khi chạm màu cam. Từ x = 0 tới x = 50, mỗi lần tiến 10 bước: 10 → 20 → 30 → 40 → 50 (chạm màu cam ở bước thứ 5) → dừng sau 5 lần.',
    commonMistakeVi: 'Hiểu nhầm repeat until là "lặp KHI đang chạm màu cam" nên chọn 0 lần.',
  },
  {
    id: 'sc-cur-08',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 8,
    topic: 'colour_turtle',
    difficulty: 'advanced',
    prompt:
      'Quan sát 2 khối chuyển động trong hình (move 1 steps, turn ↻ 1 degrees). Nếu đặt 2 khối này vào trong vòng lặp repeat 360 khi đã hạ bút (pen down), nhân vật sẽ vẽ ra hình gì?',
    figureUrls: [SC_FIG('s2_p8_25.png')],
    options: [
      { letter: 'A', text: 'Một đoạn thẳng dài 360 bước' },
      { letter: 'B', text: 'Một hình vuông' },
      { letter: 'C', text: 'Một hình tròn khép kín' },
      { letter: 'D', text: 'Một nửa hình tròn (cung 180°)' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Tổng góc quay là 360 × 1° = 360° (đúng 1 vòng tròn khép kín), với mỗi bước đi rất nhỏ (1 step) tạo thành một đường tròn mượt.',
    commonMistakeVi: 'Nhầm 360 bước là độ dài đoạn thẳng mà quên lệnh turn 1 degrees xoay dần hướng đi.',
  },
  {
    id: 'sc-curr-9',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 9,
    topic: 'math',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối lệnh say trong tài liệu HKICO Quốc Tế 2. Giá trị nào sẽ hiển thị trên màn hình khi khối lệnh chạy?',
    figureUrls: [SC_FIG('s2_p2_05.png')],
    options: [
      { letter: 'A', text: '0' },
      { letter: 'B', text: '2' },
      { letter: 'C', text: 'Infinity' },
      { letter: 'D', text: '10' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Tính từ khối trong cùng ra ngoài: 5 × 4 = 20, tiếp đến 20 - 20 = 0, cuối cùng 10 / 0 trong Scratch trả về Infinity (vô cực).',
    commonMistakeVi: 'Tính sai thứ tự lồng khối ((10 / 20) - 5) * 4 hoặc nghĩ phép chia cho 0 báo kết quả 0.',
  },
  {
    id: 'sc-curr-10',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 10,
    topic: 'logic',
    difficulty: 'basic',
    prompt:
      'Quan sát đoạn lệnh Hỏi – Đáp (ask & if-else) trong ảnh thật HKICO Quốc Tế 2. Nếu người dùng nhập câu trả lời là 25 rồi nhấn Enter, nhân vật sẽ nói gì?',
    figureUrls: [SC_FIG('s2_p4_12.jpg')],
    options: [
      { letter: 'A', text: 'Correct!' },
      { letter: 'B', text: 'Incorrect!' },
      { letter: 'C', text: '26' },
      { letter: 'D', text: 'Không nói gì cả' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối điều kiện kiểm tra answer = 26. Vì người dùng nhập 25 nên điều kiện sai, chương trình đi vào nhánh else và nói "Incorrect!" trong 2 giây.',
    commonMistakeVi: 'Tưởng 12 + 14 = 25 nên chọn nhầm nhánh if "Correct!".',
  },
  {
    id: 'sc-curr-11',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 11,
    topic: 'text',
    difficulty: 'basic',
    prompt:
      'Quan sát khối xử lý chuỗi trong ảnh thật HKICO Quốc Tế 2 (letter 3 of ap#ple). Kết quả trả về của khối này là gì?',
    figureUrls: [SC_FIG('s2_p4_14.jpg')],
    options: [
      { letter: 'A', text: 'p' },
      { letter: 'B', text: '#' },
      { letter: 'C', text: 'l' },
      { letter: 'D', text: 'a' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Trong Scratch, chỉ số ký tự bắt đầu từ 1 và mọi ký tự đặc biệt đều được tính: vị trí 1 là a, 2 là p, vị trí 3 là #.',
    commonMistakeVi: 'Đếm từ chỉ số 0 như Python (nhầm ra ký tự p) hoặc bỏ qua ký tự #.',
  },
  {
    id: 'sc-curr-12',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 12,
    topic: 'text',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối chuỗi lồng nhau trong ảnh thật HKICO Quốc Tế 2: letter (length of apple) of apple. Giá trị khối trả về là ký tự nào?',
    figureUrls: [SC_FIG('s2_p5_16.jpg')],
    options: [
      { letter: 'A', text: 'a' },
      { letter: 'B', text: 'l' },
      { letter: 'C', text: 'e' },
      { letter: 'D', text: '5' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Khối bên trong length of "apple" = 5. Do đó khối ngoài trở thành letter 5 of "apple", tức ký tự cuối cùng là "e".',
    commonMistakeVi: 'Chọn nhầm độ dài 5 thay vì ký tự thứ 5 của từ "apple".',
  },
  {
    id: 'sc-curr-13',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 13,
    topic: 'text',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối letter 1 of (length of apple) trong tài liệu HKICO Quốc Tế 2. Giá trị trả về là gì?',
    figureUrls: [SC_FIG('s2_p5_18.jpg')],
    options: [
      { letter: 'A', text: 'a' },
      { letter: 'B', text: 'e' },
      { letter: 'C', text: '5' },
      { letter: 'D', text: '1' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Khối bên trong length of "apple" trả về số 5. Sau đó letter 1 of "5" lấy ký tự đầu tiên là "5".',
    commonMistakeVi: 'Nhìn chữ "apple" ở đầu khối rồi chọn nhầm ký tự đầu tiên "a".',
  },
  {
    id: 'sc-curr-14',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 14,
    topic: 'text',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối điều kiện lục giác <apple5 contains (length of apple)?> trong ảnh thật HKICO Quốc Tế 2. Giá trị chân trị trả về là gì?',
    figureUrls: [SC_FIG('s2_p5_20.jpg')],
    options: [
      { letter: 'A', text: 'true (Đúng)' },
      { letter: 'B', text: 'false (Sai)' },
      { letter: 'C', text: '5' },
      { letter: 'D', text: 'apple' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'length of "apple" cho kết quả là 5. Vì chuỗi "apple5" có chứa ký tự "5" nên khối contains trả về true.',
    commonMistakeVi: 'Tưởng chuỗi "apple5" chỉ chứa chữ "apple" và không khớp với "length of apple".',
  },
  {
    id: 'sc-curr-15',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 15,
    topic: 'loops',
    difficulty: 'basic',
    prompt:
      'Quan sát chương trình repeat until trong ảnh thật HKICO Quốc Tế 2 (khởi tạo x = 0, điều kiện 5 * x = 10). Khi bấm Cờ xanh, nhân vật sẽ nói giá trị nào?',
    figureUrls: [SC_FIG('s2_p7_23.jpg')],
    options: [
      { letter: 'A', text: '1' },
      { letter: 'B', text: '2' },
      { letter: 'C', text: '5' },
      { letter: 'D', text: '10' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Ban đầu x = 0 (5×0 = 0 ≠ 10) -> tăng x lên 1 (5×1 = 5 ≠ 10) -> tăng x lên 2 (5×2 = 10, điều kiện đúng nên dừng). Cuối cùng say x hiển thị 2.',
    commonMistakeVi: 'Nhầm giá trị của biểu thức điều kiện 10 thay vì giá trị của biến x.',
  },
  {
    id: 'sc-curr-16',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 16,
    topic: 'variables',
    difficulty: 'basic',
    prompt:
      'Quan sát hai khối biến số trong tài liệu HKICO Quốc Tế 1 (set score to 0 và change score by 10). Khi muốn CỘNG THÊM 10 điểm vào số điểm hiện tại trong trò chơi, em chọn khối nào?',
    figureUrls: [SC_FIG('s1_p4_16.jpg')],
    options: [
      { letter: 'A', text: 'set [score] to 0' },
      { letter: 'B', text: 'change [score] by 10' },
      { letter: 'C', text: 'Cả hai khối đều tăng thêm 10' },
      { letter: 'D', text: 'Không khối nào tăng điểm được' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối set [score] to 0 đặt lại điểm về 0, còn change [score] by 10 cộng dồn thêm 10 vào giá trị hiện có của biến score.',
    commonMistakeVi: 'Nhầm lẫn chức năng gán lại (set) và thay đổi cộng dồn (change).',
  },
  {
    id: 'sc-curr-17',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 17,
    topic: 'logic',
    difficulty: 'intermediate',
    prompt:
      'Quan sát đoạn lệnh trong tài liệu HKICO Quốc Tế 1 (when green flag clicked -> if touching edge? -> move 10 steps). Tại sao khi nhân vật di chuyển chạm cạnh sân khấu sau đó, biến Click KHÔNG tự cộng thêm lần nữa?',
    figureUrls: [SC_FIG('s1_p4_17.jpg')],
    options: [
      { letter: 'A', text: 'Thiếu khối change Click by 1' },
      { letter: 'B', text: 'Thiếu khối sự kiện mũ (when green flag clicked)' },
      { letter: 'C', text: 'Thiếu vòng lặp (forever hoặc repeat) bao quanh khối if' },
      { letter: 'D', text: 'Thiếu khối cảm biến touching edge?' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Khối if chỉ kiểm tra điều kiện ĐÚNG 1 LẦN ngay lúc bấm Cờ xanh rồi chạy xuống move 10 steps và kết thúc. Muốn kiểm tra liên tục trong suốt ván chơi, phải đặt if inside một vòng lặp forever.',
    commonMistakeVi: 'Nghĩ rằng khối if ở đầu chương trình tự động canh gác mãi mãi mà không cần vòng lặp.',
  },
  {
    id: 'sc-curr-18',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 18,
    topic: 'loops',
    difficulty: 'basic',
    prompt:
      'Quan sát thuật toán đếm ngược trong tài liệu HKICO Quốc Tế 1 (set time to 10 -> repeat until time = 0 [wait 1s, change time by -1] -> stop all). Chương trình này thực hiện điều gì?',
    figureUrls: [SC_FIG('s1_p5_18.jpg')],
    options: [
      { letter: 'A', text: 'Kết thúc trò chơi khi biến time đếm ngược về 0 (hết giờ)' },
      { letter: 'B', text: 'Bắt đầu trò chơi khi biến time bằng 0' },
      { letter: 'C', text: 'Kết thúc ngay lập tức khi time đạt tới 10' },
      { letter: 'D', text: 'Tăng thời gian thêm 1 giây mỗi lần lặp' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Biến time bắt đầu từ 10, mỗi giây giảm 1 cho tới khi time = 0 thì thoát repeat until và chạy khối stop all để dừng toàn bộ chương trình.',
    commonMistakeVi: 'Đọc ngược dấu -1 thành tăng biến time hoặc nhầm thời điểm kết thúc là time = 10.',
  },
  {
    id: 'sc-curr-19',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 19,
    topic: 'logic',
    difficulty: 'basic',
    prompt:
      'Quan sát khối lục giác <touching Cake?> trong vòng lặp repeat until (tài liệu HKICO Quốc Tế 1). Khối điều kiện màu xanh dương này thuộc kiểu biểu thức gì?',
    figureUrls: [SC_FIG('s1_p5_19.jpg')],
    options: [
      { letter: 'A', text: 'Biểu thức logic (Boolean) chỉ nhận giá trị True hoặc False' },
      { letter: 'B', text: 'Biểu thức số học trả về số nguyên' },
      { letter: 'C', text: 'Biểu thức chuỗi ký tự' },
      { letter: 'D', text: 'Biến số toàn cục (Global variable)' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Mọi khối hình lục giác trong Scratch (bao gồm khối cảm biến touching <vật>?) đều là biểu thức Boolean trả về True (đã chạm) hoặc False (chưa chạm).',
    commonMistakeVi: 'Nhầm giữa khối hình lục giác (Boolean) và khối hình bầu dục (Reporter trả về số/chuỗi).',
  },
  {
    id: 'sc-curr-20',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 20,
    topic: 'math',
    difficulty: 'intermediate',
    prompt:
      'Quan sát biểu thức lồng nhau trong tài liệu HKICO Quốc Tế 2: say (4 * (4 / (2 + 2))) for 2 seconds. Nhân vật sẽ hiển thị số mấy?',
    figureUrls: [SC_FIG('s2_p1_02.png')],
    options: [
      { letter: 'A', text: '4' },
      { letter: 'B', text: '8' },
      { letter: 'C', text: '10' },
      { letter: 'D', text: '12' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Tính từ khối tròn sâu nhất bên trong: (2 + 2) = 4 → tiếp đến 4 / 4 = 1 → cuối cùng 4 * 1 = 4.',
    commonMistakeVi: 'Tính từ trái qua phải không theo thứ tự lồng khối: (4 * 4) / 2 + 2 = 10.',
  },
  {
    id: 'sc-curr-21',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 21,
    topic: 'math',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối say (20 - (24 - (4 - 2))) for 2 seconds trong tài liệu HKICO Quốc Tế 2. Giá trị hiển thị trên màn hình là bao nhiêu?',
    figureUrls: [SC_FIG('s2_p1_03.png')],
    options: [
      { letter: 'A', text: '2' },
      { letter: 'B', text: '-2' },
      { letter: 'C', text: '-6' },
      { letter: 'D', text: '6' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Tính từ khối trong cùng ra ngoài: 4 - 2 = 2 → 24 - 2 = 22 → cuối cùng 20 - 22 = -2.',
    commonMistakeVi: 'Tính thẳng từ trái sang phải ((20 - 24) - 4) - 2 = -10 hoặc quên dấu trừ thành 2.',
  },
  {
    id: 'sc-curr-22',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 22,
    topic: 'math',
    difficulty: 'intermediate',
    prompt:
      'Quan sát biểu thức say (100 / (5 * (2 + 2))) for 2 seconds trong tài liệu HKICO Quốc Tế 2. Nhân vật sẽ nói kết quả nào?',
    figureUrls: [SC_FIG('s2_p1_04.png')],
    options: [
      { letter: 'A', text: '5' },
      { letter: 'B', text: '10' },
      { letter: 'C', text: '20' },
      { letter: 'D', text: '42' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Tính từ trong cùng: 2 + 2 = 4 → 5 * 4 = 20 → 100 / 20 = 5.',
    commonMistakeVi: 'Tính từ trái qua phải (100 / 5) * 2 + 2 = 42.',
  },
  {
    id: 'sc-curr-23',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 23,
    topic: 'text',
    difficulty: 'basic',
    prompt:
      'Quan sát đoạn lệnh ask & join trong tài liệu HKICO Quốc Tế 2. Nếu bạn John nhập tên là "John" vào ô trả lời, nhân vật sẽ nói chính xác dòng chữ nào?',
    figureUrls: [SC_FIG('s2_p2_06.jpg')],
    options: [
      { letter: 'A', text: 'Hello John.' },
      { letter: 'B', text: 'Hello John!' },
      { letter: 'C', text: 'HelloJohn' },
      { letter: 'D', text: "What's your name? Hello John!" },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Trong ô đầu của khối join đã có sẵn dấu cách cuối chữ "Hello ", kết hợp với answer ("John") và dấu "!" ở khối join ngoài tạo thành đúng "Hello John!".',
    commonMistakeVi: 'Không để ý dấu chấm than "!" ở khối join ngoài hoặc nhầm thiếu dấu cách.',
  },
  {
    id: 'sc-curr-24',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 24,
    topic: 'logic',
    difficulty: 'basic',
    prompt:
      'Quan sát khối if (length of answer < 10) then say "Hi!" else say "Bye!" trong tài liệu HKICO Quốc Tế 2. Điều kiện này hoạt động thế nào?',
    figureUrls: [SC_FIG('s2_p3_08.jpg')],
    options: [
      { letter: 'A', text: 'Nói "Hi!" nếu câu trả lời dài dưới 10 ký tự; ngược lại (>= 10 ký tự) nói "Bye!"' },
      { letter: 'B', text: 'Nói "Hi!" nếu câu trả lời dài từ 10 ký tự trở lên; ngắn hơn 10 ký tự thì nói "Bye!"' },
      { letter: 'C', text: 'Người dùng bắt buộc phải gõ đúng chữ "Hi!" hoặc "Bye!"' },
      { letter: 'D', text: 'Nhân vật tự động nói ngẫu nhiên Hi! hoặc Bye!' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Khối length of answer đếm số ký tự của chuỗi người dùng nhập. Nếu < 10 (từ 0 đến 9 ký tự) thì điều kiện đúng và chạy nhánh say "Hi!", còn từ 10 trở lên chạy nhánh else say "Bye!".',
    commonMistakeVi: 'Nhầm dấu "< 10" thành "lớn hơn hoặc bằng 10" hoặc quên chữ length of đếm độ dài.',
  },
  {
    id: 'sc-curr-25',
    examId: SCRATCH_CURRICULUM_EXAM_ID,
    number: 25,
    topic: 'text',
    difficulty: 'basic',
    prompt:
      'Quan sát khối say (join "Hello" "CAMS students.") trong tài liệu HKICO Quốc Tế 2. Khi ghép 2 chuỗi bằng khối join, Scratch có TỰ ĐỘNG chèn dấu cách ở giữa hai chuỗi hay không?',
    figureUrls: [SC_FIG('s2_p3_09.jpg')],
    options: [
      { letter: 'A', text: 'Có — Scratch luôn tự chèn 1 dấu cách ở giữa' },
      { letter: 'B', text: 'Không — chuỗi ghép lại sẽ dính liền thành "HelloCAMS students."' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối join nối trực tiếp 2 chuỗi cạnh nhau không thêm bất kỳ khoảng trắng nào. Vì "Hello" và "CAMS students." không có khoảng trắng ở đầu/cuối nên kết quả bị dính liền là "HelloCAMS students.".',
    commonMistakeVi: 'Tưởng khối join trong Scratch tự động thêm dấu cách giống như một số hàm in nhiều tham số.',
  },
];

const SCRATCH_CHAPTERS: UnifiedCurriculumChapter[] = [
  {
    id: 'sc_ch1',
    subject: 'scratch',
    number: 1,
    title: 'Chương 1: Sự kiện, Sân khấu & Hệ tọa độ (x, y)',
    englishTitle: 'Events, Stage Coordinates & Motion',
    pageRange: 'HKICO Quốc Tế 1 · Trang 1–3',
    pdfUrl: '/assets/study-docs/hkico-scratch-quoc-te-1.pdf',
    pdfStartPage: 1,
    summary:
      'Làm chủ hệ trục tọa độ Scratch (x từ -240 đến 240, y từ -180 đến 180), các khối sự kiện Cờ xanh / phím bấm, và phân biệt go to / glide / move / change x, y.',
    topics: ['blockly_core'],
    keyTakeaways: [
      'Hướng mặc định 90° quay sang phải: move +steps tăng x; hướng 0° hướng lên trên; 180° hướng xuống dưới.',
      'go to x, y dịch chuyển tức thời; glide t secs trượt mượt trong t giây; change x/y cộng dồn vào tọa độ hiện tại.',
      'Nhiều khối sự kiện (when flag clicked, when key pressed) có thể chạy song song trên cùng một nhân vật.',
    ],
    figures: [
      {
        id: 'sc-f1',
        title: 'Sự kiện Cờ xanh & Phím bấm (HKICO Quốc Tế 1)',
        caption: 'Phân biệt go to x:-60 y:40, glide, move 20 steps và change y by -30.',
        imageUrl: SC_FIG('s1_p2_09.png'),
        pdfPage: 2,
      },
      {
        id: 'sc-f2',
        title: 'Chuyển động & góc xoay cơ bản',
        caption: 'Kết hợp move và turn tạo quỹ đạo di chuyển chính xác trên sân khấu.',
        imageUrl: '/assets/exam-figures/scratch/img_87.png',
        pdfPage: 1,
      },
    ],
  },
  {
    id: 'sc_ch2',
    subject: 'scratch',
    number: 2,
    title: 'Chương 2: Biến số, Phép toán & Hiển thị (Say / Think)',
    englishTitle: 'Variables, Arithmetic & Looks',
    pageRange: 'HKICO Quốc Tế 1 · Trang 5–6',
    pdfUrl: '/assets/study-docs/hkico-scratch-quoc-te-1.pdf',
    pdfStartPage: 5,
    summary:
      'Phân biệt set [var] to X và change [var] by X (cả số dương lẫn số âm), các phép toán +, −, ×, ÷, mod, round và xuất kết quả bằng khối say.',
    topics: ['variables', 'math'],
    keyTakeaways: [
      'set [biến] to X gán đè giá trị mới; change [biến] by X cộng thêm X (nếu X âm thì giảm đi).',
      'Toán tử mod trả về số dư phép chia; phép chia lấy phần nguyên dùng floor of (a / b).',
      'Khi tính giá trị biểu thức lồng nhau trong Scratch, luôn tính từ khối bầu dục sâu nhất bên trong ra ngoài.',
    ],
    figures: [
      {
        id: 'sc-f3',
        title: 'Tăng giá trị biến (HKICO Quốc Tế 1)',
        caption: 'set number of days to 6 → change by 5 → say 11.',
        imageUrl: SC_FIG('s1_p6_21.png'),
        pdfPage: 6,
      },
      {
        id: 'sc-f4',
        title: 'Giảm biến với số âm (HKICO Quốc Tế 1)',
        caption: 'set number of days to 14 → change by -10 → say 4.',
        imageUrl: SC_FIG('s1_p6_22.png'),
        pdfPage: 6,
      },
    ],
  },
  {
    id: 'sc_ch3',
    subject: 'scratch',
    number: 3,
    title: 'Chương 3: Vòng lặp Repeat, Forever & Repeat Until',
    englishTitle: 'Loops, Sensing & Control Flow',
    pageRange: 'HKICO Quốc Tế 1–2 · Trang 7',
    pdfUrl: '/assets/study-docs/hkico-scratch-quoc-te-2.pdf',
    pdfStartPage: 7,
    summary:
      'Phân tích số lần lặp, cộng dồn biến trong repeat N, và điều kiện dừng của repeat until kết hợp khối cảm biến (touching color / touching sprite).',
    topics: ['loops'],
    keyTakeaways: [
      'Với repeat N: lập bảng giá trị biến sau từng vòng 1, 2, ..., N để tránh quên giá trị khởi đầu.',
      'repeat until <điều kiện> lặp khi điều kiện còn SAI và dừng NGAY khi điều kiện trở thành ĐÚNG.',
      'Vòng lặp lồng nhau (repeat A bên trong repeat B): tổng số lần thực thi lệnh lõi là A × B.',
    ],
    figures: [
      {
        id: 'sc-f5',
        title: 'Vòng lặp cộng dồn biến (HKICO Quốc Tế 1)',
        caption: 'Khởi tạo 3, repeat 2 lần change by 3 → kết quả 9.',
        imageUrl: SC_FIG('s1_p7_23.png'),
        pdfPage: 7,
      },
      {
        id: 'sc-f6',
        title: 'Repeat until cảm biến màu (HKICO Quốc Tế 2)',
        caption: 'Tiến 10 bước liên tục cho tới khi chạm đúng màu cam.',
        imageUrl: SC_FIG('s2_p7_24.png'),
        pdfPage: 7,
      },
    ],
  },
  {
    id: 'sc_ch4',
    subject: 'scratch',
    number: 4,
    title: 'Chương 4: Rẽ nhánh If / If-Else, Logic & Xử lý Chuỗi',
    englishTitle: 'Conditionals, Booleans & String Operators',
    pageRange: 'HKICO Quốc Tế 2 · Trang 6',
    pdfUrl: '/assets/study-docs/hkico-scratch-quoc-te-2.pdf',
    pdfStartPage: 6,
    summary:
      'Điều kiện hình lục giác (<, =, >, and, or, not, contains), rẽ nhánh if-then-else lồng vòng lặp và các toán tử chuỗi join / letter of / length of.',
    topics: ['logic', 'text'],
    keyTakeaways: [
      'Khối [chuỗi] contains [ký tự]? trả về true nếu chuỗi có chứa ký tự đó (không phân biệt hoa/thường trong Scratch 3).',
      'Trong khối if-else, CHỈ MỘT trong hai nhánh được thực thi; sau khi xong, chương trình chạy tiếp khối ngay bên dưới if-else.',
      'Chỉ số ký tự trong khối letter (i) of [text] của Scratch bắt đầu từ 1 (khác với Python bắt đầu từ 0).',
    ],
    figures: [
      {
        id: 'sc-f7',
        title: 'If-Else nhánh Sai (HKICO Quốc Tế 2)',
        caption: '<apple contains b?> là false → chạy nhánh else gán 5.',
        imageUrl: SC_FIG('s2_p6_21.png'),
        pdfPage: 6,
      },
      {
        id: 'sc-f8',
        title: 'If-Else lồng Repeat nhánh Đúng (HKICO Quốc Tế 2)',
        caption: '<bat contains b?> là true → set 1 rồi repeat 6 lần tăng 1 → 7.',
        imageUrl: SC_FIG('s2_p6_22.png'),
        pdfPage: 6,
      },
    ],
  },
  {
    id: 'sc_ch5',
    subject: 'scratch',
    number: 5,
    title: 'Chương 5: Bút vẽ (Pen), Bản sao (Clone) & Danh sách',
    englishTitle: 'Pen Geometry, Clones, Broadcasts & Lists',
    pageRange: 'HKICO Quốc Tế 2 · Trang 8',
    pdfUrl: '/assets/study-docs/hkico-scratch-quoc-te-2.pdf',
    pdfStartPage: 8,
    summary:
      'Quy tắc vẽ đa giác đều và hoa văn xoay 360°, cơ chế tạo/xóa bản sao (clone), phát tin broadcast và thao tác trên List trong đề thi Chung kết HKICO.',
    topics: ['colour_turtle', 'lists', 'functions'],
    keyTakeaways: [
      'Vẽ đa giác đều n cạnh: repeat n [move L steps, turn 360/n degrees]. Với repeat 360 [move 1, turn 1°] sẽ vẽ hình tròn.',
      'Hoa văn xoay k hình: vòng ngoài lặp k lần và xoay 360/k độ sau mỗi hình.',
      'Bản sao (clone) kế thừa vị trí & biến cục bộ lúc được tạo, và chạy khối "when I start as a clone".',
    ],
    figures: [
      {
        id: 'sc-f9',
        title: 'Vẽ cung tròn bằng Pen & Motion (HKICO Quốc Tế 2)',
        caption: 'Lặp 360 lần move 1 steps + turn 1 degrees vẽ hình tròn khép kín.',
        imageUrl: SC_FIG('s2_p8_25.png'),
        pdfPage: 8,
      },
      {
        id: 'sc-f10',
        title: 'Hoa văn bút vẽ đa giác (Đề HKICO Scratch)',
        caption: 'Phân tích góc xoay ngoài và số bước lặp trong bài toán Pen.',
        imageUrl: '/assets/exam-figures/scratch/img_92.png',
        pdfPage: 2,
      },
    ],
  },
  {
    id: 'sc_ch6',
    subject: 'scratch',
    number: 6,
    title: 'Chương 6: Tổng ôn Bộ đề Quốc tế HKICO 3, 4 & Đề 2024 (Scratch 5)',
    englishTitle: 'HKICO International Worksheets 3, 4 & 2024 Scratch 5',
    pageRange: 'Bộ phiếu mới · Scratch 3, 4 & 2024',
    pdfUrl: '/assets/study-docs/hkico-scratch-quoc-te-3.pdf',
    pdfStartPage: 1,
    summary:
      'Tổng hợp các câu hỏi phân loại từ bộ đề Quốc tế Scratch 3 (30 câu), HKICO Scratch 4 (16 câu) và HKICO 2024 Scratch 5 (20 câu): Broadcast vs Broadcast & Wait, Âm thanh (Tempo/Volume), Kiểu xoay Rotation Style và Gỡ lỗi vòng lặp.',
    topics: ['blockly_core', 'logic', 'loops', 'variables', 'colour_turtle'],
    keyTakeaways: [
      'Broadcast phát tin rồi chạy tiếp ngay; Broadcast and wait chờ tất cả kịch bản nhận tin chạy xong mới đi tiếp.',
      'Volume chỉnh độ to/nhỏ âm thanh; Tempo chỉnh tốc độ nhanh/chậm của nhịp điệu.',
      'Kiểu xoay Don\'t rotate giữ nguyên hướng hiển thị của nhân vật; Left-Right chỉ lật trái/phải tránh lộn ngược đầu.',
    ],
    figures: [
      {
        id: 'sc-f11',
        title: 'Phân biệt Set và Change biến Score (HKICO Scratch 4)',
        caption: 'set score to 0 đặt lại về 0; change score by 10 tăng thêm 10.',
        imageUrl: SC_FIG('s1_p4_16.jpg'),
        pdfPage: 4,
      },
      {
        id: 'sc-f12',
        title: 'Bắt sự kiện thiếu vòng lặp Forever (HKICO Scratch 4)',
        caption: 'Kiểm tra touching edge chỉ 1 lần lúc bấm Cờ xanh nếu không đặt trong forever.',
        imageUrl: SC_FIG('s1_p4_17.jpg'),
        pdfPage: 4,
      },
      {
        id: 'sc-f13',
        title: 'Bộ đếm ngược kết thúc game (HKICO Scratch 4)',
        caption: 'Khởi tạo time = 10 -> repeat until time = 0 -> stop all.',
        imageUrl: SC_FIG('s1_p5_18.jpg'),
        pdfPage: 5,
      },
      {
        id: 'sc-f14',
        title: 'Ghép chuỗi Join & Ask/Answer (HKICO Scratch 2–3)',
        caption: 'join ghép hai chuỗi liên tiếp không tự chèn dấu cách.',
        imageUrl: SC_FIG('s2_p2_06.jpg'),
        pdfPage: 2,
      },
    ],
  },
];

const PYTHON_CHAPTERS: UnifiedCurriculumChapter[] = [
  {
    id: 'py_ch1',
    subject: 'python',
    number: 1,
    title: 'Chương 1: Kiểu dữ liệu, Biến & Toán tử Số học Python 3',
    englishTitle: 'Variables, Data Types & Operators',
    pageRange: 'Tài liệu Ôn tập Python · Phần 1',
    pdfUrl: '/assets/study-docs/hkico-python-on-tap.pdf',
    pdfStartPage: 1,
    summary:
      'Phân biệt chia thực (/), chia lấy nguyên (//), chia lấy dư (%), lũy thừa (**), thứ tự ưu tiên phép toán và gán biến liên tiếp trong đề thi HKICO Python.',
    topics: ['variables', 'math', 'blockly_core'],
    keyTakeaways: [
      'Toán tử // chia lấy phần nguyên làm tròn xuống (floor division): 7 // 2 == 3, còn -7 // 2 == -4.',
      'Thứ tự ưu tiên: () → ** (tính từ phải sang trái) → *, /, //, % → +, -.',
      'Gán đồng thời a, b = b, a + b tính toàn bộ vế phải trước rồi mới gán vào vế trái.',
    ],
    figures: [
      {
        id: 'py-f1',
        title: 'Cấu trúc lệnh & Kiểu dữ liệu Python HKICO',
        caption: 'Ảnh chụp đề thi thật Python HKICO về cú pháp và kết quả thực thi.',
        imageUrl: PY_FIG('img_87.png'),
        pdfPage: 1,
      },
      {
        id: 'py-f2',
        title: 'Biến số & Phép toán số học',
        caption: 'Theo dõi giá trị biến qua từng dòng lệnh Python.',
        imageUrl: PY_FIG('img_100.png'),
        pdfPage: 3,
      },
    ],
  },
  {
    id: 'py_ch2',
    subject: 'python',
    number: 2,
    title: 'Chương 2: Xử lý Chuỗi (String), Slicing & Định dạng',
    englishTitle: 'Strings, Indexing & Slicing [start:stop:step]',
    pageRange: 'Tài liệu Ôn tập Python · Phần 2',
    pdfUrl: '/assets/study-docs/hkico-python-on-tap.pdf',
    pdfStartPage: 4,
    summary:
      'Chỉ số âm/dương của chuỗi Python (0-based), cắt lát s[start:stop:step], đảo chuỗi s[::-1], ghép/nhân chuỗi và các phương thức split, join, upper, count.',
    topics: ['text'],
    keyTakeaways: [
      'Chỉ số Python bắt đầu từ 0; chỉ số âm đếm từ cuối (-1 là ký tự cuối cùng).',
      'Cắt lát s[a:b] lấy từ chỉ số a đến b - 1 (KHÔNG bao gồm b).',
      's[::-1] đảo ngược toàn bộ chuỗi; "ab" * 3 tạo thành "ababab".',
    ],
    figures: [
      {
        id: 'py-f3',
        title: 'Cắt lát & Thao tác chuỗi (Đề thi thật)',
        caption: 'Bài toán đánh chỉ số và cắt lát chuỗi điển hình của HKICO Python.',
        imageUrl: PY_FIG('img_90.png'),
        pdfPage: 2,
      },
      {
        id: 'py-f4',
        title: 'Phương thức xử lý văn bản Python',
        caption: 'Kết hợp len(), indexing và ghép chuỗi trong đề vòng loại.',
        imageUrl: PY_FIG('img_103.png'),
        pdfPage: 4,
      },
    ],
  },
  {
    id: 'py_ch3',
    subject: 'python',
    number: 3,
    title: 'Chương 3: Rẽ nhánh If / Elif / Else & Logic Boolean',
    englishTitle: 'Conditionals, Short-Circuit Logic & Truthiness',
    pageRange: 'Tài liệu Ôn tập Python · Phần 3',
    pdfUrl: '/assets/study-docs/hkico-python-on-tap.pdf',
    pdfStartPage: 6,
    summary:
      'Đánh giá điều kiện so sánh chuỗi (a < b < c), thứ tự ưu tiên not → and → or, và phân tích cấu trúc if / elif / else lồng nhau.',
    topics: ['logic'],
    keyTakeaways: [
      'Thứ tự ưu tiên logic trong Python: not cao nhất → and → or thấp nhất.',
      'Chuỗi if / elif / else chỉ chạy đúng MỘT nhánh đầu tiên thỏa mãn; ngược lại nhiều câu if độc lập có thể cùng chạy.',
      'Giá trị 0, "", [], None mang nghĩa False khi đưa vào điều kiện if.',
    ],
    figures: [
      {
        id: 'py-f5',
        title: 'Rẽ nhánh điều kiện & Biểu thức toán học',
        caption: 'Đề thi mẫu kiểm tra điều kiện chia hết và rẽ nhánh.',
        imageUrl: PY_FIG('img_104.png'),
        pdfPage: 5,
      },
    ],
  },
  {
    id: 'py_ch4',
    subject: 'python',
    number: 4,
    title: 'Chương 4: Vòng lặp For, Range(), While & Break/Continue',
    englishTitle: 'Iteration, Range Parameters & Loop Control',
    pageRange: 'Tài liệu Ôn tập Python · Phần 4',
    pdfUrl: '/assets/study-docs/hkico-python-on-tap.pdf',
    pdfStartPage: 8,
    summary:
      'Nắm vững range(start, stop, step), vòng lặp for lồng nhau, vòng lặp while với điều kiện cập nhật biến, và bẫy break / continue.',
    topics: ['loops'],
    keyTakeaways: [
      'range(start, stop, step) KHÔNG bao giờ lấy giá trị stop (ví dụ range(1, 10, 3) → 1, 4, 7).',
      'continue bỏ qua phần còn lại của lượt lặp hiện tại và sang lượt tiếp theo; break thoát hẳn vòng lặp gần nhất.',
      'Lập bảng trace theo từng vòng lặp là cách duy nhất tránh sai dấu và sai số lượt lặp.',
    ],
    figures: [
      {
        id: 'py-f6',
        title: 'Vòng lặp & Biến tích lũy Python',
        caption: 'Bài toán truy vết vòng lặp thường gặp ở câu trung bình và khó.',
        imageUrl: PY_FIG('img_91.png'),
        pdfPage: 2,
      },
    ],
  },
  {
    id: 'py_ch5',
    subject: 'python',
    number: 5,
    title: 'Chương 5: Danh sách (List), Dictionary & Hàm / Đệ quy (Def)',
    englishTitle: 'Lists, Comprehensions, Functions & Recursion',
    pageRange: 'Tài liệu Ôn tập Python · Phần 5',
    pdfUrl: '/assets/study-docs/hkico-python-on-tap.pdf',
    pdfStartPage: 10,
    summary:
      'Thao tác append/pop/insert/slice trên List, tham chiếu biến danh sách, hàm def có tham số mặc định và truy vết hàm đệ quy câu phân loại Chung kết.',
    topics: ['lists', 'functions'],
    keyTakeaways: [
      'list.append(x) thêm 1 phần tử vào cuối; list.pop(i) xóa và trả về phần tử tại vị trí i.',
      'Khi gán b = a với list, b và a trỏ cùng vùng nhớ! Muốn sao chép độc lập phải dùng b = a[:] hoặc a.copy().',
      'Với hàm đệ quy: viết rõ điều kiện dừng (base case) và mở rộng từng lời gọi f(n) → f(n-1) → ...',
    ],
    figures: [
      {
        id: 'py-f7',
        title: 'Danh sách (List) & Chỉ số (Đề thi thật)',
        caption: 'Thao tác truy xuất và biến đổi phần tử List trong đề HKICO.',
        imageUrl: PY_FIG('img_94.png'),
        pdfPage: 3,
      },
      {
        id: 'py-f8',
        title: 'Định nghĩa Hàm & Đệ quy Python (Đề thi thật)',
        caption: 'Truy vết lời gọi hàm def và giá trị return.',
        imageUrl: PY_FIG('img_95.png'),
        pdfPage: 3,
      },
      {
        id: 'py-f9',
        title: 'Bài toán List nâng cao (Đề thi thật)',
        caption: 'Phân tích vòng lặp duyệt List và cập nhật mảng.',
        imageUrl: PY_FIG('img_112.png'),
        pdfPage: 6,
      },
    ],
  },
];

function buildImageBackedChapterQuestions(
  subject: CourseSubject,
  chapters: UnifiedCurriculumChapter[],
  exams: { questions: Question[] }[],
  extraQuestions: Question[]
): Record<string, Question[]> {
  // Prefer official exam questions that have real PDF figure screenshots
  const officialWithFigures = exams
    .flatMap((e) => e.questions)
    .filter((q) => {
      const m = EXAM_FIGURE_MANIFEST[q.id];
      return Boolean((m && m.figures.length > 0) || (q.figureUrls && q.figureUrls.length > 0));
    });

  const result: Record<string, Question[]> = {};
  for (const ch of chapters) {
    const topicSet = new Set(ch.topics);
    const extras = extraQuestions.filter((q) => topicSet.has(q.topic));
    const official = officialWithFigures
      .filter((q) => topicSet.has(q.topic))
      .slice(0, Math.max(6, 10 - extras.length));

    const combined = [...extras, ...official];
    // Guarantee non-empty fallback for every chapter
    if (combined.length < 4) {
      const seen = new Set(combined.map((q) => q.id));
      for (const q of officialWithFigures) {
        if (!seen.has(q.id)) {
          combined.push(q);
          seen.add(q.id);
        }
        if (combined.length >= 6) break;
      }
    }
    result[ch.id] = combined.slice(0, 12);
  }
  return result;
}

const BLOCKLY_UNIFIED_CHAPTERS: UnifiedCurriculumChapter[] =
  BLOCKLY_CURRICULUM_CHAPTERS.map((ch) => ({
    ...ch,
    subject: 'blockly',
    pdfUrl: BLOCKLY_CURRICULUM_PDF_URL,
  }));

const BLOCKLY_CHAPTER_QUESTIONS: Record<string, Question[]> = {};
for (const ch of BLOCKLY_CURRICULUM_CHAPTERS) {
  BLOCKLY_CHAPTER_QUESTIONS[ch.id] = BLOCKLY_CURRICULUM_QUESTIONS.filter(
    (q) => BLOCKLY_CURRICULUM_QUESTION_META[q.id]?.chapterId === ch.id
  );
}

const SCRATCH_CHAPTER_QUESTIONS = buildImageBackedChapterQuestions(
  'scratch',
  SCRATCH_CHAPTERS,
  SCRATCH_EXAMS,
  SCRATCH_CURRICULUM_QUESTIONS
);

const PYTHON_CHAPTER_QUESTIONS = buildImageBackedChapterQuestions(
  'python',
  PYTHON_CHAPTERS,
  PYTHON_EXAMS,
  []
);

export const SUBJECT_CURRICULUM_BUNDLES: Record<CourseSubject, SubjectCurriculumBundle> = {
  scratch: {
    subject: 'scratch',
    headline: 'Giáo trình & Bộ phiếu Ôn tập Scratch 3.0 HKICO (6 Tài liệu gốc · 12 Đề thi)',
    subtitle:
      '6 chuyên đề kèm 6 bộ tài liệu PDF chính thức (Quốc tế 1–5 và Tài liệu Chuẩn FERMAT) cùng 12 bộ đề thi tương tác (240 câu hỏi) có ảnh khối Scratch thật.',
    studyPdfs: [
      {
        label: 'Scratch · HKICO Quốc Tế 1 (22 câu PDF)',
        url: '/assets/study-docs/hkico-scratch-quoc-te-1.pdf',
        badge: 'Quốc tế 1',
      },
      {
        label: 'Scratch · HKICO Quốc Tế 2 (22 câu PDF)',
        url: '/assets/study-docs/hkico-scratch-quoc-te-2.pdf',
        badge: 'Quốc tế 2',
      },
      {
        label: 'Scratch 3 · Bộ đề Quốc tế (30 câu PDF)',
        url: '/assets/study-docs/hkico-scratch-quoc-te-3.pdf',
        badge: 'Quốc tế 3',
      },
      {
        label: 'Scratch 4 · Phiếu ôn HKICO (16 câu PDF)',
        url: '/assets/study-docs/hkico-scratch-quoc-te-4.pdf',
        badge: 'Quốc tế 4',
      },
      {
        label: 'HKICO 2024 · Scratch 5 (20 câu PDF)',
        url: '/assets/study-docs/hkico-scratch-2024-tap-5.pdf',
        badge: '2024 Tập 5',
      },
      {
        label: 'Tài liệu Ôn tập Scratch FERMAT 2023 (PDF)',
        url: '/assets/study-docs/hkico-scratch-on-tap.pdf',
        badge: 'Chuẩn FERMAT',
      },
    ],
    chapters: SCRATCH_CHAPTERS,
    curriculumExamId: SCRATCH_CURRICULUM_EXAM_ID,
    generatedExamId: SCRATCH_GENERATED_EXAM_ID,
    extraQuestions: SCRATCH_CURRICULUM_QUESTIONS,
    chapterQuestionsMap: SCRATCH_CHAPTER_QUESTIONS,
  },
  blockly: {
    subject: 'blockly',
    headline: 'Giáo án chuẩn & Sách Luyện tập 150 Câu Blockly HKICO (17 Đề · 326 câu)',
    subtitle:
      'Toàn bộ 6 chương giáo án chuẩn TEKY 84 trang, Tài liệu Ôn tập FERMAT (Đề 1–9) và 3 tập Student Practice Book 150 câu hỏi (Đề 10–17 · Q01–Q150) phân cấp Dễ – Trung bình – Nâng cao.',
    studyPdfs: [
      {
        label: 'Giáo án chuẩn Blockly HKICO (84 trang PDF)',
        url: BLOCKLY_CURRICULUM_PDF_URL,
        badge: 'Giáo án gốc',
      },
      {
        label: 'Tài liệu Ôn tập Blockly FERMAT 2023 (PDF)',
        url: '/assets/study-docs/hkico-blockly-on-tap.pdf',
        badge: 'Chuẩn FERMAT',
      },
      {
        label: 'HKICO Blockly Student Practice Book Q01–Q50 (PDF)',
        url: '/assets/study-docs/hkico-blockly-practice-1-50.pdf',
        badge: 'Tập 1',
      },
      {
        label: 'HKICO Blockly Student Practice Book Q51–Q100 (PDF)',
        url: '/assets/study-docs/hkico-blockly-practice-51-100.pdf',
        badge: 'Tập 2',
      },
      {
        label: 'HKICO Blockly Student Practice Book Q101–Q150 (PDF)',
        url: '/assets/study-docs/hkico-blockly-practice-101-150.pdf',
        badge: 'Mới thêm',
      },
    ],
    chapters: BLOCKLY_UNIFIED_CHAPTERS,
    curriculumExamId: BLOCKLY_CURRICULUM_EXAM_ID,
    generatedExamId: BLOCKLY_GENERATED_EXAM_ID,
    extraQuestions: BLOCKLY_CURRICULUM_QUESTIONS,
    chapterQuestionsMap: BLOCKLY_CHAPTER_QUESTIONS,
  },
  python: {
    subject: 'python',
    headline: 'Giáo trình Ôn tập Python 3 HKICO (5 Chuyên đề · Ảnh đề gốc)',
    subtitle:
      '5 chuyên đề trọng tâm từ Kiểu dữ liệu, Chuỗi, Rẽ nhánh, Vòng lặp tới List & Đệ quy với ảnh chụp đề thi thật Python HKICO.',
    studyPdfs: [
      {
        label: 'Tài liệu Ôn tập Python HKICO (PDF)',
        url: '/assets/study-docs/hkico-python-on-tap.pdf',
        badge: 'Chuẩn HKICO',
      },
    ],
    chapters: PYTHON_CHAPTERS,
    curriculumExamId: PYTHON_CURRICULUM_EXAM_ID,
    generatedExamId: PYTHON_GENERATED_EXAM_ID,
    extraQuestions: [],
    chapterQuestionsMap: PYTHON_CHAPTER_QUESTIONS,
  },
};

export const ALL_EXTRA_CURRICULUM_QUESTIONS: Question[] = [
  ...BLOCKLY_CURRICULUM_QUESTIONS,
  ...SCRATCH_CURRICULUM_QUESTIONS,
];

export const ALL_EXTRA_CURRICULUM_MAP: Map<string, Question> = new Map(
  ALL_EXTRA_CURRICULUM_QUESTIONS.map((q) => [q.id, q])
);
