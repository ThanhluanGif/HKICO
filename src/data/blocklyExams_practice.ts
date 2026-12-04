import { BlockVisualNode, ExamPaper } from '../types/exam';

/** Compact helpers to build crisp Blockly visual stacks cleanly */
const bSet = (v: string, val: string, isStr = false): BlockVisualNode => ({
  color: 'variables',
  parts: [
    { type: 'label', text: 'set' },
    { type: 'var', text: v },
    { type: 'label', text: 'to' },
    { type: isStr ? 'str' : 'num', text: val },
  ],
});

const bChange = (v: string, delta: string): BlockVisualNode => ({
  color: 'variables',
  parts: [
    { type: 'label', text: 'change' },
    { type: 'var', text: v },
    { type: 'label', text: 'by' },
    { type: 'num', text: delta },
  ],
});

const bPrint = (expr: string, type: 'var' | 'str' | 'num' = 'var'): BlockVisualNode => ({
  color: 'text',
  parts: [
    { type: 'label', text: 'print' },
    { type, text: expr },
  ],
});

const bStmt = (color: BlockVisualNode['color'], text: string): BlockVisualNode => ({
  color,
  parts: [{ type: 'label', text }],
});

/**
 * 5 Official Blockly Practice Exams (IDs 10-14, 100 Questions Q01-Q100)
 * from "HKICO Blockly 50 Questions - Student Practice Book" (Q01-Q50)
 * and "HKICO Blockly Questions 51-100 - Student Practice Book" (Q51-Q100).
 */
export const BLOCKLY_PRACTICE_EXAMS: ExamPaper[] = [
  {
    id: 10,
    subject: 'blockly',
    title: 'Đề số 10 (Luyện tập Blockly Q01–Q20)',
    subtitle: 'Student Practice Book Vol.1 — Text, Variables, Loops & Intro Lists',
    roundType: 'national_final',
    yearLabel: 'Practice Book Q01–Q20',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 1,
    questions: [
      {
        id: 'e10-q1',
        examId: 10,
        number: 1,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What is printed by the following Blockly program?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('text', 'print ( length of "Go west!" )')]],
        },
        options: [
          { letter: 'A', text: '8' },
          { letter: 'B', text: '7' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '9' },
          { letter: 'E', text: 'Go west!' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khối `length of` đếm TẤT CẢ ký tự trong chuỗi `"Go west!"` bao gồm cả dấu cách và dấu chấm than: G(1), o(2), space(3), w(4), e(5), s(6), t(7), !(8) → kết quả là 8.',
        commonMistakeVi: 'Quên đếm dấu cách (ra 7) hoặc quên cả dấu cách lẫn dấu chấm than (ra 6).',
      },
      {
        id: 'e10-q2',
        examId: 10,
        number: 2,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is printed when this program runs?',
        visual: {
          kind: 'blocks',
          stacks: [[bSet('score', '14'), bChange('score', '-5'), bPrint('score')]],
        },
        options: [
          { letter: 'A', text: '19' },
          { letter: 'B', text: '-5' },
          { letter: 'C', text: '9' },
          { letter: 'D', text: '14' },
          { letter: 'E', text: '5' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khởi tạo `score = 14`. Lệnh `change score by -5` cộng thêm -5: `14 + (-5) = 9`. Lệnh `print score` in ra `9`.',
        commonMistakeVi: 'Nhầm `change by -5` thành `set to -5` hoặc cộng nhầm thành 19.',
      },
      {
        id: 'e10-q3',
        examId: 10,
        number: 3,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is printed at the end of this program?',
        visual: {
          kind: 'blocks',
          stacks: [[bSet('coins', '8'), bChange('coins', '3'), bSet('coins', '5'), bPrint('coins')]],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '11' },
          { letter: 'C', text: '16' },
          { letter: 'D', text: '8' },
          { letter: 'E', text: '13' },
        ],
        correctAnswer: 'A',
        explanationVi:
          '`coins` lần lượt là 8 → 11 (`change by 3`), nhưng ngay sau đó khối `set coins to 5` GHI ĐÈ giá trị mới là 5. Vì vậy kết quả in ra là 5.',
        commonMistakeVi: 'Cộng tiếp 5 vào 11 thành 16 do nhầm `set` với `change`.',
      },
      {
        id: 'e10-q4',
        examId: 10,
        number: 4,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What is printed by the following Blockly block?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('text', 'print ( to UPPER CASE "Map 7" )')]],
        },
        options: [
          { letter: 'A', text: 'map 7' },
          { letter: 'B', text: 'Map 7' },
          { letter: 'C', text: 'MAP7' },
          { letter: 'D', text: 'M A P 7' },
          { letter: 'E', text: 'MAP 7' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Khối `to UPPER CASE` chuyển tất cả chữ cái thường thành chữ HOA, giữ nguyên dấu cách và chữ số → `"MAP 7"`.',
        commonMistakeVi: 'Bỏ mất khoảng trắng giữa `MAP` và `7` (chọn nhầm C).',
      },
      {
        id: 'e10-q5',
        examId: 10,
        number: 5,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What is printed when these blocks run?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('word', '"sun"', true),
              bStmt('text', 'print ( create text with [ word, "-", "rise" ] )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'sun rise' },
          { letter: 'B', text: 'word-rise' },
          { letter: 'C', text: 'sun-rise' },
          { letter: 'D', text: 'sun - rise' },
          { letter: 'E', text: 'rise-sun' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `create text with` nối liền các mảnh lại không thêm khoảng trắng: `"sun"` + `"-"` + `"rise"` = `"sun-rise"`.',
        commonMistakeVi: 'Tưởng `create text with` tự thêm dấu cách (D) hoặc in nguyên tên biến `word-rise` (B).',
      },
      {
        id: 'e10-q6',
        examId: 10,
        number: 6,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'What value is printed by this program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('a', '6'),
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'b' },
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'a' },
                ],
              },
              bChange('a', '4'),
              bPrint('b'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10' },
          { letter: 'B', text: '6' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: '24' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Với kiểu số, lệnh `set b to a` sao chép giá trị hiện tại của `a` (là 6) sang `b`. Khi `a` tăng thêm 4 thành 10 sau đó, `b` KHÔNG đổi và vẫn bằng 6.',
        commonMistakeVi: 'Nghĩ rằng `b` liên kết mãi với `a` nên tăng theo lên 10.',
      },
      {
        id: 'e10-q7',
        examId: 10,
        number: 7,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('text', 'print ( length of ( create text with [ "A", " ", "BC" ] ) )')]],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: 'A BC' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Chuỗi ghép được là `"A BC"` gồm 4 ký tự: `A`, `<dấu cách>`, `B`, `C`. Độ dài bằng 4.',
        commonMistakeVi: 'Đếm số mảnh (3 mảnh) hoặc bỏ qua ký tự khoảng trắng `" "` nên ra 3.',
      },
      {
        id: 'e10-q8',
        examId: 10,
        number: 8,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'What is printed by the following program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '4'),
              bStmt('variables', 'set y to ( x × 3 )'),
              bStmt('variables', 'change x by y'),
              bStmt('text', 'print ( x − y )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '12' },
          { letter: 'B', text: '16' },
          { letter: 'C', text: '8' },
          { letter: 'D', text: '0' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'E',
        explanationVi:
          '`x = 4` → `y = 4 × 3 = 12` → `change x by y` làm `x = 4 + 12 = 16` → in `x - y = 16 - 12 = 4`.',
        commonMistakeVi: 'Quên cập nhật `x` nên tính `4 - 12`, hoặc nhầm `change x by y` thành `set x to y` (ra 0).',
      },
      {
        id: 'e10-q9',
        examId: 10,
        number: 9,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What is printed when this loop finishes?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('total', '7'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                  { type: 'label', text: 'times' },
                ],
                children: [bChange('total', '4')],
              },
              bPrint('total'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '19' },
          { letter: 'B', text: '12' },
          { letter: 'C', text: '15' },
          { letter: 'D', text: '23' },
          { letter: 'E', text: '11' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Ban đầu `total = 7`. Lặp 3 lần cộng 4: `7 → 11 → 15 → 19`. Kết quả là 19.',
        commonMistakeVi: 'Quên giá trị khởi đầu 7 (chỉ lấy 3 × 4 = 12).',
      },
      {
        id: 'e10-q10',
        examId: 10,
        number: 10,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'How many times is "Ready" printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '0' },
                  { type: 'label', text: 'times' },
                ],
                children: [bPrint('"Ready"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: 'Forever' },
          { letter: 'D', text: 'Error' },
          { letter: 'E', text: '0' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Vòng lặp `repeat 0 times` không chạy thân vòng lặp lần nào cả, nên `"Ready"` được in 0 lần.',
        commonMistakeVi: 'Tưởng vòng lặp luôn chạy tối thiểu 1 lần hoặc gây lỗi.',
      },
      {
        id: 'e10-q11',
        examId: 10,
        number: 11,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What sequence of numbers is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'k' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '3' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '12' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '4' },
                ],
                children: [bPrint('k')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3, 7, 11, 12' },
          { letter: 'B', text: '3, 7, 11' },
          { letter: 'C', text: '3, 6, 9, 12' },
          { letter: 'D', text: '4, 8, 12' },
          { letter: 'E', text: '3, 7' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Biến `k` bắt đầu từ 3, mỗi bước tăng 4 và dừng khi vượt quá 12: `3 → 7 → 11` (bước tiếp theo là 15 > 12 nên dừng). Kết quả: `3, 7, 11`.',
        commonMistakeVi: 'Tự ý in thêm mốc cuối 12 dù 11 + 4 = 15 ≠ 12.',
      },
      {
        id: 'e10-q12',
        examId: 10,
        number: 12,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What is printed after the while loop ends?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '13'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat while' },
                  { type: 'var', text: 'n > 4' },
                ],
                children: [bChange('n', '-4')],
              },
              bPrint('n'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '9' },
          { letter: 'D', text: '1' },
          { letter: 'E', text: '-3' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Truy vết: n = 13 (>4) → 9 (>4) → 5 (>4) → 1 (1 > 4 sai → dừng). Cuối cùng in `1`.',
        commonMistakeVi: 'Dừng sớm ở n = 5 mà quên rằng 5 vẫn lớn hơn 4 nên còn trừ thêm 4 một lần nữa.',
      },
      {
        id: 'e10-q13',
        examId: 10,
        number: 13,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'How many total lines are printed by this nested loop?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '4' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  {
                    color: 'loops',
                    parts: [
                      { type: 'label', text: 'repeat' },
                      { type: 'num', text: '2' },
                      { type: 'label', text: 'times' },
                    ],
                    children: [bPrint('"A"', 'str')],
                  },
                  bPrint('"B"', 'str'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '12' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '9' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: '16' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Mỗi lượt của vòng lặp ngoài (4 lượt) sẽ in 2 dòng `"A"` và 1 dòng `"B"` → tổng 3 dòng mỗi lượt. Qua 4 lượt: `4 × 3 = 12` dòng.',
        commonMistakeVi: 'Chỉ tính `4 × 2 = 8` (quên `"B"`) hoặc tính `4 × 2 + 1 = 9` (tưởng `"B"` nằm ngoài vòng lặp 4 lần).',
      },
      {
        id: 'e10-q14',
        examId: 10,
        number: 14,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What is printed when this repeat-until loop finishes?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '5'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat until' },
                  { type: 'var', text: 'n ≥ 14' },
                ],
                children: [bChange('n', '4')],
              },
              bPrint('n'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '13' },
          { letter: 'B', text: '17' },
          { letter: 'C', text: '14' },
          { letter: 'D', text: '9' },
          { letter: 'E', text: '21' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '`n` bắt đầu từ 5: `5 (<14) → 9 (<14) → 13 (<14) → 17 (≥14, dừng!)`. In ra `17`.',
        commonMistakeVi: 'Chọn 14 vì nhìn thấy mốc `n ≥ 14`, hoặc dừng ở 13.',
      },
      {
        id: 'e10-q15',
        examId: 10,
        number: 15,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Which condition should fill the blank so that the program prints 17?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '2'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat while' },
                  { type: 'hole', text: '___' },
                ],
                children: [bChange('n', '5')],
              },
              bPrint('n'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'n <= 17' },
          { letter: 'B', text: 'n > 17' },
          { letter: 'C', text: 'n = 17' },
          { letter: 'D', text: 'n < 17' },
          { letter: 'E', text: 'n < 12' },
        ],
        correctAnswer: 'D',
        explanationVi:
          '`n` chạy qua các giá trị: `2 → 7 → 12 → 17`. Để dừng đúng tại 17, điều kiện tiếp tục phải là `n < 17` (nếu dùng `n <= 17` thì tại 17 vẫn chạy thêm 1 lượt thành 22).',
        commonMistakeVi: 'Chọn `n <= 17` khiến kết quả bị vượt lên 22.',
      },
      {
        id: 'e10-q16',
        examId: 10,
        number: 16,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What number must fill the blank so that the final printed value of t is 25?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('t', '1'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'hole', text: '___' },
                  { type: 'label', text: 'times' },
                ],
                children: [bChange('t', '6')],
              },
              bPrint('t'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '5' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: '24' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ta cần `1 + 6 × k = 25` → `6 × k = 24` → `k = 4` lần lặp.',
        commonMistakeVi: 'Quên trừ giá trị khởi tạo 1 nên chia `25 / 6`.',
      },
      {
        id: 'e10-q17',
        examId: 10,
        number: 17,
        topic: 'math',
        difficulty: 'advanced',
        prompt:
          'A program executes `repeat (random integer from -3 to 3) times [ print "Go" ]`. How many of the 7 possible random draws will print 0 lines?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'var', text: 'random integer -3 to 3' },
                  { type: 'label', text: 'times' },
                ],
                children: [bPrint('"Go"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '0' },
          { letter: 'E', text: '7' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '7 số nguyên có thể bốc là `-3, -2, -1, 0, 1, 2, 3`. Khi số lần lặp ≤ 0 (tức là `-3, -2, -1, 0` — có 4 giá trị), vòng lặp `repeat` không chạy lần nào nên in 0 dòng.',
        commonMistakeVi: 'Chỉ tính số `0` (ra 1) mà quên các số âm `-3, -2, -1` cũng chạy 0 lần.',
      },
      {
        id: 'e10-q18',
        examId: 10,
        number: 18,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What is printed by this list length program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set trees to [ "oak", " ", "oak", 0, "elm" ]'),
              bStmt('text', 'print ( length of trees )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: '5' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Danh sách tính mọi phần tử kể cả phần tử trùng (`"oak"`), chuỗi khoảng trắng (`" "`) và số `0`: tổng cộng có 5 phần tử.',
        commonMistakeVi: 'Loại trừ phần tử trùng `"oak"`, số `0` hoặc dấu cách `" "` khỏi độ dài danh sách.',
      },
      {
        id: 'e10-q19',
        examId: 10,
        number: 19,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What is printed when checking if a list containing one empty string is empty?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set box to [ "" ]'),
              bStmt('text', 'print ( box is empty )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'true' },
          { letter: 'B', text: 'false' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: '1' },
          { letter: 'E', text: '""' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Danh sách `[""]` có 1 phần tử (độ dài = 1, phần tử đó là chuỗi rỗng `""`), do đó danh sách KHÔNG rỗng → `box is empty` trả về `false`.',
        commonMistakeVi: 'Thấy chuỗi rỗng `""` bên trong nên tưởng danh sách cũng rỗng (`true`).',
      },
      {
        id: 'e10-q20',
        examId: 10,
        number: 20,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What is printed for the length of this nested list?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set groups to [ [4, 7], [], [2], [8] ]'),
              bStmt('text', 'print ( length of groups )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '5' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'E',
        explanationVi:
          '`length of groups` chỉ đếm số phần tử cấp ngoài cùng của danh sách `groups`: gồm 4 danh sách con `[4, 7]`, `[]`, `[2]`, `[8]` → độ dài là 4.',
        commonMistakeVi: 'Bỏ qua danh sách con rỗng `[]` (ra 3) hoặc đếm tổng các con số bên trong (4, 7, 2, 8).',
      },
    ],
  },
  {
    id: 11,
    subject: 'blockly',
    title: 'Đề số 11 (Luyện tập Blockly Q21–Q40)',
    subtitle: 'Student Practice Book Vol.1 — Lists Operations, Conditions & For-Each Loops',
    roundType: 'national_final',
    yearLabel: 'Practice Book Q21–Q40',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 12,
    questions: [
      {
        id: 'e11-q1',
        examId: 11,
        number: 1,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What is the final list printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 5, 9 ]'),
              bStmt('lists', 'in list nums insert at last as 12'),
              bStmt('lists', 'in list nums remove first'),
              bPrint('nums'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '[5, 9]' },
          { letter: 'B', text: '[5, 12]' },
          { letter: 'C', text: '[12, 9]' },
          { letter: 'D', text: '[9, 12]' },
          { letter: 'E', text: '[5, 9, 12]' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Bắt đầu `[5, 9]` → chèn `12` vào cuối thành `[5, 9, 12]` → xóa phần tử đầu tiên (`5`) còn `[9, 12]`.',
        commonMistakeVi: 'Xóa nhầm phần tử cuối cùng thay vì phần tử đầu tiên.',
      },
      {
        id: 'e11-q2',
        examId: 11,
        number: 2,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What is printed when getting item #3 of the list in Blockly?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set animals to [ "fox", "owl", "yak", "ant" ]'),
              bStmt('text', 'print ( in list animals get # 3 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'fox' },
          { letter: 'B', text: 'owl' },
          { letter: 'C', text: 'ant' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'yak' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Trong Blockly, vị trí phần tử bắt đầu từ 1: #1 = `"fox"`, #2 = `"owl"`, #3 = `"yak"`, #4 = `"ant"`.',
        commonMistakeVi: 'Đếm từ 0 như JavaScript/Python nên chọn nhầm `"ant"` (vị trí thứ 4).',
      },
      {
        id: 'e11-q3',
        examId: 11,
        number: 3,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set vals to [ 2, 5, 8 ]'),
              bStmt('lists', 'in list vals remove first'),
              bStmt('text', 'print ( in list vals get # 2 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'Error' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Sau khi xóa phần tử đầu tiên (`2`), danh sách còn `[5, 8]`, trong đó #1 = `5` và #2 = `8`.',
        commonMistakeVi: 'Quên rằng các chỉ số dịch chuyển sau khi xóa phần tử đầu tiên nên chọn nhầm `5`.',
      },
      {
        id: 'e11-q4',
        examId: 11,
        number: 4,
        topic: 'math',
        difficulty: 'basic',
        prompt:
          'A list is created as `[ random integer from 4 to 5, random integer from 4 to 5 ]`. Which output is IMPOSSIBLE?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('lists', 'print [ random int 4..5, random int 4..5 ]')]],
        },
        options: [
          { letter: 'A', text: '[4, 4]' },
          { letter: 'B', text: '[4, 5]' },
          { letter: 'C', text: '[5, 4]' },
          { letter: 'D', text: '[4, 6]' },
          { letter: 'E', text: '[5, 5]' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Mỗi phần tử chỉ có thể là 4 hoặc 5. Số 6 nằm ngoài đoạn [4, 5] nên `[4, 6]` không bao giờ xảy ra.',
        commonMistakeVi: 'Nghĩ rằng hai số ngẫu nhiên không được trùng nhau nên chọn nhầm `[4, 4]`.',
      },
      {
        id: 'e11-q5',
        examId: 11,
        number: 5,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set tags to [ "m", "n" ]'),
              bStmt('variables', 'set before to ( length of tags )'),
              bStmt('lists', 'in list tags insert at last as "p"'),
              bStmt('lists', 'in list tags insert at last as "q"'),
              bStmt('text', 'print ( ( length of tags ) − before )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: '1' },
          { letter: 'E', text: '6' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Ban đầu `before = 2`. Sau khi thêm `"p"` và `"q"`, độ dài mới của `tags` là 4. Kết quả: `4 - 2 = 2`.',
        commonMistakeVi: 'Tưởng `before` cũng tự tăng lên 4 theo danh sách nên tính ra 0.',
      },
      {
        id: 'e11-q6',
        examId: 11,
        number: 6,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed by this if-else block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('points', '18'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'points ≥ 18' },
                ],
                children: [bPrint('"Pass"', 'str')],
                elseLabel: 'else',
                elseChildren: [bPrint('"Retry"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Retry' },
          { letter: 'B', text: '18' },
          { letter: 'C', text: 'Nothing' },
          { letter: 'D', text: 'Pass and Retry' },
          { letter: 'E', text: 'Pass' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Vì `18 ≥ 18` là ĐÚNG (có dấu bằng), chương trình chạy nhánh `if` và in `"Pass"`.',
        commonMistakeVi: 'Nhầm `≥` với `>` nên tưởng 18 không thỏa mãn.',
      },
      {
        id: 'e11-q7',
        examId: 11,
        number: 7,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed when this program runs?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('age', '10'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'age > 10' },
                ],
                children: [bPrint('"Older"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Older' },
          { letter: 'B', text: '10' },
          { letter: 'C', text: 'false' },
          { letter: 'D', text: 'Nothing is printed' },
          { letter: 'E', text: 'Error' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Điều kiện `10 > 10` là SAI và không có nhánh `else`, nên không có lệnh `print` nào chạy.',
        commonMistakeVi: 'Nhầm `>` thành `≥` hoặc tưởng chương trình sẽ in `false`.',
      },
      {
        id: 'e11-q8',
        examId: 11,
        number: 8,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'What is printed when comparing `"OK"` with `"ok"` in Blockly?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('key', '"OK"', true),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'key = "ok"' },
                ],
                children: [bPrint('"Open"', 'str')],
                elseLabel: 'else',
                elseChildren: [bPrint('"Locked"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Open' },
          { letter: 'B', text: 'OK' },
          { letter: 'C', text: 'ok' },
          { letter: 'D', text: 'Locked' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Phép so sánh chuỗi `=` trong Blockly/JavaScript PHÂN BIỆT chữ hoa và chữ thường: `"OK" == "ok"` là SAI → chạy nhánh `else` in `"Locked"`.',
        commonMistakeVi: 'Nghĩ rằng chuỗi chữ hoa và chữ thường bằng nhau (nhầm với Scratch).',
      },
      {
        id: 'e11-q9',
        examId: 11,
        number: 9,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed by this if / else if / else chain?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '16'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'n ≥ 15' },
                ],
                children: [bPrint('"Gold"', 'str')],
                elseIfBranches: [
                  {
                    parts: [
                      { type: 'label', text: 'else if' },
                      { type: 'var', text: 'n ≥ 10' },
                    ],
                    children: [bPrint('"Silver"', 'str')],
                  },
                ],
                elseLabel: 'else',
                elseChildren: [bPrint('"Bronze"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Gold, Silver' },
          { letter: 'B', text: 'Gold' },
          { letter: 'C', text: 'Silver' },
          { letter: 'D', text: 'Bronze' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Với chuỗi `if / else if / else`, chỉ nhánh đầu tiên đúng được thực thi. Vì `16 ≥ 15` đúng ngay nhánh đầu nên chỉ in `"Gold"` rồi thoát khỏi cả cấu trúc.',
        commonMistakeVi: 'Cho rằng vì `16 ≥ 10` cũng đúng nên in cả `"Gold"` và `"Silver"`.',
      },
      {
        id: 'e11-q10',
        examId: 11,
        number: 10,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '4'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: '(n ≥ 4) and (n < 9)' },
                ],
                children: [bPrint('"Inside"', 'str')],
                elseLabel: 'else',
                elseChildren: [bPrint('"Outside"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Inside' },
          { letter: 'B', text: 'Outside' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: 'true' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Cả hai điều kiện `4 ≥ 4` (Đúng) và `4 < 9` (Đúng) đều thỏa mãn nên phép `and` trả về Đúng → in `"Inside"`.',
        commonMistakeVi: 'Nhầm `4 ≥ 4` là sai.',
      },
      {
        id: 'e11-q11',
        examId: 11,
        number: 11,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '9'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: '(n < 3) or (n = 9)' },
                ],
                children: [bPrint('"Yes"', 'str')],
                elseLabel: 'else',
                elseChildren: [bPrint('"No"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'No' },
          { letter: 'B', text: 'Yes' },
          { letter: 'C', text: '9' },
          { letter: 'D', text: 'false' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Phép `or` chỉ cần ít nhất 1 vế đúng: `9 < 3` sai, nhưng `9 = 9` đúng → kết quả Đúng → in `"Yes"`.',
        commonMistakeVi: 'Nhầm `or` với `and` nên thấy `9 < 3` sai liền chọn `"No"`.',
      },
      {
        id: 'e11-q12',
        examId: 11,
        number: 12,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'What letter is printed by this nested if-else?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '7'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'n > 4' },
                ],
                children: [
                  bChange('n', '-3'),
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'n > 4' },
                    ],
                    children: [bPrint('"A"', 'str')],
                    elseLabel: 'else',
                    elseChildren: [bPrint('"B"', 'str')],
                  },
                ],
                elseLabel: 'else',
                elseChildren: [bPrint('"C"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'B' },
          { letter: 'B', text: 'A' },
          { letter: 'C', text: 'C' },
          { letter: 'D', text: 'A, B' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Ban đầu `n = 7 > 4` đúng → vào nhánh ngoài, giảm `n` đi 3 nên `n = 4`. Kiểm tra `if` bên trong: `4 > 4` SAI → chạy nhánh `else` trong và in `"B"`.',
        commonMistakeVi: 'Vẫn dùng giá trị cũ `n = 7` để xét điều kiện bên trong nên chọn nhầm `"A"`.',
      },
      {
        id: 'e11-q13',
        examId: 11,
        number: 13,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'What is printed by these two consecutive if blocks?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('n', '8'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'n > 6' },
                ],
                children: [bChange('n', '-4')],
              },
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'n < 6' },
                ],
                children: [bPrint('"Low"', 'str')],
                elseLabel: 'else',
                elseChildren: [bPrint('"High"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'High' },
          { letter: 'B', text: 'Nothing' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: 'Low' },
          { letter: 'E', text: 'Low, High' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối `if` thứ nhất: `8 > 6` đúng → `n = 8 - 4 = 4`. Khối `if` thứ hai (độc lập, chạy nối tiếp): `4 < 6` đúng → in `"Low"`.',
        commonMistakeVi: 'Bỏ qua việc `n` đã giảm xuống 4 ở khối `if` đầu tiên nên chọn `"High"`.',
      },
      {
        id: 'e11-q14',
        examId: 11,
        number: 14,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What values are printed by this for-each loop?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set data to [ 6, 2, 9 ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'v' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'data' },
                ],
                children: [bPrint('v')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '6, 2, 9' },
          { letter: 'B', text: '2, 6, 9' },
          { letter: 'C', text: '9, 2, 6' },
          { letter: 'D', text: '1, 2, 3' },
          { letter: 'E', text: '17' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Vòng lặp `for each` duyệt từng phần tử theo ĐÚNG thứ tự xuất hiện trong danh sách (không tự sắp xếp): `6`, `2`, `9`.',
        commonMistakeVi: 'Tưởng danh sách được sắp xếp tăng dần thành `2, 6, 9` hoặc in chỉ số `1, 2, 3`.',
      },
      {
        id: 'e11-q15',
        examId: 11,
        number: 15,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'How many times is "Item" printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set emptyList to [ ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'x' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'emptyList' },
                ],
                children: [bPrint('"Item"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: 'Error' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: 'Forever' },
          { letter: 'E', text: '2' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Danh sách rỗng `[]` có 0 phần tử, nên vòng lặp `for each` thực hiện 0 lần và không in gì cả.',
        commonMistakeVi: 'Nghĩ rằng duyệt danh sách rỗng sẽ chạy 1 lần hoặc báo lỗi.',
      },
      {
        id: 'e11-q16',
        examId: 11,
        number: 16,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What value of total is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 3, 7, 7 ]'),
              bSet('total', '2'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'v' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [bStmt('variables', 'change total by v')],
              },
              bPrint('total'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '17' },
          { letter: 'B', text: '19' },
          { letter: 'C', text: '12' },
          { letter: 'D', text: '10' },
          { letter: 'E', text: '21' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khởi tạo `total = 2`. Cộng lần lượt các phần tử kể cả số 7 lặp lại: `2 + 3 + 7 + 7 = 19`.',
        commonMistakeVi: 'Quên giá trị khởi tạo `total = 2` (ra 17) hoặc chỉ cộng số 7 một lần (ra 12).',
      },
      {
        id: 'e11-q17',
        examId: 11,
        number: 17,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What numbers are printed by this loop?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 4, 6, 8 ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'v' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [bStmt('text', 'print ( v × 2 )')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '6, 8, 10' },
          { letter: 'B', text: '2, 3, 4' },
          { letter: 'C', text: '4, 6, 8' },
          { letter: 'D', text: '8, 12, 14' },
          { letter: 'E', text: '8, 12, 16' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Mỗi phần tử được nhân đôi: `4×2 = 8`, `6×2 = 12`, `8×2 = 16`.',
        commonMistakeVi: 'Cộng 2 thay vì nhân 2 (`6, 8, 10`).',
      },
      {
        id: 'e11-q18',
        examId: 11,
        number: 18,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What numbers are printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set words to [ "ox", "bear", "cat" ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'w' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'words' },
                ],
                children: [bStmt('text', 'print ( length of w )')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3, 3, 3' },
          { letter: 'B', text: '9' },
          { letter: 'C', text: '2, 4, 3' },
          { letter: 'D', text: '2, 3, 4' },
          { letter: 'E', text: 'ox, bear, cat' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Độ dài từng chuỗi theo đúng thứ tự: `"ox"` → 2, `"bear"` → 4, `"cat"` → 3. Kết quả: `2, 4, 3`.',
        commonMistakeVi: 'Tự sắp xếp tăng dần thành `2, 3, 4` hoặc lấy độ dài danh sách (3) lặp lại 3 lần.',
      },
      {
        id: 'e11-q19',
        examId: 11,
        number: 19,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What value of count is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 2, 6, 5, 9 ]'),
              bSet('count', '0'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'v' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'v ≥ 6' },
                    ],
                    children: [bChange('count', '1')],
                  },
                ],
              },
              bPrint('count'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '15' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Các phần tử thỏa mãn `v ≥ 6` là `6` và `9` → tổng cộng có 2 phần tử, nên `count = 2`.',
        commonMistakeVi: 'Bỏ sót số `6` (vì nhầm `≥` thành `>`) hoặc tính tổng `6 + 9 = 15` thay vì đếm số lượng.',
      },
      {
        id: 'e11-q20',
        examId: 11,
        number: 20,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What final value of total is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 4, 4, 8 ]'),
              bSet('total', '0'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'v' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'v > 4' },
                    ],
                    children: [bStmt('variables', 'change total by v')],
                    elseLabel: 'else',
                    elseChildren: [bChange('total', '1')],
                  },
                ],
              },
              bPrint('total'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '16' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '9' },
          { letter: 'D', text: '12' },
          { letter: 'E', text: '10' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Duyệt từng phần tử:\n- v = 4: `4 > 4` sai → `total += 1` (1)\n- v = 4: `4 > 4` sai → `total += 1` (2)\n- v = 8: `8 > 4` đúng → `total += 8` (10)\nKết quả là `10`.',
        commonMistakeVi: 'Nhầm `4 > 4` là đúng nên cộng cả 4 + 4 + 8 = 16.',
      },
    ],
  },
  {
    id: 12,
    subject: 'blockly',
    title: 'Đề số 12 (Luyện tập Blockly Q41–Q60)',
    subtitle: 'Student Practice Book Vol.1 & Vol.2 — XML, JS Code Gen, Turtle/Maze, Text & Loops',
    roundType: 'national_final',
    yearLabel: 'Practice Book Q41–Q60',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 22,
    questions: [
      {
        id: 'e12-q1',
        examId: 12,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What is printed when this Blockly workspace XML is loaded and executed?',
        visual: {
          kind: 'code',
          language: 'xml',
          code: `<xml>
  <block type="text_print">
    <value name="TEXT">
      <block type="text">
        <field name="TEXT">Level 7</field>
      </block>
    </value>
  </block>
</xml>`,
        },
        options: [
          { letter: 'A', text: 'TEXT' },
          { letter: 'B', text: 'Level 7' },
          { letter: 'C', text: 'text_print' },
          { letter: 'D', text: '7' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối `text_print` nhận đầu vào `TEXT` là một khối chuỗi (`type="text"`) có nội dung `Level 7`, nên chương trình in ra `Level 7`.',
        commonMistakeVi: 'Nhầm tên thuộc tính XML (`TEXT` hay `text_print`) với dữ liệu văn bản bên trong thẻ `<field>`.',
      },
      {
        id: 'e12-q2',
        examId: 12,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which JavaScript line does Blockly generate for the block `print "Gate 3"`?',
        visual: {
          kind: 'blocks',
          stacks: [[bPrint('"Gate 3"', 'str')]],
        },
        options: [
          { letter: 'A', text: 'print("Gate 3");' },
          { letter: 'B', text: 'console.write("Gate 3");' },
          { letter: 'C', text: 'window.alert("Gate 3");' },
          { letter: 'D', text: 'show("Gate 3");' },
          { letter: 'E', text: 'Gate 3;' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Trình sinh mã JavaScript chuẩn của Blockly biên dịch khối `print` (`text_print`) thành lệnh `window.alert(...)`.',
        commonMistakeVi: 'Nhầm với cú pháp Python `print("Gate 3")` (trong JavaScript trình duyệt, `window.print()` là lệnh mở hộp thoại in giấy!).',
      },
      {
        id: 'e12-q3',
        examId: 12,
        number: 3,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'In Blockly (1-based), a block gets letter #4 of `"CLOUD"`. Which JavaScript expression produces the same character?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('text', 'in text "CLOUD" get letter # 4')]],
        },
        options: [
          { letter: 'A', text: '"CLOUD".charAt(3)' },
          { letter: 'B', text: '"CLOUD".charAt(4)' },
          { letter: 'C', text: '"CLOUD".charAt(2)' },
          { letter: 'D', text: '"CLOUD".length(4)' },
          { letter: 'E', text: '"CLOUD".charAt(5)' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Blockly đánh chỉ số từ 1 (chữ thứ 4 của `"CLOUD"` là `"U"`), còn JavaScript đánh chỉ số từ 0 (`C=0, L=1, O=2, U=3, D=4`), nên tương ứng `"CLOUD".charAt(3)`.',
        commonMistakeVi: 'Giữ nguyên chỉ số 4 sang JavaScript (`charAt(4)` sẽ lấy chữ `"D"`).',
      },
      {
        id: 'e12-q4',
        examId: 12,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'How many distinct block types are available inside this Blockly toolbox XML?',
        visual: {
          kind: 'code',
          language: 'xml',
          code: `<xml id="toolbox">
  <category name="Basics">
    <block type="math_number"></block>
    <block type="text"></block>
    <block type="text_length"></block>
  </category>
</xml>`,
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: '5' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Trong thẻ `<category name="Basics">` có đúng 3 thẻ `<block>`: `math_number`, `text`, và `text_length`.',
        commonMistakeVi: 'Đếm luôn cả thẻ `<category>` hoặc thẻ `<xml>` thành 4–5.',
      },
      {
        id: 'e12-q5',
        examId: 12,
        number: 5,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which JavaScript loop matches `repeat 3 times [ print "A" ]`?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                  { type: 'label', text: 'times' },
                ],
                children: [bPrint('"A"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'for (let i = 0; i < 3; i++) { window.alert("A"); }' },
          { letter: 'B', text: 'for (let i = 0; i <= 3; i++) { window.alert("A"); }' },
          { letter: 'C', text: 'for (let i = 1; i < 3; i++) { window.alert("A"); }' },
          { letter: 'D', text: 'if (i < 3) { window.alert("A"); }' },
          { letter: 'E', text: 'while (3) { window.alert("A"); }' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Với `i = 0; i < 3; i++`, biến `i` nhận 3 giá trị `0, 1, 2` → chạy đúng 3 lần. Phương án B chạy 4 lần (`0, 1, 2, 3`), còn C chỉ chạy 2 lần (`1, 2`).',
        commonMistakeVi: 'Nhầm `i <= 3` chạy 3 lần (thực ra là 4 lần).',
      },
      {
        id: 'e12-q6',
        examId: 12,
        number: 6,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What shape does the Turtle draw?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '6' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  bStmt('turtle', 'move forward by 25'),
                  bStmt('turtle', 'turn right by 60°'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'A square' },
          { letter: 'B', text: 'An equilateral triangle' },
          { letter: 'C', text: 'A regular hexagon' },
          { letter: 'D', text: 'A regular pentagon' },
          { letter: 'E', text: 'A straight line' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '6 cạnh bằng nhau với góc xoay ngoài `360° / 6 = 60°` tạo thành một hình lục giác đều (regular hexagon).',
        commonMistakeVi: 'Nhầm góc xoay 60° là góc trong của tam giác đều (vẽ tam giác đều cần xoay góc ngoài 120°!).',
      },
      {
        id: 'e12-q7',
        examId: 12,
        number: 7,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'On a grid maze where columns increase eastward and rows increase southward, a robot starts at (1, 1) facing South and must travel along the open path (1,1) → (1,2) → (1,3) → (2,3) → (3,3). Which sequence of commands reaches (3,3)?',
        options: [
          { letter: 'A', text: 'Forward, forward, right, forward, forward' },
          { letter: 'B', text: 'Left, forward, forward, right, forward' },
          { letter: 'C', text: 'Forward, left, forward, forward, forward' },
          { letter: 'D', text: 'Right, forward, forward, left, forward' },
          { letter: 'E', text: 'Forward, forward, left, forward, forward' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Đang hướng Nam (xuống dưới): đi thẳng 2 bước tới `(1, 2)` rồi `(1, 3)`. Khi đang nhìn về hướng Nam, hướng Đông (tăng cột sang phải màn hình) nằm ở BÊN TRÁI của robot → rẽ trái (`left`), rồi đi thẳng 2 bước tới `(2, 3)` và `(3, 3)`.',
        commonMistakeVi: 'Nhìn từ góc nhìn người đọc màn hình rồi chọn nhầm `right` thay vì `left` theo góc nhìn của robot đang quay mặt xuống Nam!',
      },
      {
        id: 'e12-q8',
        examId: 12,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What figure does the Turtle draw?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  bStmt('turtle', 'move forward by 50'),
                  bStmt('turtle', 'turn right by 90°'),
                  bStmt('turtle', 'move forward by 20'),
                  bStmt('turtle', 'turn right by 90°'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'A 50-by-50 square' },
          { letter: 'B', text: 'Two separate L-shapes' },
          { letter: 'C', text: 'A 50-by-20 rectangle' },
          { letter: 'D', text: 'A 70-by-70 square' },
          { letter: 'E', text: 'A triangle' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Mỗi lượt vẽ 1 cạnh 50 và 1 cạnh 20 vuông góc (90°). Lặp 2 lượt vẽ đủ 4 cạnh (50, 20, 50, 20) khép kín thành hình chữ nhật kích thước 50 × 20.',
        commonMistakeVi: 'Nghĩ cần `repeat 4` mới vẽ được hình chữ nhật (nhưng trong thân lặp đã có sẵn 2 cạnh).',
      },
      {
        id: 'e12-q9',
        examId: 12,
        number: 9,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'A Turtle starts facing East. It executes: `forward 10; turn right 90°; forward 5; turn right 90°; forward 10`. Which direction is it facing at the end?',
        options: [
          { letter: 'A', text: 'North' },
          { letter: 'B', text: 'West' },
          { letter: 'C', text: 'South' },
          { letter: 'D', text: 'East' },
          { letter: 'E', text: 'Northeast' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Đang hướng Đông → rẽ phải 90° sang hướng Nam → rẽ phải thêm 90° sang hướng Tây (West). Tổng góc quay phải là 180° (ngược chiều ban đầu).',
        commonMistakeVi: 'Chỉ tính một lần rẽ phải (chọn Nam) hoặc quay ngược chiều kim đồng hồ.',
      },
      {
        id: 'e12-q10',
        examId: 12,
        number: 10,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What turn angle must fill the blank to draw a regular pentagon (5 equal sides)?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  bStmt('turtle', 'move forward by 18'),
                  bStmt('turtle', 'turn right by ___ °'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '108°' },
          { letter: 'B', text: '60°' },
          { letter: 'C', text: '90°' },
          { letter: 'D', text: '72°' },
          { letter: 'E', text: '45°' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Góc xoay ngoài của đa giác đều 5 cạnh là `360° / 5 = 72°`.',
        commonMistakeVi: 'Chọn góc trong `108°` thay vì góc xoay ngoài `72°` của Rùa.',
      },
      {
        id: 'e12-q11',
        examId: 12,
        number: 11,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What letter is printed by this Blockly text block?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('text', 'print ( in text "ROCKET" get letter # 4 )')]],
        },
        options: [
          { letter: 'A', text: 'C' },
          { letter: 'B', text: 'E' },
          { letter: 'C', text: 'O' },
          { letter: 'D', text: 'T' },
          { letter: 'E', text: 'K' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Đánh số từ 1 trong Blockly: #1=`R`, #2=`O`, #3=`C`, #4=`K`, #5=`E`, #6=`T`. Ký tự thứ 4 là `K`.',
        commonMistakeVi: 'Đếm từ 0 như Python nên chọn nhầm `E`.',
      },
      {
        id: 'e12-q12',
        examId: 12,
        number: 12,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('variables', 'set tag to ( create text with [ "B", 12 ] )'),
              bStmt('text', 'print ( length of tag )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '13' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'Error' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `create text with` nối `"B"` với `"12"` thành chuỗi `"B12"` gồm 3 ký tự (`B`, `1`, `2`) → độ dài là 3.',
        commonMistakeVi: 'Đếm số lượng đầu vào (2 mảnh) thay vì tổng số ký tự của chuỗi kết quả (3).',
      },
      {
        id: 'e12-q13',
        examId: 12,
        number: 13,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What two values are printed after swapping with `temp`?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('a', '3'),
              bSet('b', '8'),
              bStmt('variables', 'set temp to a'),
              bStmt('variables', 'set a to b'),
              bStmt('variables', 'set b to temp'),
              bStmt('text', 'print ( create text with [ a, ", ", b ] )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '8, 3' },
          { letter: 'B', text: '3, 8' },
          { letter: 'C', text: '8, 8' },
          { letter: 'D', text: '3, 3' },
          { letter: 'E', text: '11, 3' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Biến trung gian `temp` giữ giá trị cũ của `a` (= 3). Gán `a = b` (= 8), sau đó gán `b = temp` (= 3). Hai biến đã hoán đổi thành công thành `8, 3`.',
        commonMistakeVi: 'Đọc ngược thứ tự in `a, b` thành `3, 8`.',
      },
      {
        id: 'e12-q14',
        examId: 12,
        number: 14,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is printed when swapping WITHOUT a temporary variable?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('a', '3'),
              bSet('b', '8'),
              bStmt('variables', 'set a to b'),
              bStmt('variables', 'set b to a'),
              bStmt('text', 'print ( create text with [ a, ", ", b ] )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '8, 3' },
          { letter: 'B', text: '8, 8' },
          { letter: 'C', text: '3, 3' },
          { letter: 'D', text: '3, 8' },
          { letter: 'E', text: '11, 8' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khi gán `set a to b`, giá trị cũ `3` của `a` bị ghi đè mất và `a` trở thành `8`. Tiếp theo `set b to a` gán `8` vào `b`. Cả hai biến đều bằng `8` → in `8, 8`.',
        commonMistakeVi: 'Tưởng 2 dòng `set a to b; set b to a` có thể đổi chỗ hai biến.',
      },
      {
        id: 'e12-q15',
        examId: 12,
        number: 15,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What is printed when trimming spaces from both sides?',
        visual: {
          kind: 'blocks',
          stacks: [[bStmt('text', 'print ( trim spaces from both sides of "  Red Fox  " )')]],
        },
        options: [
          { letter: 'A', text: 'Red Fox' },
          { letter: 'B', text: 'RedFox' },
          { letter: 'C', text: '  Red Fox' },
          { letter: 'D', text: 'Red Fox  ' },
          { letter: 'E', text: 'Red' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khối `trim spaces from both sides` chỉ cắt bỏ khoảng trắng thừa ở ĐẦU và CUỐI chuỗi, KHÔNG xóa khoảng trắng ở giữa hai từ → `"Red Fox"`.',
        commonMistakeVi: 'Nghĩ `trim` xóa toàn bộ dấu cách kể cả ở giữa (chọn nhầm `RedFox`).',
      },
      {
        id: 'e12-q16',
        examId: 12,
        number: 16,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What string is printed at the end?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('s', '"ab"', true),
              bStmt('variables', 'set s to ( create text with [ s, s ] )'),
              bStmt('variables', 'set s to ( create text with [ s, "!" ] )'),
              bPrint('s'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'ab!' },
          { letter: 'B', text: 'ab!ab!' },
          { letter: 'C', text: 'abab!' },
          { letter: 'D', text: 'aabb!' },
          { letter: 'E', text: 'ab ab!' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`s = "ab"` → nối `s` với `s` thành `"abab"` → nối thêm `"!"` thành `"abab!"`.',
        commonMistakeVi: 'Thêm `"!"` trước khi nhân đôi nên ra nhầm `"ab!ab!"`.',
      },
      {
        id: 'e12-q17',
        examId: 12,
        number: 17,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'What 3-letter text is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('s', '"MANGO"', true),
              bStmt(
                'text',
                'print ( create text with [ letter #5 of s, letter #1 of s, letter #3 of s ] )'
              ),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'GOM' },
          { letter: 'B', text: 'OGN' },
          { letter: 'C', text: 'MNO' },
          { letter: 'D', text: 'OMN' },
          { letter: 'E', text: 'MAN' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Trong `"MANGO"`: #1=`M`, #2=`A`, #3=`N`, #4=`G`, #5=`O`. Ghép #5 + #1 + #3 được `"O" + "M" + "N" = "OMN"`.',
        commonMistakeVi: 'Đánh chỉ số từ 0 dẫn tới chọn nhầm ký tự.',
      },
      {
        id: 'e12-q18',
        examId: 12,
        number: 18,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What numbers are printed when counting down?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '3' },
                ],
                children: [bPrint('i')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10, 7, 4, 2' },
          { letter: 'B', text: '10, 7, 4' },
          { letter: 'C', text: '10, 7, 4, 1' },
          { letter: 'D', text: 'Nothing is printed' },
          { letter: 'E', text: '2, 5, 8' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Trong Blockly, khi giá trị bắt đầu (10) lớn hơn giá trị kết thúc (2), khối `count with ... by 3` tự động đếm GIẢM mỗi bước 3 đơn vị: `10 → 7 → 4` (bước tiếp theo là 1 < 2 nên dừng).',
        commonMistakeVi: 'Nghĩ rằng bước nhảy dương 3 khi đếm ngược sẽ không chạy (nhầm với Python `range(10, 2, 3)`).',
      },
      {
        id: 'e12-q19',
        examId: 12,
        number: 19,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What is printed after doubling x three times?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '2'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                  { type: 'label', text: 'times' },
                ],
                children: [bStmt('variables', 'set x to ( x × 2 )')],
              },
              bPrint('x'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '6' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '16' },
          { letter: 'D', text: '12' },
          { letter: 'E', text: '32' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khởi tạo `x = 2`. Lượt 1: `4`, lượt 2: `8`, lượt 3: `16`. Kết quả là `16`.',
        commonMistakeVi: 'Nhân `2 × 3 = 6` hoặc tính `2^3 = 8` (quên giá trị khởi đầu là 2 chứ không phải 1).',
      },
      {
        id: 'e12-q20',
        examId: 12,
        number: 20,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What three numbers are printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '4'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                  { type: 'label', text: 'times' },
                ],
                children: [bPrint('x'), bChange('x', '3')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '7, 10, 13' },
          { letter: 'B', text: '4, 7, 10' },
          { letter: 'C', text: '4, 7, 10, 13' },
          { letter: 'D', text: '3, 6, 9' },
          { letter: 'E', text: '4, 4, 4' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Lệnh `print x` nằm TRƯỚC `change x by 3`: lượt 1 in `4` rồi tăng thành 7; lượt 2 in `7` rồi tăng thành 10; lượt 3 in `10` rồi tăng thành 13 và kết thúc. Kết quả: `4, 7, 10`.',
        commonMistakeVi: 'Nhầm thứ tự tăng trước rồi mới in nên chọn nhầm `7, 10, 13`.',
      },
    ],
  },
  {
    id: 13,
    subject: 'blockly',
    title: 'Đề số 13 (Luyện tập Blockly Q61–Q80)',
    subtitle: 'Student Practice Book Vol.2 — Break/Continue, Advanced Lists & Boolean Logic',
    roundType: 'national_final',
    yearLabel: 'Practice Book Q61–Q80',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 11,
    questions: [
      {
        id: 'e13-q1',
        examId: 13,
        number: 1,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What numbers are printed when `break out of loop` is used?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '6' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '1' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'i = 4' },
                    ],
                    children: [bStmt('loops', 'break out of loop')],
                  },
                  bPrint('i'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1, 2, 3' },
          { letter: 'B', text: '1, 2, 3, 4' },
          { letter: 'C', text: '1, 2, 3, 5, 6' },
          { letter: 'D', text: '4, 5, 6' },
          { letter: 'E', text: '1, 2, 3, 4, 5, 6' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khi `i = 1, 2, 3` đều in ra bình thường. Tới `i = 4`, lệnh `break out of loop` thoát NGAY lập tức khỏi vòng lặp trước khi kịp chạy `print i`, nên chỉ in `1, 2, 3`.',
        commonMistakeVi: 'Nhầm `break` với `continue` (ra `1, 2, 3, 5, 6`) hoặc tưởng vẫn in số 4.',
      },
      {
        id: 'e13-q2',
        examId: 13,
        number: 2,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What numbers are printed when `continue with next iteration` is used?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '1' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'i = 3' },
                    ],
                    children: [bStmt('loops', 'continue with next iteration')],
                  },
                  bPrint('i'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1, 2' },
          { letter: 'B', text: '1, 2, 3' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '1, 2, 4, 5' },
          { letter: 'E', text: '1, 2, 3, 4, 5' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Lệnh `continue` chỉ bỏ qua phần còn lại của lượt `i = 3` (không in 3) và tiếp tục sang `i = 4, 5`. Kết quả: `1, 2, 4, 5`.',
        commonMistakeVi: 'Nhầm `continue` với `break` nên dừng hẳn ở 2.',
      },
      {
        id: 'e13-q3',
        examId: 13,
        number: 3,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What is printed by this repeat-until program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '6'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat until' },
                  { type: 'var', text: 'x = 6' },
                ],
                children: [bChange('x', '2')],
              },
              bPrint('x'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '8' },
          { letter: 'B', text: 'Nothing (infinite loop)' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '10' },
          { letter: 'E', text: '0' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ngay trước khi vào vòng lặp, điều kiện dừng `x = 6` đã ĐÚNG, nên vòng lặp chạy 0 lần và in luôn `6`.',
        commonMistakeVi: 'Tưởng thân vòng lặp luôn chạy 1 lần trước khi kiểm tra điều kiện (nhầm thành 8 hoặc lặp vô hạn).',
      },
      {
        id: 'e13-q4',
        examId: 13,
        number: 4,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Which numbers are printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '1' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'i > 2' },
                    ],
                    children: [
                      {
                        color: 'logic',
                        parts: [
                          { type: 'label', text: 'if' },
                          { type: 'var', text: 'i < 5' },
                        ],
                        children: [bPrint('i')],
                      },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2, 3, 4' },
          { letter: 'B', text: '3, 4, 5' },
          { letter: 'C', text: '2, 3, 4, 5' },
          { letter: 'D', text: '1, 2, 5' },
          { letter: 'E', text: '3, 4' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Hai điều kiện lồng nhau tương đương `2 < i < 5`. Trong tập `{1, 2, 3, 4, 5}`, chỉ có `3` và `4` thỏa mãn.',
        commonMistakeVi: 'Lấy luôn hai đầu mút 2 hoặc 5 dù là dấu `<` và `>` nghiêm ngặt.',
      },
      {
        id: 'e13-q5',
        examId: 13,
        number: 5,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What is the final printed value of total?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('total', '0'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '4' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '1' },
                ],
                children: [
                  {
                    color: 'loops',
                    parts: [
                      { type: 'label', text: 'repeat' },
                      { type: 'num', text: '2' },
                      { type: 'label', text: 'times' },
                    ],
                    children: [bStmt('variables', 'change total by i')],
                  },
                ],
              },
              bPrint('total'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '16' },
          { letter: 'D', text: '20' },
          { letter: 'E', text: '12' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Mỗi giá trị của `i` (`1, 2, 3, 4`) được cộng vào `total` đúng 2 lần: `2 × (1 + 2 + 3 + 4) = 2 × 10 = 20`.',
        commonMistakeVi: 'Quên vòng lặp `repeat 2` bên trong (ra 10) hoặc cộng 2 mỗi lần thay vì cộng `i` (ra 16).',
      },
      {
        id: 'e13-q6',
        examId: 13,
        number: 6,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What value of x is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '3'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat while' },
                  { type: 'var', text: 'x < 30' },
                ],
                children: [bStmt('variables', 'set x to ( x × 3 )')],
              },
              bPrint('x'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '81' },
          { letter: 'B', text: '27' },
          { letter: 'C', text: '30' },
          { letter: 'D', text: '9' },
          { letter: 'E', text: '243' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Truy vết: `x = 3 (<30) → 9 (<30) → 27 (<30) → 81 (≥30, dừng!)`. Giá trị in ra là `81`.',
        commonMistakeVi: 'Dừng sớm ở `27` mà quên rằng `27 < 30` vẫn đúng nên nhân thêm 3 một lượt nữa.',
      },
      {
        id: 'e13-q7',
        examId: 13,
        number: 7,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What color is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set colors to [ "red", "lime", "blue", "gold" ]'),
              bStmt('text', 'print ( in list colors get # from end 2 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'lime' },
          { letter: 'B', text: 'gold' },
          { letter: 'C', text: 'red' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: 'blue' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Đếm từ cuối danh sách lên (1-based): #1 từ cuối là `"gold"`, #2 từ cuối là `"blue"`.',
        commonMistakeVi: 'Đếm từ đầu danh sách (chọn `"lime"`).',
      },
      {
        id: 'e13-q8',
        examId: 13,
        number: 8,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 3, 6, 9 ]'),
              bStmt('lists', 'in list nums set # 2 as 8'),
              bStmt('text', 'print ( length of nums )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '4' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '8' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: '17' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối `set # 2 as 8` THAY THẾ phần tử tại vị trí 2 (`6` → `8`) thành `[3, 8, 9]`, không chèn thêm phần tử mới nên độ dài vẫn là `3`.',
        commonMistakeVi: 'Nhầm `set # 2 as` (thay thế) với `insert at # 2 as` (chèn thêm làm tăng độ dài thành 4).',
      },
      {
        id: 'e13-q9',
        examId: 13,
        number: 9,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What animal is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set pets to [ "cat", "dog", "owl" ]'),
              bStmt('lists', 'in list pets insert at # 2 as "ant"'),
              bStmt('text', 'print ( in list pets get # 3 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'owl' },
          { letter: 'B', text: 'ant' },
          { letter: 'C', text: 'cat' },
          { letter: 'D', text: 'dog' },
          { letter: 'E', text: 'Error' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Chèn `"ant"` vào vị trí #2 đẩy các phần tử sau lùi 1 vị trí: `["cat", "ant", "dog", "owl"]`. Vậy phần tử #3 bây giờ là `"dog"`.',
        commonMistakeVi: 'Nhầm `insert` là ghi đè lên `"dog"` nên nghĩ #3 vẫn là `"owl"`.',
      },
      {
        id: 'e13-q10',
        examId: 13,
        number: 10,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What two values are printed in order?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 4, 7, 9 ]'),
              bStmt('text', 'print ( in list nums get and remove # 2 )'),
              bStmt('text', 'print ( length of nums )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '7, 3' },
          { letter: 'B', text: '7, 2' },
          { letter: 'C', text: '9, 2' },
          { letter: 'D', text: '4, 2' },
          { letter: 'E', text: '2, 7' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối `get and remove # 2` vừa lấy ra phần tử #2 (`7`) để in, vừa xóa nó khỏi danh sách nên danh sách còn `[4, 9]` (độ dài `2`). In lần lượt `7`, `2`.',
        commonMistakeVi: 'Quên chữ `and remove` nên tưởng độ dài danh sách vẫn là 3.',
      },
      {
        id: 'e13-q11',
        examId: 13,
        number: 11,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What position number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 8, 2, 8, 5 ]'),
              bStmt('text', 'print ( in list nums find last occurrence of item 8 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: '8' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Số `8` xuất hiện ở vị trí #1 và #3. Khối `find last occurrence` trả về vị trí xuất hiện cuối cùng là `3`.',
        commonMistakeVi: 'Trả về vị trí đầu tiên (1) hoặc đếm từ 0 (ra 2).',
      },
      {
        id: 'e13-q12',
        examId: 13,
        number: 12,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What word is printed after reversing the list?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set dirs to [ "up", "left", "down" ]'),
              bStmt('lists', 'reverse list dirs'),
              bStmt('text', 'print ( in list dirs get # 1 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'up' },
          { letter: 'B', text: 'down' },
          { letter: 'C', text: 'left' },
          { letter: 'D', text: 'nwod' },
          { letter: 'E', text: '3' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Đảo ngược danh sách biến `["up", "left", "down"]` thành `["down", "left", "up"]` (không đảo từng ký tự của từ). Phần tử #1 là `"down"`.',
        commonMistakeVi: 'Tưởng đảo ngược luôn cả chữ cái trong từ thành `"nwod"`.',
      },
      {
        id: 'e13-q13',
        examId: 13,
        number: 13,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What two numbers are printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 12, 4, 8 ]'),
              bStmt('variables', 'set first to ( in list nums get # 1 )'),
              bStmt('lists', 'in list nums set # 1 as 6'),
              bStmt('text', 'print ( create text with [ first, ", ", in list nums get # 1 ] )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '6, 6' },
          { letter: 'B', text: '12, 12' },
          { letter: 'C', text: '6, 12' },
          { letter: 'D', text: '12, 6' },
          { letter: 'E', text: '12, 4' },
        ],
        correctAnswer: 'D',
        explanationVi:
          '`first` đã lưu bản sao giá trị số `12` trước khi phần tử #1 của danh sách đổi thành `6`. Vì vậy in ra `12, 6`.',
        commonMistakeVi: 'Tưởng biến `first` cũng tự thay đổi theo phần tử #1 thành `6, 6`.',
      },
      {
        id: 'e13-q14',
        examId: 13,
        number: 14,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What number is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 6, 4, 2 ]'),
              bStmt('lists', 'in list nums remove # 2'),
              bStmt('lists', 'in list nums insert at # 2 as 7'),
              bStmt('text', 'print ( in list nums get # 3 )'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '7' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: 'Error' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '`[6, 4, 2]` → xóa #2 (`4`) thành `[6, 2]` → chèn `7` vào #2 thành `[6, 7, 2]` → phần tử #3 là `2`.',
        commonMistakeVi: 'Nhầm thứ tự chèn cuối nên tưởng kết quả là `7`.',
      },
      {
        id: 'e13-q15',
        examId: 13,
        number: 15,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What Boolean value is printed?',
        visual: {
          kind: 'blocks',
          stacks: [[bSet('x', '4'), bStmt('text', 'print ( not ( x < 4 ) )')]],
        },
        options: [
          { letter: 'A', text: 'false' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: 'Error' },
          { letter: 'E', text: 'true' },
        ],
        correctAnswer: 'E',
        explanationVi:
          '`4 < 4` là `false`. Phủ định `not (false)` trả về `true`.',
        commonMistakeVi: 'Tưởng `not (x < 4)` tương đương `x > 4` (quên trường hợp `x = 4` cũng làm `not (x < 4)` đúng!).',
      },
      {
        id: 'e13-q16',
        examId: 13,
        number: 16,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed?',
        visual: {
          kind: 'blocks',
          stacks: [[bSet('x', '8'), bStmt('text', 'print ( x ≠ 8 )')]],
        },
        options: [
          { letter: 'A', text: 'true' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: 'false' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Toán tử `≠` nghĩa là "khác nhau". Vì `8` bằng `8` (không khác 8) nên `8 ≠ 8` trả về `false`.',
        commonMistakeVi: 'Nhìn nhanh dấu `≠` thành dấu `=`.',
      },
      {
        id: 'e13-q17',
        examId: 13,
        number: 17,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed by these two independent if blocks?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '12'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'x > 5' },
                ],
                children: [bPrint('"A"', 'str')],
              },
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'x > 10' },
                ],
                children: [bPrint('"B"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'A' },
          { letter: 'B', text: 'B' },
          { letter: 'C', text: 'Nothing' },
          { letter: 'D', text: 'A, B' },
          { letter: 'E', text: 'B, A' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Đây là 2 khối `if` ĐỘC LẬP (không phải `if / else if`). Cả `12 > 5` lẫn `12 > 10` đều đúng nên in lần lượt `A` rồi `B`.',
        commonMistakeVi: 'Nhầm với `if / else if` nên nghĩ chỉ in `A`.',
      },
      {
        id: 'e13-q18',
        examId: 13,
        number: 18,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed?',
        visual: {
          kind: 'blocks',
          stacks: [[bSet('x', '11'), bStmt('text', 'print ( (x ≥ 8) and (x ≤ 10) )')]],
        },
        options: [
          { letter: 'A', text: 'true' },
          { letter: 'B', text: '11' },
          { letter: 'C', text: 'false' },
          { letter: 'D', text: '8' },
          { letter: 'E', text: '10' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`11 ≥ 8` đúng nhưng `11 ≤ 10` sai → `true and false = false`.',
        commonMistakeVi: 'Nhầm `and` với `or` nên chọn nhầm `true`.',
      },
      {
        id: 'e13-q19',
        examId: 13,
        number: 19,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is printed?',
        visual: {
          kind: 'blocks',
          stacks: [[bSet('x', '9'), bStmt('text', 'print ( (x < 4) or (x > 9) )')]],
        },
        options: [
          { letter: 'A', text: 'true' },
          { letter: 'B', text: '9' },
          { letter: 'C', text: 'false' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`9 < 4` là sai và `9 > 9` cũng là sai → `false or false = false`.',
        commonMistakeVi: 'Nhầm `9 > 9` là đúng.',
      },
      {
        id: 'e13-q20',
        examId: 13,
        number: 20,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What is printed when testing the remainder of k ÷ 2?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('k', '14'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: '(remainder of k ÷ 2) = 0' },
                ],
                children: [bPrint('"Even"', 'str')],
                elseLabel: 'else',
                elseChildren: [bPrint('"Odd"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Even' },
          { letter: 'B', text: 'Odd' },
          { letter: 'C', text: '7' },
          { letter: 'D', text: '0' },
          { letter: 'E', text: '14' },
        ],
        correctAnswer: 'A',
        explanationVi:
          '14 chia 2 được 7 dư 0 (`remainder = 0`), điều kiện đúng → in `"Even"` (số chẵn).',
        commonMistakeVi: 'Nhầm số dư (0) với thương (7) nên tưởng `7 = 0` sai và chọn `"Odd"`.',
      },
    ],
  },
  {
    id: 14,
    subject: 'blockly',
    title: 'Đề số 14 (Luyện tập Blockly Q81–Q100)',
    subtitle: 'Student Practice Book Vol.2 — Compound Logic, List Loops, XML/JS & Turtle/Maze',
    roundType: 'national_final',
    yearLabel: 'Practice Book Q81–Q100',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 22,
    questions: [
      {
        id: 'e14-q1',
        examId: 14,
        number: 1,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'What is printed by this ordered if / else if / else block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '6'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: 'x ≥ 2' },
                ],
                children: [bPrint('"First"', 'str')],
                elseIfBranches: [
                  {
                    parts: [
                      { type: 'label', text: 'else if' },
                      { type: 'var', text: 'x ≥ 5' },
                    ],
                    children: [bPrint('"Second"', 'str')],
                  },
                ],
                elseLabel: 'else',
                elseChildren: [bPrint('"Third"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Second' },
          { letter: 'B', text: 'First, Second' },
          { letter: 'C', text: 'Third' },
          { letter: 'D', text: 'First' },
          { letter: 'E', text: 'Nothing' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Vì điều kiện đầu tiên `x ≥ 2` được kiểm tra trước và `6 ≥ 2` đã ĐÚNG ngay lập tức, nên chương trình chỉ in `"First"` và bỏ qua nhánh `else if (x ≥ 5)`.',
        commonMistakeVi: 'Chọn `"Second"` vì thấy 6 gần mốc 5 hơn, quên mất chương trình luôn kiểm tra từ trên xuống dưới.',
      },
      {
        id: 'e14-q2',
        examId: 14,
        number: 2,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'What value of x is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bSet('x', '4'),
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'var', text: '(x > 1) and (not (x = 4))' },
                ],
                children: [bChange('x', '5')],
                elseLabel: 'else',
                elseChildren: [bChange('x', '-1')],
              },
              bPrint('x'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '9' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '5' },
          { letter: 'E', text: '8' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Với `x = 4`: `x > 1` đúng, nhưng `x = 4` đúng nên `not (x = 4)` là SAI → phép `and` sai → chạy nhánh `else`: `4 - 1 = 3`.',
        commonMistakeVi: 'Bỏ quên từ `not` trước `x = 4` nên cộng 5 thành 9.',
      },
      {
        id: 'e14-q3',
        examId: 14,
        number: 3,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'How many times is "Mark" printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set sky to [ "sun", "sun", "moon", "star" ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'w' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'sky' },
                ],
                children: [bPrint('"Mark"', 'str')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '5' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Danh sách có 4 phần tử (phần tử trùng `"sun"` vẫn được duyệt đầy đủ), nên vòng lặp chạy 4 lần và in `"Mark"` 4 lần.',
        commonMistakeVi: 'Bỏ qua phần tử `"sun"` bị lặp nên chọn nhầm 3.',
      },
      {
        id: 'e14-q4',
        examId: 14,
        number: 4,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What numbers are printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 1, 5, 3 ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [bStmt('text', 'print ( item + 2 )')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3, 7, 5' },
          { letter: 'B', text: '3, 5, 7' },
          { letter: 'C', text: '2, 10, 6' },
          { letter: 'D', text: '1, 5, 3' },
          { letter: 'E', text: '11' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Cộng 2 vào từng phần tử theo đúng thứ tự danh sách: `1+2 = 3`, `5+2 = 7`, `3+2 = 5` → `3, 7, 5`.',
        commonMistakeVi: 'Sắp xếp kết quả thành `3, 5, 7` hoặc nhân 2 thay vì cộng 2.',
      },
      {
        id: 'e14-q5',
        examId: 14,
        number: 5,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What value of product is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 2, 3, 4 ]'),
              bSet('product', '1'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [bStmt('variables', 'set product to ( product × item )')],
              },
              bPrint('product'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '9' },
          { letter: 'B', text: '24' },
          { letter: 'C', text: '10' },
          { letter: 'D', text: '12' },
          { letter: 'E', text: '0' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Tích lũy phép nhân bắt đầu từ 1: `1 × 2 = 2` → `2 × 3 = 6` → `6 × 4 = 24`.',
        commonMistakeVi: 'Cộng các số lại thành `2 + 3 + 4 = 9` hoặc cộng luôn 1 thành 10.',
      },
      {
        id: 'e14-q6',
        examId: 14,
        number: 6,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What values are printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set temps to [ -2, 0, 4, -1 ]'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 't' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'temps' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 't < 0' },
                    ],
                    children: [bPrint('t')],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '-2, 0, -1' },
          { letter: 'B', text: '-2, -1' },
          { letter: 'C', text: '-1, -2' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: '0, 4' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Chỉ các số âm nghiêm ngặt (`t < 0`) được in theo đúng thứ tự duyệt: `-2` và `-1` (`0 < 0` là sai).',
        commonMistakeVi: 'Đưa cả số `0` vào kết quả.',
      },
      {
        id: 'e14-q7',
        examId: 14,
        number: 7,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What value of best is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set scores to [ 2, 9, 4 ]'),
              bSet('best', '0'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 's' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'scores' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 's > best' },
                    ],
                    children: [bStmt('variables', 'set best to s')],
                  },
                ],
              },
              bPrint('best'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '9' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '15' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: '0' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Thuật toán tìm giá trị lớn nhất: `best` cập nhật `0 → 2 → 9`, gặp `4` thì `4 > 9` sai nên giữ nguyên `9`.',
        commonMistakeVi: 'Chọn phần tử cuối cùng `4` vì quên kiểm tra điều kiện `s > best`.',
      },
      {
        id: 'e14-q8',
        examId: 14,
        number: 8,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What value of total is printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 2, 0, 9, 0 ]'),
              bSet('total', '0'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'item = 0' },
                    ],
                    children: [bStmt('loops', 'break out of loop')],
                  },
                  bStmt('variables', 'change total by item'),
                ],
              },
              bPrint('total'),
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '11' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: '9' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Phần tử đầu `2`: `total = 2`. Phần tử thứ hai `0`: gặp `break out of loop` nên dừng ngay vòng lặp, không bao giờ cộng tới `9`. Kết quả `2`.',
        commonMistakeVi: 'Nhầm `break` với `continue` nên cộng luôn `9` thành `11`.',
      },
      {
        id: 'e14-q9',
        examId: 14,
        number: 9,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What values are printed in order?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              bStmt('lists', 'set nums to [ 3, 0, 7, 0 ]'),
              bSet('total', '0'),
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'nums' },
                ],
                children: [
                  {
                    color: 'logic',
                    parts: [
                      { type: 'label', text: 'if' },
                      { type: 'var', text: 'item = 0' },
                    ],
                    children: [bStmt('loops', 'continue with next iteration')],
                  },
                  bStmt('variables', 'change total by item'),
                  bPrint('total'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '3, 3, 10, 10' },
          { letter: 'C', text: '3, 7' },
          { letter: 'D', text: '10' },
          { letter: 'E', text: '3, 10' },
        ],
        correctAnswer: 'E',
        explanationVi:
          '- `item = 3`: `total = 3`, in `3`.\n- `item = 0`: `continue` bỏ qua cả cộng lẫn in.\n- `item = 7`: `total = 10`, in `10`.\n- `item = 0`: `continue` bỏ qua.\nKết quả: `3, 10`.',
        commonMistakeVi: 'Tưởng vẫn chạy lệnh `print total` ở hai lượt `item = 0` (ra `3, 3, 10, 10`) hoặc in `item` thay vì `total` (`3, 7`).',
      },
      {
        id: 'e14-q10',
        examId: 14,
        number: 10,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What number is stored in this Blockly XML block?',
        visual: {
          kind: 'code',
          language: 'xml',
          code: `<block type="math_number">
  <field name="NUM">17</field>
</block>`,
        },
        options: [
          { letter: 'A', text: '17' },
          { letter: 'B', text: 'NUM' },
          { letter: 'C', text: 'math_number' },
          { letter: 'D', text: '71' },
          { letter: 'E', text: '0' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Thẻ `<field name="NUM">17</field>` lưu giá trị số `17` cho khối `math_number`.',
        commonMistakeVi: 'Nhầm tên trường `NUM` với giá trị bên trong thẻ.',
      },
      {
        id: 'e14-q11',
        examId: 14,
        number: 11,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What value is displayed when this generated JavaScript code runs?',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `var x;
x = 4;
window.alert(x + 3);`,
        },
        options: [
          { letter: 'A', text: '43' },
          { letter: 'B', text: 'x + 3' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '12' },
          { letter: 'E', text: '7' },
        ],
        correctAnswer: 'E',
        explanationVi:
          '`x` là số `4`, cộng số `3` được `7` và `window.alert(7)` hiển thị `7`.',
        commonMistakeVi: 'Nhầm cộng số với ghép chuỗi (tưởng ra `"43"`).',
      },
      {
        id: 'e14-q12',
        examId: 14,
        number: 12,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'In generated JavaScript, `names[1]` accesses an element of the list `names`. Which 1-based Blockly position number corresponds to `names[1]`?',
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '0' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'Last item' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'JavaScript đánh chỉ số từ 0 (`names[0]` là phần tử thứ 1, `names[1]` là phần tử thứ 2), nên trong Blockly (1-based) tương ứng với vị trí `#2`.',
        commonMistakeVi: 'Nghĩ `names[1]` cũng là vị trí `#1` trong Blockly.',
      },
      {
        id: 'e14-q13',
        examId: 14,
        number: 13,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'In this Blockly XML, what is plugged into the `TEXT` input of `text_print`?',
        visual: {
          kind: 'code',
          language: 'xml',
          code: `<block type="text_print">
  <value name="TEXT">
    <block type="math_number">
      <field name="NUM">28</field>
    </block>
  </value>
</block>`,
        },
        options: [
          { letter: 'A', text: 'A text block containing "NUM"' },
          { letter: 'B', text: 'An empty list block' },
          { letter: 'C', text: 'A variable named 28' },
          { letter: 'D', text: 'A loop repeating 28 times' },
          { letter: 'E', text: 'The number block with value 28' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Bên trong `<value name="TEXT">` là khối `<block type="math_number">` có giá trị `28` — tức một khối số có giá trị 28.',
        commonMistakeVi: 'Thấy `name="TEXT"` nên tưởng bên trong bắt buộc là khối chuỗi `type="text"`.',
      },
      {
        id: 'e14-q14',
        examId: 14,
        number: 14,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Which JavaScript loop matches `count with i from 2 to 8 by 3 [ print i ]`?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '8' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '3' },
                ],
                children: [bPrint('i')],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'for (let i = 2; i < 8; i += 3) { window.alert(i); }' },
          { letter: 'B', text: 'for (let i = 2; i <= 8; i += 2) { window.alert(i); }' },
          { letter: 'C', text: 'for (let i = 3; i <= 8; i += 2) { window.alert(i); }' },
          { letter: 'D', text: 'for (let i = 0; i <= 8; i += 3) { window.alert(i); }' },
          { letter: 'E', text: 'for (let i = 2; i <= 8; i += 3) { window.alert(i); }' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Khối `count with i from 2 to 8 by 3` bao gồm cả giá trị kết thúc `8` (`i <= 8`) với bước tăng `i += 3` (in ra `2, 5, 8`). Phương án A dùng `< 8` sẽ bị sót số 8.',
        commonMistakeVi: 'Chọn `i < 8` (A) nên mất lượt `i = 8`.',
      },
      {
        id: 'e14-q15',
        examId: 14,
        number: 15,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'A Turtle starts facing North. It executes `forward 30`, then `turn right 90°`, then `forward 20`. Where is it relative to its starting point?',
        options: [
          { letter: 'A', text: '30 steps north and 20 steps west' },
          { letter: 'B', text: '20 steps north and 30 steps east' },
          { letter: 'C', text: '50 steps north' },
          { letter: 'D', text: '30 steps north and 20 steps east' },
          { letter: 'E', text: '10 steps north' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Đi thẳng 30 bước về hướng Bắc, rẽ phải 90° quay sang hướng Đông, rồi đi thêm 20 bước về hướng Đông → cách điểm xuất phát 30 bước về Bắc và 20 bước về Đông.',
        commonMistakeVi: 'Nhầm rẽ phải từ hướng Bắc thành hướng Tây.',
      },
      {
        id: 'e14-q16',
        examId: 14,
        number: 16,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What is the total distance (in steps) moved by the Turtle?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '4' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  bStmt('turtle', 'move forward by 15'),
                  bStmt('turtle', 'turn right by 90°'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '15' },
          { letter: 'B', text: '45' },
          { letter: 'C', text: '60' },
          { letter: 'D', text: '90' },
          { letter: 'E', text: '0' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Rùa đi 4 cạnh, mỗi cạnh 15 bước → tổng quãng đường là `4 × 15 = 60` bước (dù quay về vị trí xuất phát nhưng tổng quãng đường đã đi là 60).',
        commonMistakeVi: 'Nhầm tổng quãng đường đi với độ dịch chuyển ròng (0).',
      },
      {
        id: 'e14-q17',
        examId: 14,
        number: 17,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'A Turtle starts facing East. It executes `repeat 3 times [ turn right 90° ]`, then `move forward 12`. Which direction does it move?',
        options: [
          { letter: 'A', text: 'South' },
          { letter: 'B', text: 'West' },
          { letter: 'C', text: 'North' },
          { letter: 'D', text: 'East' },
          { letter: 'E', text: 'Southeast' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Từ hướng Đông xoay phải 3 lần × 90°: lần 1 → Nam, lần 2 → Tây, lần 3 → Bắc (North). (Xoay phải 270° tương đương xoay trái 90°).',
        commonMistakeVi: 'Xoay sai số lần nên ra Tây (2 lần) hoặc Nam (1 lần).',
      },
      {
        id: 'e14-q18',
        examId: 14,
        number: 18,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'On a grid maze (columns increase East, rows increase South), a robot starts at (2, 1) facing South and follows the open path (2,1) → (2,2) → (3,2) → (4,2) → (4,3). Which command sequence reaches (4,3)?',
        options: [
          { letter: 'A', text: 'Forward, right, forward, forward, left, forward' },
          { letter: 'B', text: 'Forward, left, forward, forward, right, forward' },
          { letter: 'C', text: 'Forward, left, forward, right, forward, forward' },
          { letter: 'D', text: 'Left, forward, forward, right, forward, forward' },
          { letter: 'E', text: 'Forward, forward, left, forward, right, forward' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '1) Từ (2,1) hướng Nam đi thẳng 1 bước → `(2,2)`.\n2) Rẽ trái (`left`) để hướng sang Đông.\n3) Đi thẳng 2 bước → `(3,2)` rồi `(4,2)`.\n4) Từ hướng Đông rẽ phải (`right`) để quay xuống Nam.\n5) Đi thẳng 1 bước → `(4,3)`.',
        commonMistakeVi: 'Đảo ngược `left` và `right` ở bước đầu khi robot đang quay mặt về hướng Nam.',
      },
      {
        id: 'e14-q19',
        examId: 14,
        number: 19,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What regular polygon does the Turtle draw?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '8' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  bStmt('turtle', 'move forward by 12'),
                  bStmt('turtle', 'turn right by 45°'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'A square' },
          { letter: 'B', text: 'A regular hexagon' },
          { letter: 'C', text: 'A regular pentagon' },
          { letter: 'D', text: 'A circle' },
          { letter: 'E', text: 'A regular octagon' },
        ],
        correctAnswer: 'E',
        explanationVi:
          '8 cạnh bằng nhau với góc xoay ngoài `360° / 8 = 45°` tạo thành hình bát giác đều (regular octagon).',
        commonMistakeVi: 'Nhầm tên tiếng Anh của hình 8 cạnh (`octagon`) với 6 cạnh (`hexagon`).',
      },
      {
        id: 'e14-q20',
        examId: 14,
        number: 20,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What is the perimeter of the shape drawn by this Turtle program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  bStmt('turtle', 'move forward by 15'),
                  bStmt('turtle', 'turn right by 90°'),
                  bStmt('turtle', 'move forward by 9'),
                  bStmt('turtle', 'turn right by 90°'),
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '24 steps' },
          { letter: 'B', text: '30 steps' },
          { letter: 'C', text: '135 steps' },
          { letter: 'D', text: '48 steps' },
          { letter: 'E', text: '39 steps' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Hình chữ nhật có chiều dài 15 và chiều rộng 9, chu vi = `2 × (15 + 9) = 48` bước.',
        commonMistakeVi: 'Chỉ tính nửa chu vi `15 + 9 = 24` (A) hoặc tính diện tích `15 × 9 = 135` (C).',
      },
    ],
  },
];
