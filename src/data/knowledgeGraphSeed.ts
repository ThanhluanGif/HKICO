import type {
  KnowledgeTopicNode,
  SkillEdge,
  SkillNode,
} from '../types/knowledgeGraph';

/**
 * 9 chủ đề kiến thức lớn, ánh xạ 1-1 với TopicCategory hiện có trong hệ thống.
 */
export const KNOWLEDGE_TOPICS: KnowledgeTopicNode[] = [
  {
    id: 'blockly_core',
    name: 'Nền tảng môi trường & cú pháp',
    description:
      'Sân khấu/sự kiện Scratch, kiến trúc khối Blockly & XML, cú pháp chạy chương trình và OOP Python.',
    order: 1,
  },
  {
    id: 'variables',
    name: 'Biến & trạng thái chương trình',
    description: 'Khởi tạo, gán giá trị, lần vết thay đổi biến và phạm vi biến.',
    order: 2,
  },
  {
    id: 'math',
    name: 'Toán học, toán tử & ngẫu nhiên',
    description:
      'Phép toán số học, chia lấy dư, thứ tự ưu tiên toán tử, bitwise và hàm toán học.',
    order: 3,
  },
  {
    id: 'logic',
    name: 'Logic & rẽ nhánh điều kiện',
    description:
      'So sánh, biểu thức Boolean (AND/OR/NOT), nhánh if/else if/else và cảm biến.',
    order: 4,
  },
  {
    id: 'loops',
    name: 'Vòng lặp & điều khiển luồng',
    description:
      'Vòng lặp đếm, vòng lặp có điều kiện, vòng lặp lồng nhau và ngắt/tiếp tục lặp.',
    order: 5,
  },
  {
    id: 'text',
    name: 'Xử lý chuỗi văn bản',
    description:
      'Nối chuỗi, độ dài, tách/cắt chuỗi con, tìm kiếm và định dạng ký tự.',
    order: 6,
  },
  {
    id: 'lists',
    name: 'Danh sách & cấu trúc dữ liệu',
    description:
      'Chỉ số phần tử, thêm/xóa/duyệt danh sách, Tuple, Set và Dictionary.',
    order: 7,
  },
  {
    id: 'functions',
    name: 'Hàm, truyền tin & đệ quy',
    description:
      'Broadcast/Khối của tôi, định nghĩa hàm có tham số, giá trị trả về và đệ quy.',
    order: 8,
  },
  {
    id: 'colour_turtle',
    name: 'Tọa độ, hình học, màu sắc & Turtle',
    description:
      'Hệ tọa độ sân khấu, bút vẽ Pen, hình đa giác, màu RGB/Hex và điều hướng mê cung.',
    order: 9,
  },
];

/**
 * 33 kỹ năng chấm được thuộc 3 nhóm thi HKICO 2026:
 * - Nhóm A (Lớp 2–4, Scratch): 11 kỹ năng
 * - Nhóm B (Lớp 5–7, Blockly): 12 kỹ năng (ưu tiên giai đoạn đầu)
 * - Nhóm C (Lớp 8–12, Python): 10 kỹ năng
 */
export const KNOWLEDGE_GRAPH_SKILLS: SkillNode[] = [
  // ===================== NHÓM A: SCRATCH (Lớp 2–4) =====================
  {
    id: 'scr_core_events',
    name: 'Sự kiện khởi chạy & nhóm khối Scratch',
    topicId: 'blockly_core',
    description:
      'Nhận diện nhóm khối Scratch 3.0, khối mũ sự kiện (cờ xanh, phím bấm, nhấn nhân vật) và vòng đời chương trình.',
    groups: ['A'],
    subject: 'scratch',
    order: 1,
    keywords: [
      'green flag',
      'event',
      'when',
      'key',
      'clicked',
      'category',
      'version',
      'scratch',
      'sound',
      'backdrop',
      'sự kiện',
      'cờ xanh',
    ],
  },
  {
    id: 'scr_core_clones',
    name: 'Nhân vật & bản sao (Clone)',
    topicId: 'blockly_core',
    description:
      'Tạo, đếm, điều khiển và xóa bản sao (clone) của nhân vật trên sân khấu Scratch.',
    groups: ['A'],
    subject: 'scratch',
    order: 2,
    keywords: ['clone', 'bản sao', 'myself', 'delete this clone', 'when i start as a clone'],
  },
  {
    id: 'scr_stage_coords',
    name: 'Tọa độ sân khấu, chuyển động & ngoại hình',
    topicId: 'colour_turtle',
    description:
      'Đọc và tính tọa độ (x, y), hướng quay, bước di chuyển, kích thước và hiển thị nhân vật.',
    groups: ['A'],
    subject: 'scratch',
    order: 3,
    keywords: [
      'stage',
      'coordinate',
      'x:',
      'y:',
      'move',
      'glide',
      'direction',
      'turn',
      'size',
      'costume',
      'show',
      'hide',
      'tọa độ',
      'sân khấu',
      'di chuyển',
    ],
  },
  {
    id: 'scr_pen_geometry',
    name: 'Bút vẽ Pen & hình học trên sân khấu',
    topicId: 'colour_turtle',
    description:
      'Sử dụng lệnh bút vẽ (pen down/up, stamp, đổi màu) để vẽ đa giác, hình xoay và hoa văn.',
    groups: ['A'],
    subject: 'scratch',
    order: 4,
    keywords: [
      'pen',
      'stamp',
      'draw',
      'polygon',
      'square',
      'hexagon',
      'triangle',
      'spiral',
      'rosette',
      'bút vẽ',
      'vẽ hình',
      'đa giác',
    ],
  },
  {
    id: 'scr_var_state',
    name: 'Biến & lần vết giá trị trong Scratch',
    topicId: 'variables',
    description:
      'Đặt giá trị biến (set), thay đổi biến (change by) và lần vết kết quả sau chuỗi lệnh.',
    groups: ['A'],
    subject: 'scratch',
    order: 5,
    keywords: ['variable', 'set ', 'change ', 'biến', 'giá trị'],
  },
  {
    id: 'scr_math_ops',
    name: 'Phép toán số học & chọn ngẫu nhiên (Scratch)',
    topicId: 'math',
    description:
      'Tính biểu thức cộng/trừ/nhân/chia, phép chia lấy dư (mod), làm tròn và pick random.',
    groups: ['A'],
    subject: 'scratch',
    order: 6,
    keywords: ['operator', 'mod', 'round', 'random', 'abs', 'sqrt', 'phép toán', 'ngẫu nhiên'],
  },
  {
    id: 'scr_logic_if',
    name: 'Điều kiện nếu-thì & cảm biến (Sensing)',
    topicId: 'logic',
    description:
      'Đọc biểu thức đúng/sai, phép so sánh, logic AND/OR/NOT, khối chạm màu/chạm cạnh và nhánh if-else.',
    groups: ['A'],
    subject: 'scratch',
    order: 7,
    keywords: [
      'if',
      'else',
      'touching',
      'sensing',
      'and',
      'or',
      'not',
      'boolean',
      'logical',
      'greater',
      'smaller',
      'điều kiện',
      'cảm biến',
    ],
  },
  {
    id: 'scr_loop_repeat',
    name: 'Vòng lặp đếm & lặp lồng nhau (Scratch)',
    topicId: 'loops',
    description:
      'Đếm số lần thực thi trong repeat, forever, repeat until và vòng lặp lồng nhau.',
    groups: ['A'],
    subject: 'scratch',
    order: 8,
    keywords: ['repeat', 'forever', 'until', 'loop', 'how many times', 'vòng lặp', 'lặp'],
  },
  {
    id: 'scr_text_join',
    name: 'Hỏi-đáp & nối chuỗi trong Scratch',
    topicId: 'text',
    description:
      'Dùng khối ask/answer, ghép chuỗi join, lấy ký tự thứ i và tính độ dài chuỗi.',
    groups: ['A'],
    subject: 'scratch',
    order: 9,
    keywords: ['join', 'letter', 'length of', 'ask', 'answer', 'say', 'chuỗi', 'nối chuỗi'],
  },
  {
    id: 'scr_func_broadcast',
    name: 'Phát tin (Broadcast), đồng bộ thời gian & Khối của tôi',
    topicId: 'functions',
    description:
      'Phối hợp nhiều nhân vật qua broadcast/when I receive, khối wait/timer và tự tạo My Blocks.',
    groups: ['A'],
    subject: 'scratch',
    order: 10,
    keywords: ['broadcast', 'receive', 'my blocks', 'define', 'timer', 'wait', 'phát tin', 'khối của tôi'],
  },
  {
    id: 'scr_list_ops',
    name: 'Danh sách (List) cơ bản trong Scratch',
    topicId: 'lists',
    description:
      'Thêm, xóa, chèn, đếm độ dài và truy cập phần tử theo vị trí trong Scratch List.',
    groups: ['A'],
    subject: 'scratch',
    order: 11,
    keywords: ['list', 'add ', 'delete ', 'item ', 'length of', 'danh sách'],
  },

  // ===================== NHÓM B: BLOCKLY (Lớp 5–7 — Ưu tiên) =====================
  {
    id: 'blk_core_workspace',
    name: 'Kiến trúc khối Blockly, Mutator & XML',
    topicId: 'blockly_core',
    description:
      'Hiểu danh mục khối Blockly, khớp nối hình học, nút bánh răng Mutator và cấu trúc XML.',
    groups: ['B'],
    subject: 'blockly',
    order: 12,
    keywords: [
      'category',
      'mutator',
      'xml',
      'maintained',
      'google',
      'gap',
      'blockly',
      'bánh răng',
      'danh mục',
    ],
  },
  {
    id: 'blk_code_equiv',
    name: 'Đối chiếu khối Blockly với mã nguồn tương đương',
    topicId: 'blockly_core',
    description:
      'Chuyển đổi và kiểm chứng tính tương đương giữa khối Blockly và mã JavaScript/Python sinh ra.',
    groups: ['B'],
    subject: 'blockly',
    order: 13,
    keywords: [
      'javascript',
      'equivalent',
      'same as',
      'respective code',
      'window.alert',
      'script',
      'tương đương',
      'mã nguồn',
    ],
  },
  {
    id: 'blk_var_trace',
    name: 'Biến & lần vết trạng thái Blockly',
    topicId: 'variables',
    description:
      'Nhận diện biến, cập nhật giá trị tuần tự (set/change) và lần vết từng bước chạy.',
    groups: ['B'],
    subject: 'blockly',
    order: 14,
    keywords: ['variable', 'count', 'item', 'set ', 'change ', 'biến', 'gán'],
  },
  {
    id: 'blk_math_random',
    name: 'Toán học, chia lấy dư & số ngẫu nhiên (Blockly)',
    topicId: 'math',
    description:
      'Đánh giá biểu thức toán học, chia lấy dư (remainder), hàm số (even/odd/prime/round) và khoảng ngẫu nhiên.',
    groups: ['B'],
    subject: 'blockly',
    order: 15,
    keywords: [
      'remainder',
      'random',
      'prime',
      'even',
      'odd',
      'round',
      'constrain',
      'sum',
      'average',
      'math',
      'chia lấy dư',
      'ngẫu nhiên',
    ],
  },
  {
    id: 'blk_logic_branch',
    name: 'Logic Boolean & rẽ nhánh if / else if (Blockly)',
    topicId: 'logic',
    description:
      'Xác định nhánh thực thi trong if / else if / else, phép so sánh, AND/OR/NOT và toán tử 3 ngôi.',
    groups: ['B'],
    subject: 'blockly',
    order: 16,
    keywords: ['if', 'else', 'boolean', 'true', 'false', 'and', 'or', 'not', 'test', 'điều kiện', 'rẽ nhánh'],
  },
  {
    id: 'blk_loop_count',
    name: 'Vòng lặp đếm (count with / repeat) & tích lũy',
    topicId: 'loops',
    description:
      'Lần vết vòng lặp đếm theo bước nhảy (from-to-by), lặp N lần và tính tổng/biến tích lũy.',
    groups: ['B'],
    subject: 'blockly',
    order: 17,
    keywords: ['count with', 'repeat', 'times', 'for each', 'loop', 'step', 'vòng lặp đếm', 'tích lũy'],
  },
  {
    id: 'blk_loop_nested',
    name: 'Vòng lặp lồng nhau, while/until & break/continue',
    topicId: 'loops',
    description:
      'Phân tích vòng lặp có điều kiện while/until, vòng lặp lồng nhau và lệnh thoát sớm break/continue.',
    groups: ['B'],
    subject: 'blockly',
    order: 18,
    keywords: ['while', 'until', 'break', 'continue', 'nested', 'infinite', 'lồng nhau', 'thoát lặp'],
  },
  {
    id: 'blk_text_ops',
    name: 'Xử lý chuỗi văn bản trong Blockly',
    topicId: 'text',
    description:
      'Nối chuỗi, tính độ dài, cắt chuỗi con (get substring), tìm vị trí ký tự (1-based) và đổi kiểu chữ.',
    groups: ['B'],
    subject: 'blockly',
    order: 19,
    keywords: [
      'text',
      'substring',
      'letter #',
      'uppercase',
      'lowercase',
      'trim',
      'find',
      'prompt',
      'length',
      'chuỗi',
      'ký tự',
    ],
  },
  {
    id: 'blk_list_ops',
    name: 'Danh sách Blockly: chỉ số (1-based) & duyệt phần tử',
    topicId: 'lists',
    description:
      'Khởi tạo danh sách, truy cập/sửa/xóa phần tử theo chỉ số bắt đầu từ 1 và duyệt bằng for each.',
    groups: ['B'],
    subject: 'blockly',
    order: 20,
    keywords: ['list', 'in list', 'get #', 'for each', 'length', 'empty', 'first', 'last', 'danh sách', 'chỉ số'],
  },
  {
    id: 'blk_list_transform',
    name: 'Biến đổi danh sách: cắt sub-list, sắp xếp & tách/gộp',
    topicId: 'lists',
    description:
      'Lấy danh sách con (sub-list), sắp xếp tăng/giảm, chuyển đổi giữa text và list bằng delimiter.',
    groups: ['B'],
    subject: 'blockly',
    order: 21,
    keywords: ['sub-list', 'sort', 'delimiter', 'make list from text', 'make text from list', 'reverse', 'sắp xếp', 'tách'],
  },
  {
    id: 'blk_turtle_colour',
    name: 'Màu sắc RGB/Hex, vẽ Turtle & đường đi mê cung',
    topicId: 'colour_turtle',
    description:
      'Đọc mã màu RGB/Hex, trộn màu (blend), lần vết góc quay Turtle và tìm đường đi trong mê cung.',
    groups: ['B'],
    subject: 'blockly',
    order: 22,
    keywords: ['colour', 'color', 'rgb', 'hex', 'blend', 'turtle', 'maze', 'star', 'parabola', 'màu', 'mê cung'],
  },
  {
    id: 'blk_func_params',
    name: 'Hàm (Functions) có tham số & giá trị trả về trong Blockly',
    topicId: 'functions',
    description:
      'Đọc định nghĩa hàm Blockly, truyền tham số đầu vào, câu lệnh return và lần vết lời gọi hàm.',
    groups: ['B'],
    subject: 'blockly',
    order: 23,
    keywords: ['function', 'return', 'parameter', 'call', 'procedure', 'hàm', 'tham số', 'trả về'],
  },

  // ===================== NHÓM C: PYTHON (Lớp 8–12) =====================
  {
    id: 'py_core_syntax',
    name: 'Cú pháp Python 3, kiểu dữ liệu & xuất/nhập',
    topicId: 'blockly_core',
    description:
      'Cú pháp thụt lề, hàm print/input, kiểu dữ liệu cơ bản (int, float, str, bool, None) và chạy script.',
    groups: ['C'],
    subject: 'python',
    order: 24,
    keywords: ['print', 'input', 'syntax', 'type(', 'indent', 'comment', 'script.py', 'cú pháp', 'kiểu dữ liệu'],
  },
  {
    id: 'py_var_scope',
    name: 'Biến, ép kiểu, tham chiếu & phạm vi (Scope)',
    topicId: 'variables',
    description:
      'Quy tắc đặt tên biến, ép kiểu, gán đa biến, tham chiếu đối tượng và phạm vi local/global.',
    groups: ['C'],
    subject: 'python',
    order: 25,
    keywords: ['variable', 'global', 'local', 'scope', 'cast', 'int(', 'str(', 'reference', 'phạm vi', 'biến'],
  },
  {
    id: 'py_math_operators',
    name: 'Toán tử số học (//, %, **), bitwise & độ ưu tiên',
    topicId: 'math',
    description:
      'Phân biệt chia nguyên //, chia thực /, lũy thừa **, phép toán bit (&, |, ^, <<, >>) và thứ tự ưu tiên.',
    groups: ['C'],
    subject: 'python',
    order: 26,
    keywords: [
      'precedence',
      'bitwise',
      'binary',
      '//',
      '**',
      '%',
      'operator',
      'math.',
      'toán tử',
      'nhị phân',
      'ưu tiên',
    ],
  },
  {
    id: 'py_logic_boolean',
    name: 'Biểu thức Boolean, if/elif/else & ngắn mạch',
    topicId: 'logic',
    description:
      'Đánh giá truthy/falsy, so sánh chuỗi/số, toán tử logic and/or/not, is/== và cấu trúc if/elif/else.',
    groups: ['C'],
    subject: 'python',
    order: 27,
    keywords: ['if', 'elif', 'else', 'true', 'false', 'boolean', 'and', 'or', 'not', '==', 'is ', 'in '],
  },
  {
    id: 'py_loop_for_while',
    name: 'Vòng lặp for/range, while & điều khiển luồng Python',
    topicId: 'loops',
    description:
      'Lần vết range(start, stop, step), vòng lặp for/while, break/continue/else sau vòng lặp và lặp lồng nhau.',
    groups: ['C'],
    subject: 'python',
    order: 28,
    keywords: ['for ', 'while ', 'range(', 'break', 'continue', 'loop', 'vòng lặp'],
  },
  {
    id: 'py_str_slice_methods',
    name: 'Chuỗi Python: Slicing, định dạng & phương thức',
    topicId: 'text',
    description:
      'Truy cập chỉ số âm, slicing [start:stop:step], f-string/format và các method chuỗi (split, join, upper, replace).',
    groups: ['C'],
    subject: 'python',
    order: 29,
    keywords: [
      'string',
      'slice',
      'upper',
      'lower',
      'capitalize',
      'split',
      'join',
      'replace',
      'strip',
      'format',
      'chuỗi',
    ],
  },
  {
    id: 'py_list_collections',
    name: 'Cấu trúc dữ liệu: List, Tuple, Set & Dictionary',
    topicId: 'lists',
    description:
      'Thao tác trên list/tuple/set/dict, tính mutable/immutable, slicing danh sách và list comprehension.',
    groups: ['C'],
    subject: 'python',
    order: 30,
    keywords: [
      'list',
      'tuple',
      'set',
      'dict',
      'dictionary',
      'append',
      'pop',
      'comprehension',
      'mutable',
      'immutable',
      'danh sách',
    ],
  },
  {
    id: 'py_func_def_call',
    name: 'Hàm Python: def, tham số mặc định, *args & return',
    topicId: 'functions',
    description:
      'Định nghĩa và gọi hàm, đối số vị trí/từ khóa, tham số mặc định, *args/**kwargs và giá trị trả về.',
    groups: ['C'],
    subject: 'python',
    order: 31,
    keywords: ['def ', 'return', 'args', 'kwargs', 'default', 'parameter', 'function', 'call', 'hàm'],
  },
  {
    id: 'py_func_recursion',
    name: 'Đệ quy & hàm bậc cao (lambda / map / filter)',
    topicId: 'functions',
    description:
      'Lần vết hàm đệ quy có điều kiện dừng, hàm ẩn danh lambda và các hàm bậc cao phổ biến.',
    groups: ['C'],
    subject: 'python',
    order: 32,
    keywords: ['recursion', 'recursive', 'lambda', 'map(', 'filter(', 'factorial', 'fibonacci', 'đệ quy'],
  },
  {
    id: 'py_core_oop_files',
    name: 'Ngoại lệ (try/except), File, Module & OOP cơ bản',
    topicId: 'blockly_core',
    description:
      'Bắt lỗi try/except, nhập module, đọc/ghi tập tin và khái niệm class/object/__init__ trong Python.',
    groups: ['C'],
    subject: 'python',
    order: 33,
    keywords: [
      'class ',
      '__init__',
      'self',
      'object',
      'try',
      'except',
      'import',
      'open(',
      'file',
      'module',
      'oop',
      'exception',
    ],
  },
];

/**
 * 48 cạnh liên kết kiến thức với đủ 4 loại:
 * - prerequisite (đảm bảo DAG không chu trình)
 * - reinforces
 * - extends
 * - sibling (liên kết ngang Scratch <-> Blockly <-> Python)
 */
export const KNOWLEDGE_GRAPH_EDGES: SkillEdge[] = [
  // ---------- PREREQUISITE: Nhóm A (Scratch) ----------
  { id: 'edge_pre_scr_events_coords', from: 'scr_core_events', to: 'scr_stage_coords', type: 'prerequisite' },
  { id: 'edge_pre_scr_coords_pen', from: 'scr_stage_coords', to: 'scr_pen_geometry', type: 'prerequisite' },
  { id: 'edge_pre_scr_events_var', from: 'scr_core_events', to: 'scr_var_state', type: 'prerequisite' },
  { id: 'edge_pre_scr_var_math', from: 'scr_var_state', to: 'scr_math_ops', type: 'prerequisite' },
  { id: 'edge_pre_scr_var_logic', from: 'scr_var_state', to: 'scr_logic_if', type: 'prerequisite' },
  { id: 'edge_pre_scr_coords_loop', from: 'scr_stage_coords', to: 'scr_loop_repeat', type: 'prerequisite' },
  { id: 'edge_pre_scr_loop_pen', from: 'scr_loop_repeat', to: 'scr_pen_geometry', type: 'prerequisite' },
  { id: 'edge_pre_scr_logic_loop', from: 'scr_logic_if', to: 'scr_loop_repeat', type: 'prerequisite' },
  { id: 'edge_pre_scr_events_text', from: 'scr_core_events', to: 'scr_text_join', type: 'prerequisite' },
  { id: 'edge_pre_scr_events_broadcast', from: 'scr_core_events', to: 'scr_func_broadcast', type: 'prerequisite' },
  { id: 'edge_pre_scr_loop_clones', from: 'scr_loop_repeat', to: 'scr_core_clones', type: 'prerequisite' },
  { id: 'edge_pre_scr_var_list', from: 'scr_var_state', to: 'scr_list_ops', type: 'prerequisite' },

  // ---------- PREREQUISITE: Nhóm B (Blockly) ----------
  { id: 'edge_pre_blk_core_var', from: 'blk_core_workspace', to: 'blk_var_trace', type: 'prerequisite' },
  { id: 'edge_pre_blk_core_equiv', from: 'blk_core_workspace', to: 'blk_code_equiv', type: 'prerequisite' },
  { id: 'edge_pre_blk_var_math', from: 'blk_var_trace', to: 'blk_math_random', type: 'prerequisite' },
  { id: 'edge_pre_blk_var_logic', from: 'blk_var_trace', to: 'blk_logic_branch', type: 'prerequisite' },
  { id: 'edge_pre_blk_logic_loop', from: 'blk_logic_branch', to: 'blk_loop_count', type: 'prerequisite' },
  { id: 'edge_pre_blk_loop_nested', from: 'blk_loop_count', to: 'blk_loop_nested', type: 'prerequisite' },
  { id: 'edge_pre_blk_var_text', from: 'blk_var_trace', to: 'blk_text_ops', type: 'prerequisite' },
  { id: 'edge_pre_blk_loop_list', from: 'blk_loop_count', to: 'blk_list_ops', type: 'prerequisite' },
  { id: 'edge_pre_blk_list_transform', from: 'blk_list_ops', to: 'blk_list_transform', type: 'prerequisite' },
  { id: 'edge_pre_blk_loop_turtle', from: 'blk_loop_count', to: 'blk_turtle_colour', type: 'prerequisite' },
  { id: 'edge_pre_blk_var_func', from: 'blk_var_trace', to: 'blk_func_params', type: 'prerequisite' },
  { id: 'edge_pre_blk_logic_func', from: 'blk_logic_branch', to: 'blk_func_params', type: 'prerequisite' },

  // ---------- PREREQUISITE: Nhóm C (Python) ----------
  { id: 'edge_pre_py_syntax_var', from: 'py_core_syntax', to: 'py_var_scope', type: 'prerequisite' },
  { id: 'edge_pre_py_var_math', from: 'py_var_scope', to: 'py_math_operators', type: 'prerequisite' },
  { id: 'edge_pre_py_var_logic', from: 'py_var_scope', to: 'py_logic_boolean', type: 'prerequisite' },
  { id: 'edge_pre_py_logic_loop', from: 'py_logic_boolean', to: 'py_loop_for_while', type: 'prerequisite' },
  { id: 'edge_pre_py_var_str', from: 'py_var_scope', to: 'py_str_slice_methods', type: 'prerequisite' },
  { id: 'edge_pre_py_loop_list', from: 'py_loop_for_while', to: 'py_list_collections', type: 'prerequisite' },
  { id: 'edge_pre_py_logic_func', from: 'py_logic_boolean', to: 'py_func_def_call', type: 'prerequisite' },
  { id: 'edge_pre_py_func_rec', from: 'py_func_def_call', to: 'py_func_recursion', type: 'prerequisite' },
  { id: 'edge_pre_py_func_oop', from: 'py_func_def_call', to: 'py_core_oop_files', type: 'prerequisite' },

  // ---------- EXTENDS (Mở rộng nâng cao trong cùng nhóm hoặc liên nhóm) ----------
  { id: 'edge_ext_scr_loop_to_blk_nested', from: 'scr_loop_repeat', to: 'blk_loop_nested', type: 'extends' },
  { id: 'edge_ext_blk_list_to_py_coll', from: 'blk_list_transform', to: 'py_list_collections', type: 'extends' },
  { id: 'edge_ext_blk_func_to_py_rec', from: 'blk_func_params', to: 'py_func_recursion', type: 'extends' },
  { id: 'edge_ext_blk_text_to_py_str', from: 'blk_text_ops', to: 'py_str_slice_methods', type: 'extends' },

  // ---------- REINFORCES (Củng cố chéo kỹ năng nền) ----------
  { id: 'edge_rei_scr_pen_math', from: 'scr_pen_geometry', to: 'scr_math_ops', type: 'reinforces' },
  { id: 'edge_rei_blk_equiv_logic', from: 'blk_code_equiv', to: 'blk_logic_branch', type: 'reinforces' },
  { id: 'edge_rei_blk_list_text', from: 'blk_list_transform', to: 'blk_text_ops', type: 'reinforces' },
  { id: 'edge_rei_py_list_loop', from: 'py_list_collections', to: 'py_loop_for_while', type: 'reinforces' },

  // ---------- SIBLING (Cùng chủ đề, khác nền tảng A <-> B <-> C) ----------
  { id: 'edge_sib_var_a_b', from: 'scr_var_state', to: 'blk_var_trace', type: 'sibling' },
  { id: 'edge_sib_var_b_c', from: 'blk_var_trace', to: 'py_var_scope', type: 'sibling' },
  { id: 'edge_sib_logic_a_b', from: 'scr_logic_if', to: 'blk_logic_branch', type: 'sibling' },
  { id: 'edge_sib_logic_b_c', from: 'blk_logic_branch', to: 'py_logic_boolean', type: 'sibling' },
  { id: 'edge_sib_loop_a_b', from: 'scr_loop_repeat', to: 'blk_loop_count', type: 'sibling' },
  { id: 'edge_sib_loop_b_c', from: 'blk_loop_count', to: 'py_loop_for_while', type: 'sibling' },
  { id: 'edge_sib_func_a_b', from: 'scr_func_broadcast', to: 'blk_func_params', type: 'sibling' },
  { id: 'edge_sib_func_b_c', from: 'blk_func_params', to: 'py_func_def_call', type: 'sibling' },
];
