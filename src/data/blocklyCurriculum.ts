import { Question, TopicCategory } from '../types/exam';

/**
 * Official TEKY Academy Blockly HKICO Textbook (84 pages, 6 chapters)
 * Local path: /assets/aistudio/GI_O__N_CHU_N_BLOCKLY_HKICO__048f446b.pdf
 * All figure URLs point to exact answer-free cropped screenshots extracted directly from this PDF.
 */
export const BLOCKLY_CURRICULUM_PDF_URL =
  '/assets/aistudio/GI_O__N_CHU_N_BLOCKLY_HKICO__048f446b.pdf';

/** Virtual examId reserved for Blockly Curriculum Bank (maps to 'blockly' in getSubjectByExamId). */
export const BLOCKLY_CURRICULUM_EXAM_ID = 501;

/** Virtual examId reserved for Auto-Generated Blockly Reflex Exams. */
export const BLOCKLY_GENERATED_EXAM_ID = 502;

export type BlocklyChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6';

export interface CurriculumFigureNote {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  pdfPage: number;
}

export interface BlocklyCurriculumChapter {
  id: BlocklyChapterId;
  number: number;
  title: string;
  englishTitle: string;
  pageRange: string;
  pdfStartPage: number;
  summary: string;
  topics: TopicCategory[];
  keyTakeaways: string[];
  figures: CurriculumFigureNote[];
}

const FIG = (name: string) => `/assets/curriculum-figures/blockly/${name}.png`;

export const BLOCKLY_CURRICULUM_CHAPTERS: BlocklyCurriculumChapter[] = [
  {
    id: 'ch1',
    number: 1,
    title: 'Chương 1: Toán học, Biến số, Logic & Rẽ nhánh',
    englishTitle: 'Introduction, Variables, Operators & Conditional Statements',
    pageRange: 'Trang 2–24',
    pdfStartPage: 2,
    summary:
      'Nền tảng tư duy Blockly: phép tính số học, chia lấy dư (remainder), kiểm tra chẵn/lẻ/âm/nguyên tố, đặt và cập nhật biến, so sánh, logic AND/OR/NOT và câu lệnh rẽ nhánh if / if-else / else if.',
    topics: ['math', 'variables', 'logic'],
    keyTakeaways: [
      'Khối remainder of A ÷ B trả về phần dư; khối is even / is odd / is negative / is prime trả về true hoặc false.',
      'Khối change [biến] by X cộng thêm X vào giá trị hiện tại; còn set [biến] to X ghi đè hoàn toàn giá trị mới.',
      'Toán tử AND chỉ đúng khi cả 2 vế cùng true; OR đúng khi ít nhất 1 vế true; NOT đảo ngược true ↔ false.',
      'Chuỗi if / else if / else chỉ thực thi nhánh ĐẦU TIÊN có điều kiện đúng.',
    ],
    figures: [
      {
        id: 'ch1-f1',
        title: 'Phép chia lấy dư (Remainder)',
        caption: 'Khối remainder of 5 ÷ 2 trả về phần dư 1.',
        imageUrl: FIG('c1_p04_remainder'),
        pdfPage: 4,
      },
      {
        id: 'ch1-f2',
        title: 'Kiểm tra tính chất số',
        caption: 'Khối (200 - 207) is negative kiểm tra biểu thức có âm không.',
        imageUrl: FIG('c1_p06_neg_expr'),
        pdfPage: 6,
      },
      {
        id: 'ch1-f3',
        title: 'Cập nhật giá trị biến',
        caption: 'Phân biệt set num to 10 và change num by 2.',
        imageUrl: FIG('c1_p10_change_var'),
        pdfPage: 10,
      },
      {
        id: 'ch1-f4',
        title: 'Biểu thức so sánh đa biến',
        caption: 'So sánh số kẹo của Nikit, Radha và Anna với =, <, ≤.',
        imageUrl: FIG('c1_p14_candies_compare'),
        pdfPage: 14,
      },
      {
        id: 'ch1-f5',
        title: 'Toán tử logic AND',
        caption: 'Kiểm tra tuổi nằm trong khoảng [10, 15] bằng hai điều kiện nối AND.',
        imageUrl: FIG('c1_p16_and_age12'),
        pdfPage: 16,
      },
      {
        id: 'ch1-f6',
        title: 'Rẽ nhánh nhiều điều kiện (else if)',
        caption: 'Phân hàng đứng theo chiều cao 150 / 160 / còn lại.',
        imageUrl: FIG('c1_p24_elseif_height'),
        pdfPage: 24,
      },
    ],
  },
  {
    id: 'ch2',
    number: 2,
    title: 'Chương 2: Vòng lặp & Điều khiển luồng',
    englishTitle: 'Loops — repeat times, while, until & break',
    pageRange: 'Trang 25–33',
    pdfStartPage: 25,
    summary:
      'Làm chủ 3 cấu trúc vòng lặp kinh điển trong HKICO: repeat N times, repeat while (lặp KHI còn đúng), repeat until (lặp CHO ĐẾN KHI đúng), lệnh thoát break out of loop và kỹ thuật cộng dồn (accumulator).',
    topics: ['loops', 'variables'],
    keyTakeaways: [
      'repeat while <điều kiện>: chạy khi điều kiện ĐÚNG, dừng ngay khi điều kiện SAI.',
      'repeat until <điều kiện>: chạy khi điều kiện SAI, dừng ngay khi điều kiện ĐÚNG (ngược hoàn toàn với while).',
      'break out of loop thoát ngay khỏi vòng lặp hiện tại nhưng vẫn giữ nguyên giá trị biến vừa cập nhật trước đó.',
      'Luôn theo dõi thứ tự giữa lệnh print và lệnh change Count để không bị lệch 1 nhịp (off-by-one).',
    ],
    figures: [
      {
        id: 'ch2-f1',
        title: 'Vòng lặp đếm số lẻ',
        caption: 'repeat 5 times với Count tăng bước 2 tạo dãy 1, 3, 5, 7, 9.',
        imageUrl: FIG('c2_p27_repeat_odd'),
        pdfPage: 27,
      },
      {
        id: 'ch2-f2',
        title: 'Vòng lặp repeat while',
        caption: 'In các số chẵn từ 2 đến 10 với điều kiện Count ≤ 10.',
        imageUrl: FIG('c2_p28_while_even'),
        pdfPage: 28,
      },
      {
        id: 'ch2-f3',
        title: 'Vòng lặp repeat until',
        caption: 'So sánh điều kiện dừng Count > 3 của repeat until với repeat while.',
        imageUrl: FIG('c2_p30_until_3'),
        pdfPage: 30,
      },
      {
        id: 'ch2-f4',
        title: 'Lệnh thoát break out of loop',
        caption: 'Thoát vòng lặp ngay khi Count bằng 3 rồi in câu lệnh ngoài vòng lặp.',
        imageUrl: FIG('c2_p31_break_out'),
        pdfPage: 31,
      },
      {
        id: 'ch2-f5',
        title: 'Cộng dồn tổng 1 đến 5',
        caption: 'Khởi tạo Sum = 0, cộng dần Count vào Sum trong từng vòng lặp.',
        imageUrl: FIG('c2_p33_sum_1_5'),
        pdfPage: 33,
      },
      {
        id: 'ch2-f6',
        title: 'Đồng hồ đếm ngược Timer Clock',
        caption: 'Đếm ngược từ 10 về 1 bằng repeat while Count ≥ 1 rồi in "Time Out!".',
        imageUrl: FIG('c2_p33_timer_clock'),
        pdfPage: 33,
      },
    ],
  },
  {
    id: 'ch3',
    number: 3,
    title: 'Chương 3: Hàm (Functions) & Giá trị trả về',
    englishTitle: 'Functions — Declaration, Inputs, Return & Nested Calls',
    pageRange: 'Trang 34–45',
    pdfStartPage: 34,
    summary:
      'Phân biệt Khai báo hàm (Declaration), Định nghĩa thân hàm (Definition) và Gọi hàm (Calling). Thành thạo cả 4 dạng hàm: Có/Không tham số đầu vào × Có/Không lệnh return và gọi hàm lồng nhau.',
    topics: ['functions', 'math'],
    keyTakeaways: [
      'Định nghĩa hàm (to TÊN_HÀM) chỉ mô tả cách làm; hàm chỉ thực sự chạy khi có khối gọi hàm.',
      'Hàm có return trả về một giá trị để gắn trực tiếp vào print hoặc vào phép tính khác (có đầu nối bên trái).',
      'Hàm có tham số (with: A, B) nhận giá trị truyền vào mỗi lần gọi nên tái sử dụng linh hoạt hơn biến toàn cục.',
      'Một hàm có thể gọi một hàm khác bên trong nó (ví dụ AVERAGE gọi hàm SUM có return rồi chia 2).',
    ],
    figures: [
      {
        id: 'ch3-f1',
        title: 'Khai báo & Định nghĩa hàm',
        caption: 'Cấu trúc hàm PRINT không đầu vào, không giá trị trả về.',
        imageUrl: FIG('c3_p36_func_print_decl'),
        pdfPage: 36,
      },
      {
        id: 'ch3-f2',
        title: 'Gọi hàm dùng biến toàn cục',
        caption: 'Đặt A = 12, B = 19 trước khi gọi hàm SUM.',
        imageUrl: FIG('c3_p37_func_sum_call'),
        pdfPage: 37,
      },
      {
        id: 'ch3-f3',
        title: 'Hàm có tham số đầu vào',
        caption: 'Truyền trực tiếp A = 12, B = 31 vào khối gọi SUM with.',
        imageUrl: FIG('c3_p40_func_sum_inputs'),
        pdfPage: 40,
      },
      {
        id: 'ch3-f4',
        title: 'Hàm kiểm tra điều kiện có tham số',
        caption: 'Hàm Check nhận Age và in kết quả nếu Age ≥ 18.',
        imageUrl: FIG('c3_p41_func_check_age'),
        pdfPage: 41,
      },
      {
        id: 'ch3-f5',
        title: 'Hàm trả về giá trị (return) lồng nhau',
        caption: 'Hàm AVERAGE gọi lại hàm SUM with A:6, B:21 rồi chia cho 2.',
        imageUrl: FIG('c3_p43_func_average'),
        pdfPage: 43,
      },
      {
        id: 'ch3-f6',
        title: 'Chu vi tam giác 3 tham số',
        caption: 'Hàm Perimeter with A, B, C trả về tổng 3 cạnh để print.',
        imageUrl: FIG('c3_p44_func_perimeter_tri'),
        pdfPage: 44,
      },
    ],
  },
  {
    id: 'ch4',
    number: 4,
    title: 'Chương 4: Xử lý Chuỗi ký tự (Strings)',
    englishTitle: 'Strings — Length, Empty Check, Prompt, Concatenation & Substring',
    pageRange: 'Trang 46–52',
    pdfStartPage: 46,
    summary:
      'Các thao tác chuỗi hay ra đề thi HKICO: đo độ dài (kể cả dấu cách và dấu câu), kiểm tra chuỗi rỗng (is empty), nhập dữ liệu prompt for text/number, ghép chuỗi create text with và cắt chuỗi con get substring đánh số từ 1.',
    topics: ['text', 'variables'],
    keyTakeaways: [
      'Khối length of đếm MỌI ký tự trong chuỗi bao gồm cả khoảng trắng và dấu chấm/phẩy.',
      'Chuỗi "" (không có ký tự nào bên trong) mới cho is empty = true; một dấu cách " " có độ dài 1 nên is empty = false.',
      'Trong Blockly, vị trí ký tự (letter #) luôn đánh số BẮT ĐẦU TỪ 1 (1-based indexing), không phải từ 0.',
      'get substring from letter # X to letter # Y lấy BAO GỒM cả ký tự tại vị trí X và vị trí Y.',
    ],
    figures: [
      {
        id: 'ch4-f1',
        title: 'Độ dài chuỗi (length of)',
        caption: 'Chuỗi "Angelina" có 8 ký tự.',
        imageUrl: FIG('c4_p47_string_length'),
        pdfPage: 47,
      },
      {
        id: 'ch4-f2',
        title: 'Kiểm tra chuỗi rỗng (is empty)',
        caption: 'Chuỗi "" trả về true khi kiểm tra is empty.',
        imageUrl: FIG('c4_p47_string_empty_t'),
        pdfPage: 47,
      },
      {
        id: 'ch4-f3',
        title: 'Nhập dữ liệu & Ghép chuỗi',
        caption: 'Kết hợp prompt for text với create text with.',
        imageUrl: FIG('c4_p49_create_text'),
        pdfPage: 49,
      },
      {
        id: 'ch4-f4',
        title: 'Cắt chuỗi con từ đầu đến vị trí #22',
        caption: 'get substring from first letter to letter # 22 lấy cả dấu chấm câu.',
        imageUrl: FIG('c4_p50_substring_1'),
        pdfPage: 50,
      },
      {
        id: 'ch4-f5',
        title: 'Cắt chuỗi con từ vị trí #24 đến cuối',
        caption: 'Bỏ qua khoảng trắng tại vị trí #23 để lấy trọn câu thứ hai.',
        imageUrl: FIG('c4_p50_substring_2'),
        pdfPage: 50,
      },
      {
        id: 'ch4-f6',
        title: 'Tính tổng 3 số nhập từ bàn phím',
        caption: 'Dùng prompt for number cho A, B, C rồi ghép kết quả vào câu thông báo.',
        imageUrl: FIG('c4_p51_sum_3_inputs'),
        pdfPage: 51,
      },
    ],
  },
  {
    id: 'ch5',
    number: 5,
    title: 'Chương 5: Danh sách (Lists) & Duyệt phần tử',
    englishTitle: 'Lists — Find, Get, Remove, Sub-list, Insert & For-Each',
    pageRange: 'Trang 53–64',
    pdfStartPage: 53,
    summary:
      'Trọng tâm phân loại thí sinh Vòng Chung kết: tạo danh sách, tìm vị trí xuất hiện đầu/cuối (trả về 0 khi không tìm thấy), truy xuất # / # from end / first / last, phân biệt get and remove với remove, cắt sub-list, chèn insert at # và vòng lặp for each.',
    topics: ['lists', 'loops'],
    keyTakeaways: [
      'Chỉ số phần tử trong List của Blockly đánh số từ 1 (phần tử đầu tiên là #1).',
      'find first/last occurrence trả về 0 nếu phần tử KHÔNG tồn tại trong danh sách.',
      '# from end 1 là phần tử cuối cùng; # from end 3 đếm ngược từ cuối lên vị trí thứ 3.',
      'insert at # K chèn thêm phần tử tại vị trí K và ĐẨY các phần tử từ K trở về sau lùi lại 1 vị trí (tăng độ dài list thêm 1).',
    ],
    figures: [
      {
        id: 'ch5-f1',
        title: 'Tìm vị trí xuất hiện cuối (find last)',
        caption: 'Trong ["Red", "Yellow", "Red"], vị trí cuối của "Red" là 3.',
        imageUrl: FIG('c5_p55_find_last'),
        pdfPage: 55,
      },
      {
        id: 'ch5-f2',
        title: 'Tìm phần tử không tồn tại',
        caption: 'Tìm "Blue" trong ["Red", "Yellow", "Red"] trả về 0.',
        imageUrl: FIG('c5_p56_find_missing'),
        pdfPage: 56,
      },
      {
        id: 'ch5-f3',
        title: 'Truy xuất từ cuối lên (# from end)',
        caption: 'get # from end 3 trong ["Red", "Yellow", "Blue", "Green"] cho "Yellow".',
        imageUrl: FIG('c5_p57_get_from_end'),
        pdfPage: 57,
      },
      {
        id: 'ch5-f4',
        title: 'Lấy và xóa đồng thời (get and remove)',
        caption: 'Vừa in "Red" vừa loại bỏ phần tử đầu tiên khỏi Colours.',
        imageUrl: FIG('c5_p58_get_and_remove'),
        pdfPage: 58,
      },
      {
        id: 'ch5-f5',
        title: 'Cắt danh sách con (get sub-list)',
        caption: 'Lấy từ vị trí #2 đến #4 trong [2, 4, 6, 8, 10] tạo [4, 6, 8].',
        imageUrl: FIG('c5_p60_sublist'),
        pdfPage: 60,
      },
      {
        id: 'ch5-f6',
        title: 'Chèn phần tử (insert at #)',
        caption: 'Chèn 12 vào vị trí #2 của [2, 4, 6, 8, 10] làm danh sách dài thành 6 phần tử.',
        imageUrl: FIG('c5_p61_insert_at'),
        pdfPage: 61,
      },
    ],
  },
  {
    id: 'ch6',
    number: 6,
    title: 'Chương 6: Trò chơi Logic, Mê cung & Rùa vẽ hình (Turtle)',
    englishTitle: 'Blockly Games — Puzzle, Maze Navigation & Turtle Geometry',
    pageRange: 'Trang 65–84',
    pdfStartPage: 65,
    summary:
      'Ứng dụng lập trình trực quan đặc trưng của kỳ thi HKICO Blockly: phân loại thuộc tính (Puzzle), dẫn đường mê cung (Maze Stages 2–5) và vẽ đa giác đều, ngôi sao 5 cánh, nhấc bút pen up / hạ bút pen down, vòng lặp lồng vẽ 4 ngôi sao.',
    topics: ['colour_turtle', 'blockly_core', 'loops'],
    keyTakeaways: [
      'Công thức góc quay ngoài đa giác đều n cạnh: góc quay = 360° ÷ n (Hình vuông: 4 × 90°, Ngũ giác đều: 5 × 72°).',
      'Ngôi sao 5 cánh đều trong Blockly Turtle dùng vòng lặp 5 lần với góc quay ngoài 144° (5 × 144° = 720° = 2 vòng).',
      'pen up giúp rùa di chuyển tới vị trí mới mà KHÔNG để lại nét vẽ; pen down bật lại nét vẽ.',
      'Trong Maze, khối repeat until [đích] giúp rút gọn số khối lệnh khi nhân vật phải lặp cùng một chuỗi bước đi.',
    ],
    figures: [
      {
        id: 'ch6-f1',
        title: 'Blockly Puzzle — Phân loại thuộc tính',
        caption: 'Ghép ảnh, số chân và đặc điểm cho Ốc sên (0 chân) và Vịt (2 chân).',
        imageUrl: FIG('c6_p66_puzzle_animals'),
        pdfPage: 66,
      },
      {
        id: 'ch6-f2',
        title: 'Blockly Maze — Màn 4 (Vòng lặp rẽ bậc thang)',
        caption: 'Lặp chuỗi tiến → rẽ trái → tiến → rẽ phải để leo cầu thang mê cung.',
        imageUrl: FIG('c6_p73_maze_stage4'),
        pdfPage: 73,
      },
      {
        id: 'ch6-f3',
        title: 'Turtle — Vẽ hình vuông (4 × 90°)',
        caption: 'Lặp 4 lần: move forward 100 và turn right 90°.',
        imageUrl: FIG('c6_p76_turtle_square'),
        pdfPage: 76,
      },
      {
        id: 'ch6-f4',
        title: 'Turtle — Vẽ ngũ giác đều (5 × 72°)',
        caption: 'Lặp 5 lần: move forward 100 và turn right 72°.',
        imageUrl: FIG('c6_p78_turtle_pentagon'),
        pdfPage: 78,
      },
      {
        id: 'ch6-f5',
        title: 'Turtle — Vẽ ngôi sao 5 cánh (5 × 144°)',
        caption: 'Đặt màu vàng, lặp 5 lần: tiến 100 và quay phải 144°.',
        imageUrl: FIG('c6_p80_turtle_star'),
        pdfPage: 80,
      },
      {
        id: 'ch6-f6',
        title: 'Turtle — Vòng lặp lồng vẽ 4 ngôi sao',
        caption: 'Sau mỗi ngôi sao: pen up → tiến 150 → pen down → turn right 90°.',
        imageUrl: FIG('c6_p83_turtle_4stars'),
        pdfPage: 83,
      },
    ],
  },
];

export interface CurriculumQuestionMeta {
  chapterId: BlocklyChapterId;
  pdfPage: number;
}

export const BLOCKLY_CURRICULUM_QUESTION_META: Record<string, CurriculumQuestionMeta> = {};

function makeCurriculumQuestion(
  chapterId: BlocklyChapterId,
  pdfPage: number,
  q: Omit<Question, 'examId' | 'sourceRef'>
): Question {
  BLOCKLY_CURRICULUM_QUESTION_META[q.id] = { chapterId, pdfPage };
  const chapNum = Number(chapterId.replace('ch', ''));
  return {
    ...q,
    examId: BLOCKLY_CURRICULUM_EXAM_ID,
    sourceRef: `Giáo án Chuẩn Blockly HKICO · Chương ${chapNum} (Tr. ${pdfPage})`,
  };
}

/**
 * 36 curated Blockly HKICO curriculum questions (6 chapters × 6 questions:
 * 2 basic, 2 intermediate, 2 advanced) featuring exact cropped screenshots
 * from the TEKY Blockly PDF in prompts AND visual block choices!
 */
export const BLOCKLY_CURRICULUM_QUESTIONS: Question[] = [
  // =========================================================================
  // CHƯƠNG 1: TOÁN HỌC, BIẾN SỐ, LOGIC & RẼ NHÁNH (6 câu)
  // =========================================================================
  makeCurriculumQuestion('ch1', 4, {
    id: 'blk_cur_c1_q1',
    number: 1,
    topic: 'math',
    difficulty: 'basic',
    prompt:
      'Quan sát khối lệnh Blockly dưới đây (trích Giáo án Chương 1). Khi chạy chương trình, màn hình sẽ in ra kết quả nào?',
    figureUrls: [FIG('c1_p04_remainder')],
    options: [
      { letter: 'A', text: '2' },
      { letter: 'B', text: '2.5' },
      { letter: 'C', text: '1' },
      { letter: 'D', text: '0' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Khối "remainder of 5 ÷ 2" tính phần dư của phép chia 5 cho 2. Vì 5 = 2 × 2 + 1 nên phần dư là 1.',
    commonMistakeVi:
      'Nhầm khối remainder (chia lấy dư) với phép chia thông thường (5 ÷ 2 = 2.5) hoặc lấy thương nguyên (2).',
  }),
  makeCurriculumQuestion('ch1', 5, {
    id: 'blk_cur_c1_q2',
    number: 2,
    topic: 'math',
    difficulty: 'basic',
    prompt:
      'Trong 4 khối lệnh trích từ tài liệu dưới đây, khối lệnh nào khi chạy sẽ in ra kết quả là "false"?',
    options: [
      { letter: 'A', text: 'Kiểm tra 5 là số lẻ', imageUrl: FIG('c1_p05_odd_block') },
      { letter: 'B', text: 'Kiểm tra 5 là số chẵn', imageUrl: FIG('c1_p05_even_block') },
      { letter: 'C', text: 'Kiểm tra -4 là số âm', imageUrl: FIG('c1_p05_negative_block') },
      { letter: 'D', text: 'Kiểm tra (200 - 207) là số âm', imageUrl: FIG('c1_p06_neg_expr') },
    ],
    correctAnswer: 'B',
    explanationVi:
      'A đúng (5 là số lẻ → true); C đúng (-4 < 0 → true); D đúng (200 - 207 = -7 < 0 → true). Chỉ có B: "5 is even" là sai nên in ra false.',
    commonMistakeVi:
      'Đọc nhầm even (chẵn) thành odd (lẻ) hoặc quên tính biểu thức 200 - 207 = -7.',
  }),
  makeCurriculumQuestion('ch1', 10, {
    id: 'blk_cur_c1_q3',
    number: 3,
    topic: 'variables',
    difficulty: 'intermediate',
    prompt:
      'Bạn muốn tạo biến num = 10, sau đó TĂNG giá trị của num lên thêm 2 rồi in ra số 12. Đoạn khối lệnh nào dưới đây thực hiện đúng yêu cầu?',
    options: [
      { letter: 'A', imageUrl: FIG('c1_p09_set_print_num') },
      { letter: 'B', imageUrl: FIG('c1_p10_update_var_expr') },
      { letter: 'C', imageUrl: FIG('c1_p10_change_var') },
      { letter: 'D', imageUrl: FIG('c1_p02_print_math') },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Phương án C đặt set num to 10, dùng change num by 2 để tăng lên 12 rồi print num. (A in chuỗi "Alex", B in 5 + 1 = 6, D in 1 + 1 = 2).',
    commonMistakeVi:
      'Chọn nhầm B vì nhìn thoáng qua có phép cộng nhưng giá trị ban đầu của B là 5 và chỉ cộng 1 (in ra 6).',
  }),
  makeCurriculumQuestion('ch1', 14, {
    id: 'blk_cur_c1_q4',
    number: 4,
    topic: 'logic',
    difficulty: 'intermediate',
    prompt:
      'Cho đoạn chương trình so sánh số kẹo của Nikit, Radha và Anna dưới đây. Ba dòng kết quả in ra theo đúng thứ tự từ trên xuống là gì?',
    figureUrls: [FIG('c1_p14_candies_compare')],
    options: [
      { letter: 'A', text: 'false, true, false' },
      { letter: 'B', text: 'false, true, true' },
      { letter: 'C', text: 'true, true, false' },
      { letter: 'D', text: 'false, false, false' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Nikit = 12, Radha = 7, Anna = 25. Dòng 1: Radha = Anna (7 = 25) → false. Dòng 2: Nikit < Anna (12 < 25) → true. Dòng 3: Anna ≤ Radha + Nikit (25 ≤ 7 + 12 = 19) → false.',
    commonMistakeVi:
      'Cộng nhầm Radha + Nikit hoặc đọc ngược dấu ≤ thành ≥ ở dòng so sánh thứ ba.',
  }),
  makeCurriculumQuestion('ch1', 16, {
    id: 'blk_cur_c1_q5',
    number: 5,
    topic: 'logic',
    difficulty: 'advanced',
    prompt:
      'Xét 4 đoạn chương trình sử dụng toán tử logic AND, OR, NOT dưới đây. Chương trình nào in ra kết quả "true"?',
    options: [
      { letter: 'A', imageUrl: FIG('c1_p16_and_age17') },
      { letter: 'B', imageUrl: FIG('c1_p17_or_breakfast') },
      { letter: 'C', imageUrl: FIG('c1_p18_not_true') },
      { letter: 'D', imageUrl: FIG('c1_p16_and_age12') },
    ],
    correctAnswer: 'D',
    explanationVi:
      'Ở D: age = 12 thỏa cả age ≥ 10 (true) AND age ≤ 15 (true) nên in ra true. A sai vì 17 ≤ 15 là false; B sai vì "chocolate shake" khác cả "milk" và "juice"; C: not true = false.',
    commonMistakeVi:
      'Nhầm toán tử AND với OR ở phương án A (nghĩ rằng 17 ≥ 10 đúng là đủ để cả biểu thức đúng).',
  }),
  makeCurriculumQuestion('ch1', 24, {
    id: 'blk_cur_c1_q6',
    number: 6,
    topic: 'logic',
    difficulty: 'advanced',
    prompt:
      'Quan sát hai chương trình rẽ nhánh dưới đây. Chương trình 1 đặt age = 10, Chương trình 2 đặt height_group = 160. Kết quả in ra lần lượt của Chương trình 1 và Chương trình 2 là gì?',
    figureUrls: [FIG('c1_p21_ifelse_waterpark'), FIG('c1_p24_elseif_height')],
    options: [
      {
        letter: 'A',
        text: 'CT1: "You can play water games" · CT2: "Stand in Row 1"',
      },
      {
        letter: 'B',
        text: 'CT1: "You can\'t play water games" · CT2: "Stand in Row 2"',
      },
      {
        letter: 'C',
        text: 'CT1: "You can\'t play water games" · CT2: "Stand in Row 3"',
      },
      {
        letter: 'D',
        text: 'CT1: "You can play water games" · CT2: "Stand in Row 2"',
      },
    ],
    correctAnswer: 'B',
    explanationVi:
      'CT1: age = 10 không nhỏ hơn 8 nên chạy nhánh else → "You can\'t play water games". CT2: height_group = 160 ≠ 150, sang else if thấy 160 = 160 đúng nên in "Stand in Row 2" và bỏ qua nhánh else.',
    commonMistakeVi:
      'Đọc nhầm dấu < thành > ở điều kiện age < 8 hoặc tưởng nhánh else cuối cùng của CT2 vẫn chạy thêm.',
  }),

  // =========================================================================
  // CHƯƠNG 2: VÒNG LẶP & ĐIỀU KHIỂN LUỒNG (6 câu)
  // =========================================================================
  makeCurriculumQuestion('ch2', 27, {
    id: 'blk_cur_c2_q1',
    number: 7,
    topic: 'loops',
    difficulty: 'basic',
    prompt:
      'Quan sát chương trình vòng lặp dưới đây. Dãy số nào sẽ được in ra trên màn hình?',
    figureUrls: [FIG('c2_p27_repeat_odd')],
    options: [
      { letter: 'A', text: '1, 2, 3, 4, 5' },
      { letter: 'B', text: '1, 3, 5, 7, 9' },
      { letter: 'C', text: '2, 4, 6, 8, 10' },
      { letter: 'D', text: '3, 5, 7, 9, 11' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Count bắt đầu từ 1. Vòng lặp chạy 5 lần, mỗi lần IN Count trước rồi mới tăng Count thêm 2 → in ra 5 số lẻ đầu tiên: 1, 3, 5, 7, 9.',
    commonMistakeVi:
      'Cộng 2 trước khi in nên chọn nhầm D (3, 5, 7, 9, 11).',
  }),
  makeCurriculumQuestion('ch2', 28, {
    id: 'blk_cur_c2_q2',
    number: 8,
    topic: 'loops',
    difficulty: 'basic',
    prompt:
      'Đoạn chương trình Blockly nào dưới đây in ra chính xác dãy 5 số chẵn: 2, 4, 6, 8, 10?',
    options: [
      { letter: 'A', imageUrl: FIG('c2_p27_repeat_1_5') },
      { letter: 'B', imageUrl: FIG('c2_p27_repeat_odd') },
      { letter: 'C', imageUrl: FIG('c2_p28_while_even') },
      { letter: 'D', imageUrl: FIG('c2_p31_until_mult5') },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Phương án C đặt Count = 2, lặp khi Count ≤ 10, in Count rồi change Count by 2 nên in đúng 2, 4, 6, 8, 10.',
    commonMistakeVi:
      'Nhìn nhầm bước nhảy hoặc điều kiện dừng của repeat until trong D (D in các bội của 5: 5, 10, 15, 20, 25, 30).',
  }),
  makeCurriculumQuestion('ch2', 30, {
    id: 'blk_cur_c2_q3',
    number: 9,
    topic: 'loops',
    difficulty: 'intermediate',
    prompt:
      'So sánh hai chương trình dùng "repeat while" và "repeat until" dưới đây. Nhận xét nào là CHÍNH XÁC nhất?',
    figureUrls: [FIG('c2_p30_while_3'), FIG('c2_p30_until_3')],
    options: [
      {
        letter: 'A',
        text: 'Cả hai đều in "I love Coding!" đúng 3 lần và dừng khi Count = 4',
      },
      {
        letter: 'B',
        text: 'repeat while in 3 lần, còn repeat until in 4 lần',
      },
      {
        letter: 'C',
        text: 'repeat while in 3 lần, còn repeat until không chạy lần nào',
      },
      {
        letter: 'D',
        text: 'repeat until chạy vô hạn vì Count bắt đầu từ 1',
      },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Với Count = 1, 2, 3: điều kiện (Count ≤ 3) đúng nên repeat while chạy 3 lần; đồng thời điều kiện (Count > 3) sai nên repeat until cũng chạy đúng 3 lần. Khi Count lên 4, cả hai vòng lặp đều dừng.',
    commonMistakeVi:
      'Nghĩ rằng repeat until Count > 3 sẽ dừng ngay khi Count = 3 (nhầm > với ≥).',
  }),
  makeCurriculumQuestion('ch2', 31, {
    id: 'blk_cur_c2_q4',
    number: 10,
    topic: 'loops',
    difficulty: 'intermediate',
    prompt:
      'Chạy chương trình có lệnh "break out of loop" dưới đây. Toàn bộ kết quả in ra theo đúng thứ tự là gì?',
    figureUrls: [FIG('c2_p31_break_out')],
    options: [
      { letter: 'A', text: '1, 2, 3, Outside Loop, 3' },
      { letter: 'B', text: '1, 2, Outside Loop, 3' },
      { letter: 'C', text: '1, 2, Outside Loop, 2' },
      { letter: 'D', text: '1, 2, 3, 4, 5, Outside Loop, 6' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Lần 1: in 1 → Count thành 2 (2 ≠ 3). Lần 2: in 2 → Count thành 3 → điều kiện Count = 3 đúng → break out of loop thoát ngay (KHÔNG in 3 bên trong vòng lặp). Ra ngoài in "Outside Loop" rồi in Count hiện tại là 3.',
    commonMistakeVi:
      'Nghĩ rằng số 3 đã được in trước khi break (chọn A) hoặc quên Count đã tăng thành 3 trước lúc thoát (chọn C).',
  }),
  makeCurriculumQuestion('ch2', 33, {
    id: 'blk_cur_c2_q5',
    number: 11,
    topic: 'loops',
    difficulty: 'advanced',
    prompt:
      'Chương trình tính tổng dưới đây chạy xong sẽ in ra giá trị bao nhiêu, và biến Count lúc kết thúc chương trình có giá trị là bao nhiêu?',
    figureUrls: [FIG('c2_p33_sum_1_5')],
    options: [
      { letter: 'A', text: 'In ra 10; Count cuối cùng = 5' },
      { letter: 'B', text: 'In ra 15; Count cuối cùng = 5' },
      { letter: 'C', text: 'In ra 15; Count cuối cùng = 6' },
      { letter: 'D', text: 'In ra 21; Count cuối cùng = 6' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Vòng lặp chạy với Count = 1, 2, 3, 4, 5 nên Sum = 0 + 1 + 2 + 3 + 4 + 5 = 15. Sau khi cộng 5, lệnh cuối thân vòng lặp vẫn tăng Count thành 6; kiểm tra 6 ≤ 5 sai nên thoát và in Sum = 15.',
    commonMistakeVi:
      'Quên rằng để điều kiện Count ≤ 5 trở thành sai thì Count phải tăng lên 6 ở vòng cuối.',
  }),
  makeCurriculumQuestion('ch2', 33, {
    id: 'blk_cur_c2_q6',
    number: 12,
    topic: 'loops',
    difficulty: 'advanced',
    prompt:
      'Xét chương trình đồng hồ đếm ngược Timer Clock dưới đây. Có bao nhiêu dòng được in ra tổng cộng và dòng cuối cùng là gì?',
    figureUrls: [FIG('c2_p33_timer_clock')],
    options: [
      { letter: 'A', text: '10 dòng · dòng cuối là "1"' },
      { letter: 'B', text: '11 dòng · dòng cuối là "Time Out!"' },
      { letter: 'C', text: '12 dòng · dòng cuối là "Time Out!"' },
      { letter: 'D', text: '10 dòng · dòng cuối là "Time Out!"' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Vòng lặp chạy khi Count ≥ 1 nên in đủ 10 số từ 10 giảm về 1 (10 dòng). Khi Count giảm xuống 0 thì thoát vòng lặp và in thêm 1 dòng "Time Out!" → tổng cộng 11 dòng.',
    commonMistakeVi:
      'Tính nhầm vòng lặp in cả số 0 (ra 12 dòng) hoặc quên tính dòng "Time Out!" nằm ngoài vòng lặp.',
  }),

  // =========================================================================
  // CHƯƠNG 3: HÀM (FUNCTIONS) & GIÁ TRỊ TRẢ VỀ (6 câu)
  // =========================================================================
  makeCurriculumQuestion('ch3', 36, {
    id: 'blk_cur_c3_q1',
    number: 13,
    topic: 'functions',
    difficulty: 'basic',
    prompt:
      'Quan sát khối lệnh khai báo hàm PRINT dưới đây. Nếu chương trình CHỈ có duy nhất khối này mà không có khối gọi hàm nào khác, kết quả in ra khi chạy là gì?',
    figureUrls: [FIG('c3_p36_func_print_decl')],
    options: [
      { letter: 'A', text: 'I am learning Functions!' },
      { letter: 'B', text: 'PRINT' },
      { letter: 'C', text: 'Không in ra gì cả' },
      { letter: 'D', text: 'Báo lỗi thiếu biến' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Khối "to PRINT" chỉ là phần khai báo/định nghĩa hàm (Function Declaration & Definition). Thân hàm chỉ thực thi khi có lệnh gọi hàm "PRINT" ở chương trình chính.',
    commonMistakeVi:
      'Nghĩ rằng cứ kéo khối "to PRINT" ra màn hình là lệnh print bên trong sẽ tự động chạy ngay.',
  }),
  makeCurriculumQuestion('ch3', 40, {
    id: 'blk_cur_c3_q2',
    number: 14,
    topic: 'functions',
    difficulty: 'basic',
    prompt:
      'Quan sát chương trình sử dụng hàm SUM có hai tham số đầu vào A và B dưới đây. Kết quả in ra màn hình là bao nhiêu?',
    figureUrls: [FIG('c3_p40_func_sum_inputs')],
    options: [
      { letter: 'A', text: '31' },
      { letter: 'B', text: '43' },
      { letter: 'C', text: '1231' },
      { letter: 'D', text: '19' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối gọi "SUM with: A = 12, B = 31" truyền 12 vào A và 31 vào B. Bên trong hàm tính Sum = 12 + 31 = 43 rồi in 43.',
    commonMistakeVi:
      'Nhầm phép cộng số học A + B với ghép chuỗi (1231) hoặc nhầm với ví dụ trang 37 (12 + 19 = 31).',
  }),
  makeCurriculumQuestion('ch3', 41, {
    id: 'blk_cur_c3_q3',
    number: 15,
    topic: 'functions',
    difficulty: 'intermediate',
    prompt:
      'Trong 4 thiết kế hàm trích từ Giáo án Chương 3 dưới đây, hàm nào thuộc loại "Có giá trị trả về (return) VÀ có tham số đầu vào (with: ...)"?',
    options: [
      { letter: 'A', imageUrl: FIG('c3_p37_func_sum_call') },
      { letter: 'B', imageUrl: FIG('c3_p41_func_check_age') },
      { letter: 'C', imageUrl: FIG('c3_p43_func_perimeter_sq') },
      { letter: 'D', imageUrl: FIG('c3_p44_func_perimeter_tri') },
    ],
    correctAnswer: 'D',
    explanationVi:
      'D có cả tham số đầu vào "with: A, B, C" và lệnh "return Sum". (A không tham số không return; B có tham số Age nhưng không return; C có return nhưng không có tham số đầu vào).',
    commonMistakeVi:
      'Chọn nhầm C (hàm Perimeter hình vuông có return nhưng dùng biến toàn cục Side, không có tham số đầu vào).',
  }),
  makeCurriculumQuestion('ch3', 43, {
    id: 'blk_cur_c3_q4',
    number: 16,
    topic: 'functions',
    difficulty: 'intermediate',
    prompt:
      'Quan sát hàm tính chu vi hình vuông và hàm tính bán kính hình tròn dưới đây. Giá trị in ra lần lượt của Hình 1 và Hình 2 là gì?',
    figureUrls: [FIG('c3_p43_func_perimeter_sq'), FIG('c3_p44_func_radius')],
    options: [
      { letter: 'A', text: 'Hình 1: 20 · Hình 2: 22.5' },
      { letter: 'B', text: 'Hình 1: 25 · Hình 2: 22' },
      { letter: 'C', text: 'Hình 1: 20 · Hình 2: 90' },
      { letter: 'D', text: 'Hình 1: 16 · Hình 2: 22.5' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Hình 1: Side = 5 → Perimeter trả về 4 × 5 = 20. Hình 2: Diameter = 45 → RADIUS trả về 45 ÷ 2 = 22.5.',
    commonMistakeVi:
      'Làm tròn sai 45 ÷ 2 thành 22 hoặc nhầm chu vi hình vuông (4 × Side) với diện tích (Side × Side = 25).',
  }),
  makeCurriculumQuestion('ch3', 43, {
    id: 'blk_cur_c3_q5',
    number: 17,
    topic: 'functions',
    difficulty: 'advanced',
    prompt:
      'Giả sử hàm SUM (nhận tham số A, B và trả về A + B) đã được khai báo sẵn. Khi gọi hàm AVERAGE dưới đây, giá trị Avg được in ra là bao nhiêu?',
    figureUrls: [FIG('c3_p43_func_average')],
    options: [
      { letter: 'A', text: '27' },
      { letter: 'B', text: '13' },
      { letter: 'C', text: '13.5' },
      { letter: 'D', text: '14' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Hàm AVERAGE gọi lồng hàm SUM với A = 6, B = 21 → SUM trả về 27. Sau đó chia 2: 27 ÷ 2 = 13.5 và in ra 13.5.',
    commonMistakeVi:
      'Quên thực hiện phép chia ÷ 2 bên ngoài khối SUM hoặc tự ý làm tròn 13.5 thành 13/14.',
  }),
  makeCurriculumQuestion('ch3', 44, {
    id: 'blk_cur_c3_q6',
    number: 18,
    topic: 'functions',
    difficulty: 'advanced',
    prompt:
      'Xét chương trình tính chu vi tam giác dưới đây. Nếu ta đổi lời gọi hàm thành A = 10, B = 5, C = 7 và chạy 2 lần liên tiếp (lần hai với A = 3, B = 4, C = 5), tổng 2 giá trị in ra là bao nhiêu?',
    figureUrls: [FIG('c3_p44_func_perimeter_tri')],
    options: [
      { letter: 'A', text: '22' },
      { letter: 'B', text: '34' },
      { letter: 'C', text: '44' },
      { letter: 'D', text: '12' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Lần gọi 1 trả về 10 + 5 + 7 = 22. Lần gọi 2 trả về 3 + 4 + 5 = 12 (hàm gán mới Sum = A + B + C mỗi lần gọi, không cộng dồn với lần trước). Tổng 2 giá trị là 22 + 12 = 34.',
    commonMistakeVi:
      'Chỉ trả lời kết quả lần 1 (22) mà quên cộng kết quả lần gọi thứ hai (12).',
  }),

  // =========================================================================
  // CHƯƠNG 4: XỬ LÝ CHUỖI KÝ TỰ (STRINGS) (6 câu)
  // =========================================================================
  makeCurriculumQuestion('ch4', 47, {
    id: 'blk_cur_c4_q1',
    number: 19,
    topic: 'text',
    difficulty: 'basic',
    prompt:
      'Quan sát chương trình đo độ dài chuỗi dưới đây. Màn hình sẽ in ra con số nào?',
    figureUrls: [FIG('c4_p47_string_length')],
    options: [
      { letter: 'A', text: '7' },
      { letter: 'B', text: '8' },
      { letter: 'C', text: '9' },
      { letter: 'D', text: 'Angelina' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Chuỗi "Angelina" gồm 8 chữ cái: A-n-g-e-l-i-n-a → length of Name trả về 8.',
    commonMistakeVi:
      'Đếm thiếu một chữ cái hoặc nghĩ chỉ số bắt đầu từ 0 nên trừ đi 1 thành 7.',
  }),
  makeCurriculumQuestion('ch4', 47, {
    id: 'blk_cur_c4_q2',
    number: 20,
    topic: 'text',
    difficulty: 'basic',
    prompt:
      'Trong 4 khối lệnh thao tác với chuỗi dưới đây, khối lệnh nào in ra giá trị logic "true"?',
    options: [
      { letter: 'A', imageUrl: FIG('c4_p47_string_empty_f') },
      { letter: 'B', imageUrl: FIG('c4_p47_string_empty_t') },
      { letter: 'C', imageUrl: FIG('c4_p47_string_length') },
      { letter: 'D', imageUrl: FIG('c1_p18_not_true') },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Ở B, biến Name được gán chuỗi rỗng "" nên khối "Name is empty" trả về true. (A trả về false vì "Angelina" không rỗng; C in số 8; D in false).',
    commonMistakeVi:
      'Nhầm ý nghĩa "is empty" (là rỗng) thành "có nội dung" nên chọn nhầm A.',
  }),
  makeCurriculumQuestion('ch4', 49, {
    id: 'blk_cur_c4_q3',
    number: 21,
    topic: 'text',
    difficulty: 'intermediate',
    prompt:
      'Chạy chương trình dưới đây và người dùng nhập tên là "Minh" vào hộp thoại "Enter Name". Chuỗi nào được in ra màn hình?',
    figureUrls: [FIG('c4_p49_create_text')],
    options: [
      { letter: 'A', text: 'Hello my name is Minh' },
      { letter: 'B', text: 'Enter Name Minh' },
      { letter: 'C', text: 'Hello my name is Name' },
      { letter: 'D', text: 'Minh Hello my name is' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Khối prompt for text lưu chuỗi người dùng nhập ("Minh") vào biến Name. Khối create text with nối "Hello my name is " với giá trị của biến Name → "Hello my name is Minh".',
    commonMistakeVi:
      'In tên biến "Name" thay vì giá trị lưu bên trong biến Name (chọn nhầm C).',
  }),
  makeCurriculumQuestion('ch4', 50, {
    id: 'blk_cur_c4_q4',
    number: 22,
    topic: 'text',
    difficulty: 'intermediate',
    prompt:
      'Cho chuỗi text = "Today is a cloudy day. I like sunny days." (có 1 dấu cách sau dấu chấm). Khi chạy chương trình cắt chuỗi dưới đây, kết quả in ra là gì?',
    figureUrls: [FIG('c4_p50_substring_1')],
    options: [
      { letter: 'A', text: 'Today is a cloudy day' },
      { letter: 'B', text: 'Today is a cloudy day.' },
      { letter: 'C', text: 'Today is a cloudy day. I' },
      { letter: 'D', text: 'I like sunny days.' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Đếm từ 1 (kể cả khoảng trắng): "Today"(5) + " "(1) + "is"(2) + " "(1) + "a"(1) + " "(1) + "cloudy"(6) + " "(1) + "day"(3) + "."(1) = 22. Do get substring lấy bao gồm cả vị trí #22 nên in đúng "Today is a cloudy day.".',
    commonMistakeVi:
      'Quên đếm các dấu cách giữa các từ hoặc quên dấu chấm ở vị trí thứ 22.',
  }),
  makeCurriculumQuestion('ch4', 50, {
    id: 'blk_cur_c4_q5',
    number: 23,
    topic: 'text',
    difficulty: 'advanced',
    prompt:
      'Vẫn với chuỗi "Today is a cloudy day. I like sunny days.", muốn cắt ra ĐÚNG câu thứ hai "I like sunny days." (không dư khoảng trắng ở đầu), chương trình nào sau đây đúng?',
    options: [
      { letter: 'A', imageUrl: FIG('c4_p50_substring_1') },
      { letter: 'B', imageUrl: FIG('c4_p50_substring_2') },
      { letter: 'C', imageUrl: FIG('c4_p49_create_text') },
      { letter: 'D', imageUrl: FIG('c4_p51_combine_name_age') },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Dấu chấm nằm ở vị trí #22, khoảng trắng sau dấu chấm ở vị trí #23, chữ "I" bắt đầu ở vị trí #24. Do đó B (from letter # 24 to last letter) cắt chính xác "I like sunny days.".',
    commonMistakeVi:
      'Bắt đầu từ vị trí #23 (sẽ bị dính một dấu cách ở đầu) hoặc nhầm sang câu 1 (A).',
  }),
  makeCurriculumQuestion('ch4', 51, {
    id: 'blk_cur_c4_q6',
    number: 24,
    topic: 'text',
    difficulty: 'advanced',
    prompt:
      'Chạy chương trình nhập 3 số dưới đây với lần lượt A = 12, B = 8, C = 15. Chương trình sẽ in ra dòng nào?',
    figureUrls: [FIG('c4_p51_sum_3_inputs')],
    options: [
      { letter: 'A', text: 'The Sum is 12815' },
      { letter: 'B', text: 'The Sum is 35' },
      { letter: 'C', text: '35' },
      { letter: 'D', text: 'The Sum is A+B+C' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Vì cả A, B, C đều dùng "prompt for number" nên chúng là kiểu số: Sum = 12 + 8 + 15 = 35. Sau đó khối create text with nối "The Sum is " với 35 → "The Sum is 35".',
    commonMistakeVi:
      'Nhầm phép cộng 3 số với ghép chuỗi (12815) hoặc quên phần chữ "The Sum is ".',
  }),

  // =========================================================================
  // CHƯƠNG 5: DANH SÁCH (LISTS) & DUYỆT PHẦN TỬ (6 câu)
  // =========================================================================
  makeCurriculumQuestion('ch5', 55, {
    id: 'blk_cur_c5_q1',
    number: 25,
    topic: 'lists',
    difficulty: 'basic',
    prompt:
      'Quan sát 3 khối lệnh tìm kiếm trên danh sách Colours = ["Red", "Yellow", "Red"] dưới đây. Kết quả in ra lần lượt của Hình 1, Hình 2, Hình 3 là gì?',
    figureUrls: [
      FIG('c5_p55_find_first'),
      FIG('c5_p55_find_last'),
      FIG('c5_p56_find_missing'),
    ],
    options: [
      { letter: 'A', text: '1, 3, 0' },
      { letter: 'B', text: '0, 2, -1' },
      { letter: 'C', text: '1, 2, 0' },
      { letter: 'D', text: '1, 3, false' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Blockly đánh số danh sách từ 1: "Red" xuất hiện đầu tiên ở vị trí 1 (Hình 1), cuối cùng ở vị trí 3 (Hình 2). Phần tử "Blue" không có trong Colours nên trả về 0 (Hình 3).',
    commonMistakeVi:
      'Áp dụng chỉ số bắt đầu từ 0 của Python/C++ (chọn B) hoặc nghĩ không tìm thấy sẽ trả về false (chọn D).',
  }),
  makeCurriculumQuestion('ch5', 57, {
    id: 'blk_cur_c5_q2',
    number: 26,
    topic: 'lists',
    difficulty: 'basic',
    prompt:
      'Với danh sách Colours = ["Red", "Yellow", "Blue", "Green"], khối lệnh nào dưới đây sẽ in ra chữ "Yellow"?',
    options: [
      { letter: 'A', imageUrl: FIG('c5_p57_get_first') },
      { letter: 'B', imageUrl: FIG('c5_p57_get_last') },
      { letter: 'C', imageUrl: FIG('c5_p56_get_3') },
      { letter: 'D', imageUrl: FIG('c5_p57_get_from_end') },
    ],
    correctAnswer: 'D',
    explanationVi:
      'Đếm từ cuối danh sách lên: #1 from end = "Green", #2 from end = "Blue", #3 from end = "Yellow". (A in "Red", B in "Green", C in "Blue").',
    commonMistakeVi:
      'Nhầm "get # from end 3" với "get # 3" (đếm từ đầu xuống ra "Blue").',
  }),
  makeCurriculumQuestion('ch5', 58, {
    id: 'blk_cur_c5_q3',
    number: 27,
    topic: 'lists',
    difficulty: 'intermediate',
    prompt:
      'Chạy đoạn chương trình dùng "get and remove first" dưới đây. Hai dòng in ra trên màn hình là gì?',
    figureUrls: [FIG('c5_p58_get_and_remove')],
    options: [
      { letter: 'A', text: 'Dòng 1: Red · Dòng 2: Red, Yellow, Blue, Green' },
      { letter: 'B', text: 'Dòng 1: Red · Dòng 2: Yellow, Blue, Green' },
      { letter: 'C', text: 'Dòng 1: Green · Dòng 2: Red, Yellow, Blue' },
      { letter: 'D', text: 'Dòng 1: Yellow · Dòng 2: Yellow, Blue, Green' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối "get and remove first" vừa trả về phần tử đầu tiên ("Red") để print in ở dòng 1, vừa xóa "Red" khỏi danh sách Colours nên dòng 2 chỉ còn: Yellow, Blue, Green.',
    commonMistakeVi:
      'Quên rằng get and remove làm thay đổi trực tiếp danh sách gốc nên tưởng dòng 2 vẫn còn "Red" (chọn A).',
  }),
  makeCurriculumQuestion('ch5', 60, {
    id: 'blk_cur_c5_q4',
    number: 28,
    topic: 'lists',
    difficulty: 'intermediate',
    prompt:
      'Quan sát chương trình cắt danh sách con (get sub-list) dưới đây. Danh sách SubList được in ra chứa các phần tử nào?',
    figureUrls: [FIG('c5_p60_sublist')],
    options: [
      { letter: 'A', text: '2, 4, 6' },
      { letter: 'B', text: '4, 6' },
      { letter: 'C', text: '4, 6, 8' },
      { letter: 'D', text: '6, 8, 10' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Numbers = [2 (#1), 4 (#2), 6 (#3), 8 (#4), 10 (#5)]. Khối "get sub-list from # 2 to # 4" lấy đầy đủ từ vị trí #2 đến #4 (bao gồm cả 2 đầu) → 4, 6, 8.',
    commonMistakeVi:
      'Bỏ sót phần tử ở vị trí #4 (nhầm với slice của Python) nên chọn nhầm B.',
  }),
  makeCurriculumQuestion('ch5', 61, {
    id: 'blk_cur_c5_q5',
    number: 29,
    topic: 'lists',
    difficulty: 'advanced',
    prompt:
      'Quan sát chương trình chèn phần tử (insert at #) dưới đây. Sau khi chạy xong, danh sách Numbers được in ra là gì và có bao nhiêu phần tử?',
    figureUrls: [FIG('c5_p61_insert_at')],
    options: [
      { letter: 'A', text: '2, 12, 6, 8, 10 (5 phần tử)' },
      { letter: 'B', text: '2, 12, 4, 6, 8, 10 (6 phần tử)' },
      { letter: 'C', text: '2, 4, 12, 6, 8, 10 (6 phần tử)' },
      { letter: 'D', text: '12, 2, 4, 6, 8, 10 (6 phần tử)' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Khối "insert at # 2 as 12" CHÈN số 12 vào vị trí #2 và đẩy số 4, 6, 8, 10 lùi về sau (KHÔNG ghi đè số 4 như khối set). Kết quả: 2, 12, 4, 6, 8, 10 (6 phần tử).',
    commonMistakeVi:
      'Nhầm "insert at" (chèn thêm, tăng độ dài list) với "set #" (ghi đè mất số 4 → chọn nhầm A).',
  }),
  makeCurriculumQuestion('ch5', 63, {
    id: 'blk_cur_c5_q6',
    number: 30,
    topic: 'lists',
    difficulty: 'advanced',
    prompt:
      'Xét chương trình hoàn thiện dãy số tiếng Anh bằng insert at # dưới đây và chương trình remove first ở hình bên cạnh. Nhận xét nào ĐÚNG?',
    figureUrls: [FIG('c5_p63_insert_four'), FIG('c5_p59_remove_first')],
    options: [
      {
        letter: 'A',
        text: 'Hình 1 in: one, two, three, four, five, six · Hình 2 in: 6, 8, 10',
      },
      {
        letter: 'B',
        text: 'Hình 1 in: one, two, three, four, six · Hình 2 in: 6, 8, 10',
      },
      {
        letter: 'C',
        text: 'Hình 1 in: one, two, three, four, five, six · Hình 2 in: 4, 6, 8',
      },
      {
        letter: 'D',
        text: 'Hình 1 in: one, two, three, five, four, six · Hình 2 in: 6, 8, 10',
      },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Hình 1 chèn "four" vào đúng vị trí #4 trước "five" tạo đủ 6 từ: one, two, three, four, five, six. Hình 2 xóa phần tử đầu ("4") khỏi ["4", "6", "8", "10"] nên còn lại 6, 8, 10.',
    commonMistakeVi:
      'Tưởng insert at # 4 ghi đè "five" (B) hoặc tưởng remove first xóa phần tử cuối (C).',
  }),

  // =========================================================================
  // CHƯƠNG 6: TRÒ CHƠI LOGIC, MÊ CUNG & RÙA VẼ HÌNH TURTLE (6 câu)
  // =========================================================================
  makeCurriculumQuestion('ch6', 66, {
    id: 'blk_cur_c6_q1',
    number: 31,
    topic: 'blockly_core',
    difficulty: 'basic',
    prompt:
      'Quan sát bài ghép khối Blockly Puzzle dưới đây (và phần kiến thức Động vật Chương 6). Cặp thuộc tính nào đúng cho Mèo (Cat) và Ong (Bee)?',
    figureUrls: [FIG('c6_p66_puzzle_animals')],
    options: [
      { letter: 'A', text: 'Cat: 4 chân (Whiskers, Fur) · Bee: 6 chân (Stinger, Honey)' },
      { letter: 'B', text: 'Cat: 2 chân (Beak, Fur) · Bee: 4 chân (Stinger, Honey)' },
      { letter: 'C', text: 'Cat: 4 chân (Shell, Fur) · Bee: 6 chân (Feathers, Honey)' },
      { letter: 'D', text: 'Cat: 4 chân (Whiskers, Slime) · Bee: 8 chân (Stinger, Honey)' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Theo Giáo án Chương 6: Snail (0 chân: Shell, Slime), Duck (2 chân: Beak, Feathers), Cat (4 chân: Whiskers, Fur), Bee là côn trùng (6 chân: Stinger, Honey).',
    commonMistakeVi:
      'Nhầm số chân của ong (côn trùng có 6 chân, không phải 4 hay 8 chân).',
  }),
  makeCurriculumQuestion('ch6', 73, {
    id: 'blk_cur_c6_q2',
    number: 32,
    topic: 'blockly_core',
    difficulty: 'basic',
    prompt:
      'Quan sát Màn 4 của Blockly Maze dưới đây. Chuỗi 4 lệnh đặt trong khối "repeat until [đích]" giúp nhân vật leo hết cầu thang là gì?',
    figureUrls: [FIG('c6_p73_maze_stage4')],
    options: [
      { letter: 'A', text: 'move forward → turn right → move forward → turn left' },
      { letter: 'B', text: 'move forward → turn left → move forward → turn right' },
      { letter: 'C', text: 'turn left → move forward → turn left → move forward' },
      { letter: 'D', text: 'move forward → move forward → turn left' },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Nhân vật đang hướng sang phải: tiến 1 bước (move forward), rẽ trái để hướng lên (turn left), tiến 1 bước lên trên (move forward), rồi rẽ phải để quay lại hướng sang phải (turn right) cho bậc tiếp theo.',
    commonMistakeVi:
      'Đảo ngược thứ tự turn left và turn right khiến nhân vật quay xuống dưới thay vì leo lên.',
  }),
  makeCurriculumQuestion('ch6', 78, {
    id: 'blk_cur_c6_q3',
    number: 33,
    topic: 'colour_turtle',
    difficulty: 'intermediate',
    prompt:
      'Khối lệnh Blockly Turtle nào dưới đây vẽ ra một HÌNH NGŨ GIÁC ĐỀU (5 cạnh bằng nhau)?',
    options: [
      { letter: 'A', imageUrl: FIG('c6_p76_turtle_square') },
      { letter: 'B', imageUrl: FIG('c6_p78_turtle_pentagon') },
      { letter: 'C', imageUrl: FIG('c6_p80_turtle_star') },
      { letter: 'D', imageUrl: FIG('c6_p82_turtle_star_line') },
    ],
    correctAnswer: 'B',
    explanationVi:
      'Đa giác đều 5 cạnh cần lặp 5 lần với góc quay ngoài 360° ÷ 5 = 72° → chính là phương án B. (A vẽ hình vuông 4×90°; C vẽ ngôi sao 5×144°; D vẽ ngôi sao và một đoạn thẳng rời).',
    commonMistakeVi:
      'Chọn nhầm C vì cũng có repeat 5 times nhưng góc quay 144° tạo thành ngôi sao 5 cánh chứ không phải ngũ giác đều.',
  }),
  makeCurriculumQuestion('ch6', 80, {
    id: 'blk_cur_c6_q4',
    number: 34,
    topic: 'colour_turtle',
    difficulty: 'intermediate',
    prompt:
      'Quan sát khối lệnh Turtle vẽ ngôi sao màu vàng dưới đây. Tổng góc mà con rùa đã quay sau khi hoàn thành trọn vẹn 5 lần lặp là bao nhiêu độ?',
    figureUrls: [FIG('c6_p80_turtle_star')],
    options: [
      { letter: 'A', text: '360°' },
      { letter: 'B', text: '540°' },
      { letter: 'C', text: '720°' },
      { letter: 'D', text: '180°' },
    ],
    correctAnswer: 'C',
    explanationVi:
      'Mỗi lần lặp rùa quay phải 144°. Sau 5 lần lặp, tổng góc quay là 5 × 144° = 720° (tương ứng đúng 2 vòng tròn 360° để khép kín ngôi sao 5 cánh).',
    commonMistakeVi:
      'Nghĩ mọi hình khép kín đều có tổng góc quay 360° (chỉ đúng với đa giác lồi không tự cắt).',
  }),
  makeCurriculumQuestion('ch6', 82, {
    id: 'blk_cur_c6_q5',
    number: 35,
    topic: 'colour_turtle',
    difficulty: 'advanced',
    prompt:
      'Quan sát chương trình Turtle có sử dụng "pen up" và "pen down" dưới đây. Tổng độ dài NÉT VẼ (có mực) mà rùa vẽ ra trên màn hình là bao nhiêu pixel?',
    figureUrls: [FIG('c6_p82_turtle_star_line')],
    options: [
      { letter: 'A', text: '270 pixel' },
      { letter: 'B', text: '420 pixel' },
      { letter: 'C', text: '250 pixel' },
      { letter: 'D', text: '170 pixel' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Ngôi sao 5 cánh có 5 nét dài 50px = 250px. Đoạn "move forward by 150" nằm sau "pen up" nên KHÔNG vẽ nét mực. Sau "pen down", rùa vẽ thêm 1 nét dài 20px → tổng nét có mực = 250 + 20 = 270 pixel.',
    commonMistakeVi:
      'Cộng luôn cả 150px lúc đã nhấc bút pen up (cho kết quả sai 420 pixel).',
  }),
  makeCurriculumQuestion('ch6', 83, {
    id: 'blk_cur_c6_q6',
    number: 36,
    topic: 'colour_turtle',
    difficulty: 'advanced',
    prompt:
      'Xét chương trình vòng lặp lồng vẽ nhiều ngôi sao dưới đây. Chương trình vẽ bao nhiêu ngôi sao, ở các vị trí tạo thành hình gì, và lệnh "move forward by 50" được thực thi tổng cộng bao nhiêu lần?',
    figureUrls: [FIG('c6_p83_turtle_4stars')],
    options: [
      { letter: 'A', text: '4 ngôi sao xếp thành 4 góc hình vuông · thực thi 20 lần' },
      { letter: 'B', text: '5 ngôi sao xếp thành ngũ giác · thực thi 20 lần' },
      { letter: 'C', text: '4 ngôi sao xếp thẳng hàng · thực thi 9 lần' },
      { letter: 'D', text: '20 ngôi sao nhỏ · thực thi 20 lần' },
    ],
    correctAnswer: 'A',
    explanationVi:
      'Vòng lặp ngoài chạy 4 lần, mỗi lần vẽ 1 ngôi sao (vòng lặp trong 5 lần × 50px), sau đó nhấc bút tiến 150px và quay phải 90° → 4 ngôi sao nằm ở 4 đỉnh hình vuông cạnh 150px. Tổng số lần chạy move forward 50 là 4 × 5 = 20 lần.',
    commonMistakeVi:
      'Cộng số lần lặp (4 + 5 = 9) thay vì nhân (4 × 5 = 20) khi gặp vòng lặp lồng nhau.',
  }),
];

export const BLOCKLY_CURRICULUM_MAP = new Map<string, Question>(
  BLOCKLY_CURRICULUM_QUESTIONS.map((q) => [q.id, q])
);

export function getQuestionsByBlocklyChapter(chapterId: BlocklyChapterId): Question[] {
  return BLOCKLY_CURRICULUM_QUESTIONS.filter(
    (q) => BLOCKLY_CURRICULUM_QUESTION_META[q.id]?.chapterId === chapterId
  );
}
