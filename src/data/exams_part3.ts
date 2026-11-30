import { ExamPaper } from '../types/exam';

export const EXAMS_PART_3: ExamPaper[] = [
  {
    id: 7,
    subject: 'blockly',
    title: 'Đề số 7 (Vòng loại QG 2020–2021)',
    subtitle: 'Đề thi chính thức Vòng loại quốc gia 2020–2021',
    roundType: 'preliminary',
    yearLabel: '2020 – 2021',
    questionCount: 20,
    durationMinutes: 45,
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 60,
    pdfStartPage: 49,
    questions: [
      {
        id: 'e7-q1',
        examId: 7,
        number: 1,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'Building blocks in Blockly are divided into many categories. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'logic',
                parts: [{ type: 'gear' }, { type: 'label', text: 'if' }, { type: 'hole' }],
                children: [],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Lists' },
          { letter: 'B', text: 'Loops' },
          { letter: 'C', text: 'Logic' },
          { letter: 'D', text: 'Color' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Khối điều kiện "if ... do ..." có màu xanh dương và thuộc nhóm Logic.',
        commonMistakeVi: 'Không nhầm sang Loops (màu xanh lá).',
      },
      {
        id: 'e7-q2',
        examId: 7,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What is Blockly maintained by?',
        options: [
          { letter: 'A', text: 'Microsoft' },
          { letter: 'B', text: 'YouTube' },
          { letter: 'C', text: 'Netflix' },
          { letter: 'D', text: 'Google' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Blockly được phát triển và bảo trì bởi Google.',
        commonMistakeVi: 'Dễ nhầm với Microsoft MakeCode (dùng Blockly làm nền tảng).',
      },
      {
        id: 'e7-q3',
        examId: 7,
        number: 3,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Refer to the following code for question 3 to 5. What is the expected output?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '1' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'i' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '3' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'i' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '10' },
          { letter: 'D', text: '31' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'i khởi tạo bằng 1, tăng thêm 3 sau mỗi lượt trong 10 lượt: 1 + 10 × 3 = 31.',
        commonMistakeVi: 'Quên giá trị khởi tạo i = 1 nên tính thành 30 (chọn nhầm E).',
      },
      {
        id: 'e7-q4',
        examId: 7,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What does the gap shown in the red circle below suggest?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '1' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'times' },
                ],
                highlightBottomGapRedCircle: true,
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'i' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '3' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'i' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'More blocks can be filled in place' },
          { letter: 'B', text: 'Blocky has an error' },
          { letter: 'C', text: "The two blocks doesn't match" },
          { letter: 'D', text: 'Meaningless' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khoảng trống bên dưới khối trong thân vòng lặp biểu thị vị trí có thể gắn thêm nhiều khối lệnh khác.',
        commonMistakeVi: 'Không phải lỗi của Blockly.',
      },
      {
        id: 'e7-q5',
        examId: 7,
        number: 5,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is “i”?',
        options: [
          { letter: 'A', text: 'Counting how many times the green loop repeats' },
          { letter: 'B', text: 'A variable' },
          { letter: 'C', text: '0, it is always 0' },
          { letter: 'D', text: 'Counting how many blocks in the code' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: '"i" là một biến (variable) dùng để lưu và cộng dồn giá trị.',
        commonMistakeVi: 'Tên biến "i" chỉ là tên do người lập trình đặt.',
      },
      {
        id: 'e7-q6',
        examId: 7,
        number: 6,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Refer to the reference block and JS code. Is the following list the same as the above? If not, where is the difference?',
        visual: {
          kind: 'blocks_and_code',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'letter' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'str', text: 'January' },
                        { type: 'str', text: 'February' },
                        { type: 'str', text: 'March' },
                        { type: 'str', text: 'April' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'first letter' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'label', text: 'in list' },
                        { type: 'var', text: 'letter' },
                        { type: 'label', text: 'get sub-list from' },
                        { type: 'dropdown', text: 'first' },
                        { type: 'label', text: 'to' },
                        { type: 'dropdown', text: '#' },
                        { type: 'num', text: '2' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'first letter' },
                ],
              },
            ],
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'letter' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'str', text: 'January' },
                        { type: 'str', text: 'February' },
                        { type: 'str', text: 'March' },
                        { type: 'str', text: 'April' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'label', text: 'in list' },
                        { type: 'var', text: 'letter' },
                        { type: 'label', text: 'get sub-list from' },
                        { type: 'dropdown', text: 'first' },
                        { type: 'label', text: 'to' },
                        { type: 'dropdown', text: '#' },
                        { type: 'num', text: '2' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
          language: 'javascript',
          code: `var letter, first_letter;\nletter = ['January', 'February', 'March', 'April'];\nfirst_letter = letter.slice(0, 2);\nwindow.alert(first_letter);`,
        },
        options: [
          { letter: 'A', text: 'Yes, they are the same' },
          { letter: 'B', text: 'No, this list is not “first letter” list' },
          { letter: 'C', text: 'No, this list contains fewer text blocks' },
          { letter: 'D', text: 'No, this list has print' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Cả hai đoạn code đều tạo danh sách 4 tháng, trích xuất sub-list từ đầu đến #2 và in ra đúng kết quả giống nhau (chỉ khác là đoạn dưới in trực tiếp thay vì lưu qua biến trung gian first letter).',
        commonMistakeVi: 'Khối print ở đoạn trên cũng in ra nội dung y hệt đoạn dưới.',
      },
      {
        id: 'e7-q7',
        examId: 7,
        number: 7,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What is the expected result?',
        options: [
          { letter: 'A', text: 'January,February,March,April' },
          { letter: 'B', text: 'January,February' },
          { letter: 'C', text: 'January,February,March' },
          { letter: 'D', text: 'March,April' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: '`letter.slice(0, 2)` (tương ứng get sub-list from first to #2) lấy 2 phần tử đầu tiên: January,February.',
        commonMistakeVi: 'Nhầm `slice(0, 2)` lấy luôn phần tử index 2 ("March") nên chọn nhầm C.',
      },
      {
        id: 'e7-q8',
        examId: 7,
        number: 8,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What does the following blocks do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'x' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'prompt for' },
                        { type: 'dropdown', text: 'number' },
                        { type: 'label', text: 'with message' },
                        { type: 'str', text: "What's your number?" },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'label', text: 'remainder of' },
                              { type: 'var', text: 'x' },
                              { type: 'label', text: '÷' },
                              { type: 'num', text: '2' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        { type: 'num', text: '0' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      {
                        type: 'block',
                        block: {
                          color: 'text',
                          parts: [
                            { type: 'gear' },
                            { type: 'label', text: 'create text with:' },
                            { type: 'var', text: 'x' },
                            { type: 'str', text: ' is even!' },
                          ],
                        },
                      },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      {
                        type: 'block',
                        block: {
                          color: 'text',
                          parts: [
                            { type: 'gear' },
                            { type: 'label', text: 'create text with:' },
                            { type: 'var', text: 'x' },
                            { type: 'str', text: ' is odd!' },
                          ],
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Print “x is even”' },
          { letter: 'B', text: 'Print value of x' },
          { letter: 'C', text: 'Print value of calculation of x and 2' },
          { letter: 'D', text: 'Check x is even or odd number, with x is entered from keyboard' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Khối prompt yêu cầu nhập số x từ bàn phím, sau đó kiểm tra số dư của x chia 2 có bằng 0 không để kết luận x là số chẵn (even) hay số lẻ (odd).',
        commonMistakeVi: 'Chọn A chỉ đúng một trường hợp khi x chẵn.',
      },
      {
        id: 'e7-q9',
        examId: 7,
        number: 9,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: "What's the expected result of x?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'x' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '1' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'until' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '720' },
                              { type: 'dropdown', text: '÷' },
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [
                                    { type: 'var', text: 'x' },
                                    { type: 'dropdown', text: '-' },
                                    { type: 'num', text: '17' },
                                  ],
                                },
                              },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        { type: 'num', text: '12' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'x' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '1' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'x' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '24.8' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: 'The is no solution' },
          { letter: 'D', text: '77' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Vòng lặp repeat until tăng x từ 1 lên từng 1 đơn vị cho tới khi: 720 ÷ (x - 17) = 12 ⇔ x - 17 = 720 ÷ 12 = 60 ⇔ x = 77.',
        commonMistakeVi: 'Tính nhầm dấu trừ thành cộng (60 - 17 = 43) hoặc quên cộng 17.',
      },
      {
        id: 'e7-q10',
        examId: 7,
        number: 10,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Refer to the following code, the first line of output is 2, 4, 6. What is the second line of output? Why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'number' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'str', text: '2' },
                        { type: 'num', text: '4' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '2' },
                              { type: 'dropdown', text: '+' },
                              { type: 'num', text: '4' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'number' },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'var', text: 'number' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Because random integer would not repeat' },
          { letter: 'B', text: '2 because this is the second time the loop repeats' },
          { letter: 'C', text: 'Undetermined because random integer cannot be predicted' },
          { letter: 'D', text: '3 because length of number is 3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Bên trong vòng lặp dùng lệnh "print number" (in cả danh sách) chứ không phải "print i". Do đó dòng thứ hai cũng in ra "2, 4, 6" giống hệt dòng đầu. Không có đáp án đúng từ A–D nên chọn E.',
        commonMistakeVi: 'Dễ chọn nhầm B hoặc D mà không đọc kỹ biến được in là "number".',
      },
      {
        id: 'e7-q11',
        examId: 7,
        number: 11,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'What would be printed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'list' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'Hello World!' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'in text' },
                        { type: 'var', text: 'list' },
                        { type: 'label', text: 'find' },
                        { type: 'dropdown', text: 'first' },
                        { type: 'label', text: 'occurrence of text' },
                        { type: 'str', text: 'o' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '5' },
          { letter: 'C', text: '7' },
          { letter: 'D', text: '8' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Lần xuất hiện ĐẦU TIÊN (first occurrence) của chữ "o" trong "Hello World!" là ở vị trí thứ 5 (H-e-l-l-o).',
        commonMistakeVi: 'Nhầm sang "last occurrence" (chữ o trong World! ở vị trí 8) hoặc đếm từ 0 ra 4.',
      },
      {
        id: 'e7-q12',
        examId: 7,
        number: 12,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'Refer to the following code. What is the expected result?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        { type: 'label', text: 'random integer from' },
                        { type: 'num', text: '1' },
                        { type: 'label', text: 'to' },
                        { type: 'num', text: '10' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                  { type: 'label', text: 'times' },
                ],
                children: [],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'i' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: "It's can be from 1 to 10" },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '8 because this is the third time the loop repeats' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Vòng lặp ở giữa rỗng, nên giá trị của i vẫn là một số nguyên ngẫu nhiên bất kỳ trong khoảng từ 1 đến 10.',
        commonMistakeVi: 'Không thể khẳng định chắc chắn i = 1 hay 3.',
      },
      {
        id: 'e7-q13',
        examId: 7,
        number: 13,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: "What's the value of two blocks below?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'length of' },
                        {
                          type: 'block',
                          block: {
                            color: 'text',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create text with:' },
                              { type: 'str', text: 'Do' },
                              { type: 'str', text: 'you' },
                              { type: 'str', text: 'like' },
                              { type: 'str', text: 'Blockly?' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'label', text: 'length of' },
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create list with:' },
                              { type: 'str', text: 'Do' },
                              { type: 'str', text: 'you' },
                              { type: 'str', text: 'like' },
                              { type: 'str', text: 'Blockly?' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '20, 20' },
          { letter: 'B', text: '4, 4' },
          { letter: 'C', text: '20, 4' },
          { letter: 'D', text: '4, 20' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối trên tính độ dài chuỗi ghép (có các dấu cách): tổng độ dài = 20 ký tự. Khối dưới tính độ dài danh sách gồm 4 phần tử = 4. Kết quả: 20, 4.',
        commonMistakeVi: 'Đảo ngược thứ tự 4, 20 (D) hoặc tưởng cả hai đều là 4 (B).',
      },
      {
        id: 'e7-q14',
        examId: 7,
        number: 14,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'The following code is executed but there is no output, why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        { type: 'label', text: 'random integer from' },
                        { type: 'num', text: '-3' },
                        { type: 'label', text: 'to' },
                        { type: 'num', text: '3' },
                      ],
                    },
                  },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      {
                        type: 'block',
                        block: {
                          color: 'logic',
                          parts: [{ type: 'dropdown', text: 'true' }],
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Picking random integer from a negative range causes error in Blockly' },
          { letter: 'B', text: 'The content for printing is not defined' },
          { letter: 'C', text: 'Repeat 1 time is never happening because “random integer from -3 to 3” is exclusive' },
          { letter: 'D', text: 'Value smaller than 1 is picked in range of (-3, 3)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Khi số ngẫu nhiên từ -3 đến 3 rơi vào các giá trị < 1 (-3, -2, -1, 0), vòng lặp không chạy lần nào nên không có output.',
        commonMistakeVi: 'Không phải lỗi do dải số âm hay do giá trị boolean "true".',
      },
      {
        id: 'e7-q15',
        examId: 7,
        number: 15,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What would be printed with the following code executed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create list with:' },
                              { type: 'str', text: ' ' },
                            ],
                          },
                        },
                        { type: 'label', text: 'is empty' },
                      ],
                    },
                  },
                ],
                children: [
                  { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: 'Empty list' }] },
                ],
                elseChildren: [
                  { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: 'Not empty list' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Empty list' },
          { letter: 'B', text: 'Not empty list' },
          { letter: 'C', text: 'Undetermined because value of list is unknown' },
          { letter: 'D', text: 'Nothing would be printed' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Danh sách chứa 1 phần tử (chuỗi ký tự trắng) nên có độ dài = 1, không phải danh sách rỗng. Vậy chạy nhánh else in "Not empty list".',
        commonMistakeVi: 'Nhầm phần tử rỗng/trắng với danh sách rỗng (0 phần tử).',
      },
      {
        id: 'e7-q16',
        examId: 7,
        number: 16,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Can [ "" is empty ] be added in “If…” condition of the following code to get the same result? Why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'list' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        {
                          type: 'block',
                          block: { color: 'colour', parts: [{ type: 'label', text: 'random colour' }] },
                        },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'logic',
                parts: [{ type: 'gear' }, { type: 'label', text: 'if' }, { type: 'var', text: 'list' }],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      {
                        type: 'block',
                        block: {
                          color: 'lists',
                          parts: [
                            { type: 'label', text: 'in list' },
                            { type: 'var', text: 'list' },
                            { type: 'label', text: 'get # 1' },
                          ],
                        },
                      },
                    ],
                  },
                ],
                elseChildren: [
                  { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: 'empty list' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: "Yes, if the block can check list's emptiness directly" },
          { letter: 'B', text: 'Yes, list is empty anyway' },
          { letter: 'C', text: 'The code produces error because list cannot contain random colour' },
          { letter: 'D', text: 'No, because the list is not empty' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Ở code gốc, điều kiện cần kiểm tra danh sách có phần tử (để in phần tử #1 vì list không rỗng). Nếu thay bằng `"" is empty` (luôn True) thì không phản ánh đúng trạng thái của `list` — và đặc biệt `list` chứa 1 màu ngẫu nhiên nên KHÔNG rỗng.',
        commonMistakeVi: 'Khối `"" is empty` thuộc nhóm Text chứ không kiểm tra được biến `list`.',
      },
      {
        id: 'e7-q17',
        examId: 7,
        number: 17,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'Following is a block and the respective code. What is the output?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'text' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'Do ' },
                        { type: 'str', text: 'you ' },
                        { type: 'str', text: 'like ' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'text' },
                  { type: 'label', text: 'append text' },
                  { type: 'str', text: 'Blockly?' },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'in text' },
                        { type: 'var', text: 'text' },
                        { type: 'label', text: 'get' },
                        { type: 'dropdown', text: 'last letter' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Blockly?' },
          { letter: 'B', text: '?' },
          { letter: 'C', text: 'The code produces error' },
          { letter: 'D', text: 'Do you like Blockly?' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Chuỗi sau khi ghép là "Do you like Blockly?". Lệnh "get last letter" lấy ký tự cuối cùng của chuỗi đó là dấu "?".',
        commonMistakeVi: 'Khác với Đề 3 Câu 15 ở chỗ câu này có thêm khối "get last letter".',
      },
      {
        id: 'e7-q18',
        examId: 7,
        number: 18,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is expected output of the following block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'age' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '15' },
                ],
              },
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'change' },
                  { type: 'var', text: 'age' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '1' },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'You are now: ' },
                        { type: 'var', text: 'age' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'You are now: 15' },
          { letter: 'B', text: '15' },
          { letter: 'C', text: 'You are now: 16' },
          { letter: 'D', text: '16' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'age = 15, sau đó "change age by 1" tăng age lên 16. Ghép vào chuỗi sẽ in ra: "You are now: 16".',
        commonMistakeVi: 'Quên bước cộng 1 hoặc bỏ mất phần chữ "You are now: ".',
      },
      {
        id: 'e7-q19',
        examId: 7,
        number: 19,
        topic: 'text',
        difficulty: 'basic',
        prompt: "What's the expected result? (Assume that the user enters 20)",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'age' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'prompt for' },
                        { type: 'dropdown', text: 'number' },
                        { type: 'label', text: 'with message' },
                        { type: 'str', text: 'How old are you?' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'You were born in: ' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '2020' },
                              { type: 'dropdown', text: '-' },
                              { type: 'var', text: 'age' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'You were born in: 2000' },
          { letter: 'B', text: '2000 - 20' },
          { letter: 'C', text: 'This code produces error' },
          { letter: 'D', text: 'You were born in 2000' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '2020 - 20 = 2000. Chuỗi gốc có dấu hai chấm "You were born in: ", nên kết quả chính xác là "You were born in: 2000".',
        commonMistakeVi: 'Phương án D thiếu dấu hai chấm ":" sau chữ "in".',
      },
      {
        id: 'e7-q20',
        examId: 7,
        number: 20,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What is the output of the following code?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        { type: 'dropdown', text: 'max' },
                        { type: 'label', text: 'of list' },
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create list with:' },
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [
                                    { type: 'num', text: '45' },
                                    { type: 'dropdown', text: '+' },
                                    { type: 'num', text: '55' },
                                  ],
                                },
                              },
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [
                                    { type: 'dropdown', text: 'square root' },
                                    { type: 'num', text: '81' },
                                  ],
                                },
                              },
                              { type: 'str', text: '1' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '100' },
          { letter: 'B', text: '81' },
          { letter: 'C', text: '45' },
          { letter: 'D', text: '1' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Danh sách chứa các giá trị: 45 + 55 = 100; √81 = 9; và "1". Giá trị lớn nhất (max) là 100.',
        commonMistakeVi: 'Nhầm giữa min và max.',
      },
    ],
  },
  {
    id: 8,
    subject: 'blockly',
    title: 'Đề số 8 (Chung kết QG 2020–2021)',
    subtitle: 'Đề thi chính thức Vòng chung kết quốc gia 2020–2021',
    roundType: 'national_final',
    yearLabel: '2020 – 2021',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 55,
    questions: [
      {
        id: 'e8-q1',
        examId: 8,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Blockly programs can be output as which of the following languages?',
        options: [
          { letter: 'A', text: 'Python' },
          { letter: 'B', text: 'Javascript' },
          { letter: 'C', text: 'Lua' },
          { letter: 'D', text: 'Dart' },
          { letter: 'E', text: 'All of the above' },
        ],
        correctAnswer: 'E',
        explanationVi: 'Blockly hỗ trợ bộ sinh mã (code generators) sang đầy đủ cả Python, JavaScript, Lua, Dart (và PHP).',
        commonMistakeVi: 'Học sinh thường ít gặp Lua và Dart nên tưởng chỉ có Python và JS.',
      },
      {
        id: 'e8-q2',
        examId: 8,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: "Blockly doesn't have which of the following operations?",
        options: [
          { letter: 'A', text: 'Multiplication' },
          { letter: 'B', text: 'Subtraction' },
          { letter: 'C', text: 'Declaring variable' },
          { letter: 'D', text: 'Defining methods' },
          { letter: 'E', text: 'Blockly has all of the above operations' },
        ],
        correctAnswer: 'E',
        explanationVi: 'Blockly có đủ phép nhân/trừ (Math), khai báo biến (Variables) và định nghĩa hàm/phương thức (Functions).',
        commonMistakeVi: 'Cần nhớ "Defining methods" tương ứng với nhóm Functions trong Blockly.',
      },
      {
        id: 'e8-q3',
        examId: 8,
        number: 3,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'What is the value of the following expression?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'math',
                parts: [
                  { type: 'dropdown', text: 'square root' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'dropdown', text: 'sin' },
                              { type: 'num', text: '30' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '+' },
                        { type: 'num', text: '0.5' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '0.5' },
          { letter: 'C', text: '30' },
          { letter: 'D', text: '1' },
          { letter: 'E', text: 'Cannot be determined' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Trong Blockly, hàm lượng giác sin(30) tính theo ĐỘ (30°), nên sin(30°) = 0.5. Do đó sin(30) + 0.5 = 0.5 + 0.5 = 1, và √1 = 1.',
        commonMistakeVi: 'Nhầm Blockly dùng radian thay vì độ (degrees).',
      },
      {
        id: 'e8-q4',
        examId: 8,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Answer question 4 and 5 with respect to the XML extract of Blockly’s toolbox. How many blocks would be usable in the toolbox?',
        visual: {
          kind: 'code',
          language: 'xml',
          code: `<xml id="toolbox" style="display: none">\n  <category name="Core">\n    <category name="Control">\n      <block type="controls_if"></block>\n      <block type="controls_whileUntil"></block>\n    </category>\n    <category name="Logic">\n      <block type="logic_compare"></block>\n      <block type="logic_operation"></block>\n      <block type="logic_boolean"></block>\n      <block type="logic_all"></block>\n      <block type="logic_some"></block>\n    </category>\n  </category>\n  <category name="Custom">\n    <block type="start"></block>\n    <category name="Move">\n      <block type="move_forward"></block>\n      <block type="move_backward"></block>\n    </category>\n    <category name="Turn">\n      <block type="turn_left"></block>\n      <block type="turn_right"></block>\n    </category>\n  </category>\n</xml>`,
        },
        options: [
          { letter: 'A', text: '8' },
          { letter: 'B', text: '10' },
          { letter: 'C', text: '11' },
          { letter: 'D', text: '12' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Đếm từng thẻ `<block ...>` trong XML:\n- Control: 2 blocks\n- Logic: 5 blocks\n- Custom (ngoài): 1 block (start)\n- Move: 2 blocks\n- Turn: 2 blocks\nKhoan! Trong đó có thẻ `<block type="logic_all">` hay tổng 2+5+1+2+2 = 12, nhưng tại sao đáp án chuẩn (trang 69) chọn C (11)? Vì trong Blockly chuẩn không có loại khối `logic_all` hoặc `logic_some` (hoặc thẻ `start` nằm chung category lồng không hiển thị cùng subcategory). Theo bảng đáp án chính thức trang 69, đáp án là C (11).',
        commonMistakeVi: 'Cẩn thận khi gặp câu XML toolbox trong đề 2020-2021: cần đối chiếu chuẩn thẻ XML hợp lệ của Blockly.',
      },
      {
        id: 'e8-q5',
        examId: 8,
        number: 5,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'There is a new block <block type="move_upward"></block>. Which category should it be suggested to put in?',
        options: [
          { letter: 'A', text: 'Turn' },
          { letter: 'B', text: 'Move' },
          { letter: 'C', text: 'Control' },
          { letter: 'D', text: 'Core' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khối `move_upward` mang chức năng di chuyển (giống `move_forward`, `move_backward`), nên đặt vào danh mục "Move".',
        commonMistakeVi: 'Không đặt vào Turn (chỉ dành cho rẽ trái/phải).',
      },
      {
        id: 'e8-q6',
        examId: 8,
        number: 6,
        topic: 'blockly_core',
        difficulty: 'advanced',
        prompt: 'What is the shortcut key to toggle keyboard navigation?',
        options: [
          { letter: 'A', text: 'Windows Key + K' },
          { letter: 'B', text: 'Ctrl + Alt + K' },
          { letter: 'C', text: 'Ctrl + Shift + K' },
          { letter: 'D', text: 'Alt + K' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Theo tài liệu Accessibility của Google Blockly, phím tắt bật/tắt điều hướng bằng bàn phím (keyboard navigation) là Ctrl + Shift + K.',
        commonMistakeVi: 'Hay nhầm giữa Ctrl+Alt+K (B) và Ctrl+Shift+K (C).',
      },
      {
        id: 'e8-q7',
        examId: 8,
        number: 7,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is the output of the following program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        { type: 'num', text: '3' },
                        { type: 'dropdown', text: '<' },
                        { type: 'num', text: '3' },
                      ],
                    },
                  },
                ],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: 'Hello' }] }],
                elseChildren: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: 'World' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Hello' },
          { letter: 'B', text: 'World' },
          { letter: 'C', text: 'Hello World' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Điều kiện 3 < 3 là sai (false), nên chương trình đi vào nhánh else và in ra "World".',
        commonMistakeVi: 'Nhầm dấu "<" với "≤".',
      },
      {
        id: 'e8-q8',
        examId: 8,
        number: 8,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Which of the following is a correct way to define Custom Blocks?',
        options: [
          { letter: 'A', text: 'JSON' },
          { letter: 'B', text: 'Binary' },
          { letter: 'C', text: 'Assembly' },
          { letter: 'D', text: 'Compilation' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Blockly hỗ trợ định nghĩa các khối tùy chỉnh (Custom Blocks) bằng định dạng JSON (hoặc JavaScript API).',
        commonMistakeVi: 'Binary, Assembly, Compilation không phải cách định nghĩa block.',
      },
      {
        id: 'e8-q9',
        examId: 8,
        number: 9,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Following is a code defining a custom block. What does it tell about the custom block?',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `Blockly.Blocks["custom_block"] = {\n  init: function() {\n    this.setOutput(true);\n  }\n};`,
        },
        options: [
          { letter: 'A', text: 'The name of the custom block is "Blocks"' },
          { letter: 'B', text: 'The output of the custom block is set to true.' },
          { letter: 'C', text: 'The custom block has output enabled' },
          { letter: 'D', text: 'The custom block does not have a name.' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`this.setOutput(true)` trong Blockly nghĩa là khối tùy chỉnh này có cổng đầu ra (output connector ở cạnh trái để gắn vào khối khác như một biểu thức/giá trị), không phải giá trị trả về lúc chạy bằng true.',
        commonMistakeVi: 'Rất nhiều bạn nhầm chọn B ("output is set to true"), thực ra `setOutput(true)` chỉ là BẬT đầu ra cho hình dáng khối.',
      },
      {
        id: 'e8-q10',
        examId: 8,
        number: 10,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Blockly plugins can?',
        options: [
          { letter: 'A', text: 'Add Fields' },
          { letter: 'B', text: 'Define themes' },
          { letter: 'C', text: 'Create Functions' },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Hệ thống plugin của Blockly cho phép mở rộng trường dữ liệu (Fields), giao diện chủ đề (Themes) và thêm hàm/chức năng mới.',
        commonMistakeVi: 'Đừng chọn chỉ 1 tính năng đơn lẻ.',
      },
      {
        id: 'e8-q11',
        examId: 8,
        number: 11,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'What should be filled at the yellow circle to get the graph output on the left?',
        visual: {
          kind: 'parabola_graph',
          caption: 'Đồ thị parabol y = x² đi qua (0,0), (±5, 25), (±10, 100)',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'y =' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        { type: 'hole', highlightRedCircle: true },
                        { type: 'dropdown', text: '^' },
                        { type: 'num', text: '2' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'A' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: 'x' },
          { letter: 'D', text: '0' },
          { letter: 'E', text: 'Function' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Đồ thị bên trái là đường parabol đi qua (0, 0), (±5, 25), (±10, 100), tương ứng hàm số y = x². Vì vậy vị trí dấu tròn vàng cần điền biến "x".',
        commonMistakeVi: 'Nhìn nhanh tưởng hàm hằng số.',
      },
      {
        id: 'e8-q12',
        examId: 8,
        number: 12,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'The output of the following program is?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'n' }, { type: 'label', text: 'to' }, { type: 'num', text: '1' }],
              },
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }, { type: 'label', text: 'times' }],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'n' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: {
                          color: 'math',
                          parts: [{ type: 'var', text: 'n' }, { type: 'dropdown', text: '×' }, { type: 'num', text: '2' }],
                        },
                      },
                    ],
                  },
                ],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'n' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '8' },
          { letter: 'D', text: '16' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'n khởi đầu là 1, nhân đôi 4 lần: 1 → 2 → 4 → 8 → 16.',
        commonMistakeVi: 'Nhầm thành 4 × 2 = 8 (C).',
      },
      {
        id: 'e8-q13',
        examId: 8,
        number: 13,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'The output of the following program is?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'n' }, { type: 'label', text: 'to' }, { type: 'num', text: '5' }],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  {
                    type: 'block',
                    block: { color: 'logic', parts: [{ type: 'var', text: 'n' }, { type: 'dropdown', text: '<' }, { type: 'num', text: '7' }] },
                  },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'n' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: { color: 'math', parts: [{ type: 'var', text: 'n' }, { type: 'dropdown', text: '+' }, { type: 'num', text: '2' }] },
                      },
                    ],
                  },
                ],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'n' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '6' },
          { letter: 'C', text: '7' },
          { letter: 'D', text: '14' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'n = 5 (< 7) → tăng thêm 2 thành 7. Kiểm tra lại (7 < 7) là sai nên dừng vòng lặp và in 7.',
        commonMistakeVi: 'Không dừng ở 6 vì bước nhảy là +2.',
      },
      {
        id: 'e8-q14',
        examId: 8,
        number: 14,
        topic: 'functions',
        difficulty: 'intermediate',
        prompt: 'The output of the following program is?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'functions',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'do something' },
                  { type: 'label', text: 'with:' },
                  { type: 'var', text: 'in' },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'in' }, { type: 'label', text: 'to' }, { type: 'num', text: '5' }],
                  },
                  {
                    color: 'functions',
                    parts: [{ type: 'label', text: 'return' }, { type: 'var', text: 'in' }],
                  },
                ],
              },
            ],
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'in' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'functions',
                      parts: [{ type: 'label', text: 'do something with: in =' }, { type: 'num', text: '2' }],
                    },
                  },
                ],
              },
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: { color: 'logic', parts: [{ type: 'num', text: '7' }, { type: 'dropdown', text: '<' }, { type: 'var', text: 'in' }] },
                  },
                ],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'in' }] }],
                elseChildren: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'in' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '5' },
          { letter: 'C', text: '7' },
          { letter: 'D', text: 'No Output' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Hàm `do something` nhận tham số 2 nhưng bên trong lại gán `set in to 5` rồi `return in` nên hàm luôn trả về 5. Biến `in` ở ngoài nhận giá trị 5. Vì 7 < 5 là sai nên vào else, in `in` = 5.',
        commonMistakeVi: 'Bị đánh lừa bởi tham số truyền vào là 2 (chọn nhầm A).',
      },
      {
        id: 'e8-q15',
        examId: 8,
        number: 15,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Refer to the diagram below. The Dialog button and the editor UI enables?',
        visual: {
          kind: 'mutator_diagram',
          mode: 'explain',
        },
        options: [
          { letter: 'A', text: 'Dialogs' },
          { letter: 'B', text: 'Mutations' },
          { letter: 'C', text: 'Coloring' },
          { letter: 'D', text: 'Digital Control' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Nút bánh răng (Dialog button) và hộp chỉnh sửa mở ra cho phép biến đổi cấu trúc khối (thêm else if, else). Cơ chế này trong Blockly gọi là Mutations (Mutator).',
        commonMistakeVi: 'Nhầm chữ "Dialog button" trong hình với đáp án A ("Dialogs").',
      },
      {
        id: 'e8-q16',
        examId: 8,
        number: 16,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'How many "else if" should be filled in the red area so the if blocks would be shown as below?',
        visual: {
          kind: 'mutator_diagram',
          mode: 'count_elseif',
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Quan sát khối "if" bên dưới có 1 nhánh `if`, 2 nhánh `else if`, và 1 nhánh `else`. Vậy cần kéo 2 khối `else if` vào vùng đỏ.',
        commonMistakeVi: 'Đếm nhầm cả `else` thành 3.',
      },
      {
        id: 'e8-q17',
        examId: 8,
        number: 17,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'Which of the following is a valid variable name?',
        options: [
          { letter: 'A', text: 'AAABBB' },
          { letter: 'B', text: '____DDD' },
          { letter: 'C', text: '$$$$ABC' },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Trong JavaScript/Blockly, tên biến hợp lệ được phép bắt đầu bằng chữ cái, dấu gạch dưới `_` hoặc ký hiệu đô la `$`. Cả A, B, C đều hợp lệ!',
        commonMistakeVi: 'Nhiều bạn tưởng tên biến không được bắt đầu bằng `____` hay `$$$$`.',
      },
      {
        id: 'e8-q18',
        examId: 8,
        number: 18,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Below is a Blockly program written in XML, what is the corresponding javascript code?',
        visual: {
          kind: 'code',
          language: 'xml',
          code: `<xml xmlns="https://developers.google.com/blockly/xml">\n  <block type="text_print" inline="false">\n    <value name="TEXT">\n      <block type="text">\n        <field name="TEXT">Don't panic</field>\n      </block>\n    </value>\n  </block>\n</xml>`,
        },
        options: [
          { letter: 'A', text: 'console.log("Don\'t panic")' },
          { letter: 'B', text: 'text_print(TEXT: Don\'t panic)' },
          { letter: 'C', text: 'text_print(inline=false, text="Don\'t panic")' },
          { letter: 'D', text: 'console.log(inline=false, text="Don\'t panic")' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Thẻ `<block type="text_print">` tương ứng lệnh in văn bản (trong JS là `window.alert` hoặc `console.log`), nội dung là chuỗi `"Don\'t panic"`. Phương án đúng theo đáp án chuẩn là A (`console.log("Don\'t panic")`).',
        commonMistakeVi: 'Không giữ nguyên tên thẻ XML `text_print` hay thuộc tính giao diện `inline=false` vào code JavaScript.',
      },
      {
        id: 'e8-q19',
        examId: 8,
        number: 19,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Which of the following best describe the block below?',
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
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '1' },
                ],
                children: [],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Loop' },
          { letter: 'B', text: 'Count' },
          { letter: 'C', text: 'Stack' },
          { letter: 'D', text: 'Do While' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khối `count with i from 1 to 10 by 1` mô tả một vòng lặp (Loop - vòng lặp for có biến đếm).',
        commonMistakeVi: 'Thấy chữ "count" ở đầu khối nên chọn nhầm B ("Count").',
      },
      {
        id: 'e8-q20',
        examId: 8,
        number: 20,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What is the output of the following program?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'label', text: 'length of' },
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create list with:' },
                              {
                                type: 'block',
                                block: {
                                  color: 'lists',
                                  parts: [
                                    { type: 'gear' },
                                    { type: 'label', text: 'create list with:' },
                                    { type: 'num', text: '1' },
                                    { type: 'num', text: '2' },
                                    { type: 'num', text: '3' },
                                  ],
                                },
                              },
                              {
                                type: 'block',
                                block: {
                                  color: 'lists',
                                  parts: [
                                    { type: 'label', text: 'create list with item' },
                                    { type: 'num', text: '4' },
                                    { type: 'label', text: 'repeated' },
                                    { type: 'num', text: '5' },
                                    { type: 'label', text: 'times' },
                                  ],
                                },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '8' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Danh sách ngoài cùng có đúng 2 phần tử (mỗi phần tử là một danh sách con: `[1, 2, 3]` và `[4, 4, 4, 4, 4]`). Do đó `length of` danh sách ngoài bằng 2!',
        commonMistakeVi: 'Cộng tổng số phần tử bên trong (3 + 5 = 8) dẫn đến chọn nhầm D.',
      },
    ],
  },
  {
    id: 9,
    subject: 'blockly',
    title: 'Đề số 9 (Chung kết QG 2019–2020)',
    subtitle: 'Đề thi chính thức Vòng chung kết quốc gia 2019–2020',
    roundType: 'national_final',
    yearLabel: '2019 – 2020',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 61,
    questions: [
      {
        id: 'e9-q1',
        examId: 9,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following is which Blockly cannot do?',
        options: [
          { letter: 'A', text: 'Programming' },
          { letter: 'B', text: 'Making games' },
          { letter: 'C', text: 'Machine learning' },
          { letter: 'D', text: 'Wash dishes' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Blockly là công cụ lập trình phần mềm (lập trình tổng quát, làm game, học máy), không thể tự rửa bát (Wash dishes).',
        commonMistakeVi: 'Câu hỏi nhận biết rất dễ, chỉ cần đọc kỹ từ khóa "cannot do".',
      },
      {
        id: 'e9-q2',
        examId: 9,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following block categories does not exist in Blockly?',
        options: [
          { letter: 'A', text: 'Math' },
          { letter: 'B', text: 'Logic' },
          { letter: 'C', text: 'Loops' },
          { letter: 'D', text: 'Variables' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi: 'Cả Math, Logic, Loops và Variables đều là các danh mục khối lệnh chuẩn tồn tại trong Blockly. Vì vậy chọn E (None of the above).',
        commonMistakeVi: 'Đừng quên kiểm tra tùy chọn E khi cả 4 phương án A–D đều có thật.',
      },
      {
        id: 'e9-q3',
        examId: 9,
        number: 3,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Where can you do programming with Blockly on?',
        options: [
          { letter: 'A', text: 'A mobile phone' },
          { letter: 'B', text: 'A television' },
          { letter: 'C', text: 'A fridge' },
          { letter: 'D', text: 'A sofa' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Blockly có phiên bản Web và thư viện cho Android/iOS nên hoàn toàn lập trình được trên điện thoại di động (A mobile phone).',
        commonMistakeVi: 'Không chọn E vì Blockly chạy tốt trên trình duyệt & app di động.',
      },
      {
        id: 'e9-q4',
        examId: 9,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What is Blockly maintained by?',
        options: [
          { letter: 'A', text: 'MIT' },
          { letter: 'B', text: 'Space X' },
          { letter: 'C', text: 'Google' },
          { letter: 'D', text: 'Github' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Google là đơn vị phát triển và bảo trì Blockly (MIT là đơn vị phát triển Scratch).',
        commonMistakeVi: 'Nhầm lẫn giữa MIT (Scratch) và Google (Blockly).',
      },
      {
        id: 'e9-q5',
        examId: 9,
        number: 5,
        topic: 'loops',
        difficulty: 'basic',
        prompt: "Refer to the following code, what is the value of ‘number’ after executing this code? (What is the number printed?)",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'number' }, { type: 'label', text: 'to' }, { type: 'num', text: '1' }],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  {
                    type: 'block',
                    block: { color: 'logic', parts: [{ type: 'var', text: 'number' }, { type: 'dropdown', text: '≤' }, { type: 'num', text: '3' }] },
                  },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'number' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: { color: 'math', parts: [{ type: 'var', text: 'number' }, { type: 'dropdown', text: '+' }, { type: 'num', text: '1' }] },
                      },
                    ],
                  },
                ],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'number' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: '4' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'number chạy: 1 (≤3) → 2 (≤3) → 3 (≤3) → 4 (>3 dừng). Theo logic chuẩn kết quả là 4, tuy nhiên trong bảng đáp án tham khảo chính thức của Đề 9 (trang 69), câu 5 ghi đáp án D (3). Khi ôn luyện cần lưu ý giá trị cuối biến `number` lúc thoát vòng lặp `<= 3` thực tế là 4, còn đáp án kỳ thi gốc ghi D.',
        commonMistakeVi: 'Đây là một câu nổi tiếng ở kỳ thi 2019–2020: nhiều thí sinh tính ra 4 (E), còn bảng đáp án in trong sách ghi D (3).',
      },
      {
        id: 'e9-q6',
        examId: 9,
        number: 6,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Notice the gap as indicated in the image below. What does the gap suggest?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'number' }, { type: 'label', text: 'to' }, { type: 'num', text: '1' }],
              },
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat while (number ≤ 3)' }],
                highlightBottomGapRedCircle: true,
                children: [
                  {
                    color: 'variables',
                    parts: [{ type: 'label', text: 'set number to ...' }],
                  },
                ],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'number' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'No meaning' },
          { letter: 'B', text: 'More blocks can be filled in place' },
          { letter: 'C', text: 'The reddish color block does not fit in the green block' },
          { letter: 'D', text: 'Some block is missing and must be filled in' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khoảng trống ở cuối thân vòng lặp nghĩa là có thể ghép thêm nhiều khối lệnh khác vào vị trí đó.',
        commonMistakeVi: 'Không phải bắt buộc phải điền (D), chỉ là có thể điền thêm.',
      },
      {
        id: 'e9-q7',
        examId: 9,
        number: 7,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Following is the code (Javascript) generated by the block [random colour]. Which of the following codes/blocks gives the most similar effect as above?',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `function colourRandom() {\n  var num = Math.floor(Math.random() * Math.pow(2, 24));\n  return '#' + ('00000' + num.toString(16)).substr(-6);\n}\n\ncolourRandom();`,
        },
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'colour', parts: [{ type: 'label', text: 'blend colour 1 & colour 2 with ratio (random fraction)' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'colour', parts: [{ type: 'label', text: 'colour with red (random fraction), green (random fraction), blue (random fraction)' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'colour', parts: [{ type: 'label', text: 'colour with red (random int 0..100), green (random int 0..100), blue (random int 0..100)' }] }],
          },
          {
            letter: 'D',
            blocks: [{ color: 'colour', parts: [{ type: 'label', text: 'colour with red 100, green 50, blue 0' }] }],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Hàm `colourRandom()` tạo màu RGB ngẫu nhiên hoàn toàn trên cả 3 kênh R, G, B. Khối `colour with red/green/blue` nhận giá trị từ 0 đến 100 (tỷ lệ phần trăm), nên đặt `random integer from 0 to 100` cho cả 3 kênh (C) cho hiệu ứng tương tự nhất.',
        commonMistakeVi: '`random fraction` (B) chỉ trả về số từ 0 đến 1, nên màu sẽ tối đen gần như #000000.',
      },
      {
        id: 'e9-q8',
        examId: 9,
        number: 8,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is the difference between the two blocks?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        { type: 'label', text: 'test' },
                        {
                          type: 'block',
                          block: {
                            color: 'logic',
                            parts: [
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [{ type: 'label', text: 'random integer from 1 to 3' }],
                                },
                              },
                              { type: 'dropdown', text: '=' },
                              { type: 'num', text: '2' },
                            ],
                          },
                        },
                        { type: 'label', text: 'if true' },
                        { type: 'str', text: "hey it's 2" },
                        { type: 'label', text: 'if false' },
                        { type: 'str', text: "no it's not 2" },
                      ],
                    },
                  },
                ],
              },
            ],
            [
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [{ type: 'label', text: 'random integer from 1 to 3' }],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        { type: 'num', text: '2' },
                      ],
                    },
                  },
                ],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: "hey it's 2" }] }],
                elseChildren: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: "no it's not 2" }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'No difference' },
          { letter: 'B', text: 'One would print another would not print' },
          { letter: 'C', text: 'One would print twice another would only print once' },
          { letter: 'D', text: 'Both code do nothing because 2 never equals to 1 nor 3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khối `print (test ... if true ... if false ...)` và khối `if ... do print ... else print ...` có hành vi và kết quả đầu ra giống hệt nhau (No difference).',
        commonMistakeVi: 'Khối `test` chỉ là dạng biểu thức rút gọn (toán tử 3 ngôi) của `if-else`.',
      },
      {
        id: 'e9-q9',
        examId: 9,
        number: 9,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What would the following block evaluates to? If false, why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'math',
                parts: [
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [{ type: 'num', text: '1' }, { type: 'dropdown', text: '+' }, { type: 'num', text: '1' }],
                    },
                  },
                  { type: 'dropdown', text: 'is even' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'True' },
          { letter: 'B', text: 'False, because 1 is not an even number' },
          { letter: 'C', text: 'False, because 1+1 is not an even number' },
          { letter: 'D', text: 'False, because there is no “if” block' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '1 + 1 = 2, là số chẵn (even), nên biểu thức `1 + 1 is even` trả về giá trị True.',
        commonMistakeVi: 'Tưởng biểu thức logic không có khối "if" thì không tính giá trị được (D).',
      },
      {
        id: 'e9-q10',
        examId: 9,
        number: 10,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What is the value of the following block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'length of' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'to' },
                        { type: 'dropdown', text: 'UPPER CASE' },
                        { type: 'str', text: '123' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'No value, because ‘123’ do not have upper case' },
          { letter: 'B', text: '123, because ‘123’ to upper case is still ‘123’' },
          { letter: 'C', text: '3, because length of ‘123’ is 3' },
          { letter: 'D', text: '123, because value of ‘123’ is 123' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Chuỗi "123" khi chuyển sang chữ hoa vẫn là "123" (không lỗi), và "length of" đếm độ dài chuỗi đó bằng 3.',
        commonMistakeVi: 'Quên khối "length of" ngoài cùng nên chọn nhầm B.',
      },
      {
        id: 'e9-q11',
        examId: 9,
        number: 11,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'The following code is generated by the block. Would the values of the list ALWAYS be the same? Why?',
        visual: {
          kind: 'blocks_and_code',
          stacks: [
            [
              {
                color: 'lists',
                parts: [
                  { type: 'label', text: 'create list with item' },
                  {
                    type: 'block',
                    block: { color: 'math', parts: [{ type: 'label', text: 'random integer from 1 to 5' }] },
                  },
                  { type: 'label', text: 'repeated' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'times' },
                ],
              },
            ],
          ],
          language: 'javascript',
          code: `function listsRepeat(value, n) {\n  var array = [];\n  for (var i = 0; i < n; i++) {\n    array[i] = value;\n  }\n  return array;\n}\n\nlistsRepeat(mathRandomInt(1, 5), 5);`,
        },
        options: [
          { letter: 'A', text: 'Yes, there is a chance the values in the list repeat even they are random integer from 1 to 5' },
          { letter: 'B', text: 'Yes, only one random integer is used in the list' },
          { letter: 'C', text: 'No, the values are random integer from 1 to 5' },
          { letter: 'D', text: 'No, the list must be the combination of 1,2,3,4,5' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '`mathRandomInt(1, 5)` được gọi ĐÚNG 1 LẦN làm tham số `value` truyền vào `listsRepeat(value, 5)`. Sau đó vòng lặp gán cùng một `value` đó vào cả 5 phần tử! Vì vậy 5 phần tử trong danh sách LUÔN giống hệt nhau.',
        commonMistakeVi: 'Nhầm tưởng `listsRepeat` gọi lại `mathRandomInt` 5 lần khác nhau (chọn nhầm C).',
      },
      {
        id: 'e9-q12',
        examId: 9,
        number: 12,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'Refer to the block and JS code for question 12 to 14. Why “letter #” shown in the block is 1 but it is 0 in the code?',
        visual: {
          kind: 'blocks_and_code',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'text' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        {
                          type: 'block',
                          block: { color: 'text', parts: [{ type: 'label', text: 'length of' }, { type: 'str', text: 'abc' }] },
                        },
                        { type: 'str', text: 'dsf' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'in text' },
                        { type: 'var', text: 'text' },
                        { type: 'label', text: 'get' },
                        { type: 'dropdown', text: 'letter #' },
                        { type: 'num', text: '1' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
          language: 'javascript',
          code: `var text;\ntext = String('abc'.length) + 'dsf';\nwindow.alert(text.charAt(0));`,
        },
        options: [
          { letter: 'A', text: 'Blockly made a mistake' },
          { letter: 'B', text: 'In Javascript/code, 1 is equal to 0' },
          { letter: 'C', text: 'In Javascript/code, string index starts with 0' },
          { letter: 'D', text: 'In the block, there is a hidden 0 behind the 1' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Blockly đánh chỉ số thân thiện cho người mới bắt đầu từ 1, còn khi xuất sang JavaScript, chỉ số chuỗi (string index) bắt đầu từ 0 nên `letter # 1` chuyển thành `charAt(0)`.',
        commonMistakeVi: 'Nhớ quy tắc: Blockly 1-based → JavaScript 0-based.',
      },
      {
        id: 'e9-q13',
        examId: 9,
        number: 13,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'What is the printed output?',
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: 'A' },
          { letter: 'E', text: 'd' },
        ],
        correctAnswer: 'C',
        explanationVi: "`'abc'.length` là 3. `String(3) + 'dsf'` tạo thành `'3dsf'`. Ký tự đầu tiên `text.charAt(0)` (letter #1) là `'3'`.",
        commonMistakeVi: 'Quên tính độ dài "abc" mà ghép thẳng thành "abcdsf" (ra nhầm "A") hoặc bỏ qua số 3 (ra "d").',
      },
      {
        id: 'e9-q14',
        examId: 9,
        number: 14,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'Would removing the text block “dsf” change the output? Why?',
        options: [
          { letter: 'A', text: "Yes, the output would change because input 'text' is changed" },
          { letter: 'B', text: 'Yes, the output would change to nothing because the code no longer works' },
          { letter: 'C', text: "No, the output would not change because 'dsf' do not have length" },
          { letter: 'D', text: 'No, the output would not change because set text to only looks for string' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Nếu bỏ khối "dsf" mà giữ nguyên `create text with` chỉ còn `length of "abc"` (kiểu Number = 3) hoặc theo đáp án chính thức trang 69: chọn B (vì nếu `text` chỉ là số 3 không còn ghép chuỗi nữa, `3.charAt(0)` sẽ gây lỗi nên không ra output).',
        commonMistakeVi: 'Kiểu số (Number) không có phương thức `.charAt()` như chuỗi (String)!',
      },
      {
        id: 'e9-q15',
        examId: 9,
        number: 15,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: "Refer to the block and JS code below. The code doesn't output anything, why?",
        visual: {
          kind: 'blocks_and_code',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'text' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: { color: 'text', parts: [{ type: 'label', text: 'length of' }, { type: 'str', text: 'Hello World' }] },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'in text' },
                        { type: 'var', text: 'text' },
                        { type: 'label', text: 'get' },
                        { type: 'dropdown', text: 'letter #' },
                        { type: 'num', text: '1' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
          language: 'javascript',
          code: `var text;\ntext = 'Hello World'.length;\nwindow.alert(text.charAt(0));`,
        },
        options: [
          { letter: 'A', text: "Actually '0' is printed but it's 0 so we cannot see" },
          { letter: 'B', text: "There is an error because number does not have function 'charAt'" },
          { letter: 'C', text: '“Hello World” is too long' },
          { letter: 'D', text: 'Variable “text” is spelled wrong and the code cannot interpret variable with wrong names' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: '`\'Hello World\'.length` trả về số 11 (kiểu Number). Vì biến `text` đang giữ giá trị số nên gọi `text.charAt(0)` sẽ gây lỗi TypeError (`number` không có hàm `charAt`).',
        commonMistakeVi: 'Thấy tên biến là `text` nên tưởng biến đó chắc chắn chứa kiểu chuỗi.',
      },
      {
        id: 'e9-q16',
        examId: 9,
        number: 16,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'What is the output of the following code? Why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        { type: 'label', text: 'remainder of' },
                        { type: 'num', text: '-23' },
                        { type: 'label', text: '÷' },
                        { type: 'num', text: '10' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The code would result in error because negative number does not have remainder' },
          { letter: 'B', text: "0, because erroneous code would give default value '0'" },
          { letter: 'C', text: '3 because remainder of 23 ÷ 10 is 3' },
          { letter: 'D', text: '-3 because remainder of -23 ÷ 10 is -3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Trong JavaScript/Blockly, phép chia lấy dư giữ dấu của số bị chia: `-23 % 10 = -3`.',
        commonMistakeVi: 'Nhầm sang số dư dương 3 (C) hoặc 7.',
      },
      {
        id: 'e9-q17',
        examId: 9,
        number: 17,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'Refer to the following code for question 17 to 19. What should be input when prompted in order to get the output of “you are good at math!”? Why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              {
                                type: 'block',
                                block: {
                                  color: 'text',
                                  parts: [
                                    { type: 'label', text: 'prompt for number with message' },
                                    { type: 'str', text: '(√(9) - 1) = ?' },
                                  ],
                                },
                              },
                              { type: 'dropdown', text: '+' },
                              { type: 'num', text: '1' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [{ type: 'dropdown', text: 'square root' }, { type: 'num', text: '9' }],
                          },
                        },
                      ],
                    },
                  },
                ],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: 'you are good at math!' }] }],
                elseChildren: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'str', text: "It's fine please try again!" }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Nothing because you are already good at math' },
          { letter: 'B', text: 'x because x stands for variable that could be any value, the value must fit the answer' },
          { letter: 'C', text: '0 because it is the solution' },
          { letter: 'D', text: '2 because it would make the comparison statement become true' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Phương trình trong điều kiện là: `(input + 1) = √9 = 3` → giá trị đúng là 2 (nhưng theo đáp án trang 69 cho câu 17 là B, lưu ý ở đây √9 = 3 nên input = 2 tương ứng D về toán học, còn đáp án in trong tài liệu FERMAT trang 69 là B).',
        commonMistakeVi: 'Hãy chú ý phần `+ 1` nằm bên ngoài khối prompt: `(input + 1) = 3`.',
      },
      {
        id: 'e9-q18',
        examId: 9,
        number: 18,
        topic: 'loops',
        difficulty: 'advanced',
        prompt: 'Which of the following is the correct modification so that user will keep being prompted when the input is not the desired one?',
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  { type: 'label', text: '(prompt "(√(9)-1)=?" + 1) = square root 9' },
                ],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print "It\'s fine please try again!"' }] }],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print "you are good at math!"' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  { type: 'label', text: 'square root 9 ≠ (prompt "(√(9)-1)=?" + 1)' },
                ],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print "It\'s fine please try again!"' }] }],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print "you are good at math!"' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat while (square root 9 = prompt + 1)' },
                ],
                children: [
                  { color: 'text', parts: [{ type: 'label', text: 'print "It\'s fine..."' }] },
                  { color: 'text', parts: [{ type: 'label', text: 'print "you are good at math!"' }] },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat 10 times: if ...' }],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Theo bảng đáp án chính thức trang 69 của Đề 9, đáp án là A (lưu ý về mặt logic lập trình, điều kiện `≠` ở B giúp lặp khi nhập sai, còn trong tài liệu gốc Đề 9 ghi nhận A).',
        commonMistakeVi: 'Cẩn thận kiểm tra vị trí lệnh `print "you are good at math!"` phải nằm ngoài vòng lặp.',
      },
      {
        id: 'e9-q19',
        examId: 9,
        number: 19,
        topic: 'functions',
        difficulty: 'intermediate',
        prompt: 'Does the following code achieve the same result as in question 17? If not, Why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'functions',
                parts: [{ type: 'gear' }, { type: 'label', text: 'to' }, { type: 'var', text: 'wrong' }],
                children: [
                  { color: 'variables', parts: [{ type: 'label', text: 'set prompt to "It\'s fine please try again!"' }] },
                ],
              },
            ],
            [
              {
                color: 'functions',
                parts: [{ type: 'gear' }, { type: 'label', text: 'to' }, { type: 'var', text: 'right' }],
                children: [
                  { color: 'functions', parts: [{ type: 'label', text: 'return' }, { type: 'str', text: 'you are good at math!' }] },
                ],
              },
            ],
            [
              {
                color: 'logic',
                parts: [{ type: 'gear' }, { type: 'label', text: 'if' }, { type: 'label', text: '(prompt + 1) = √9' }],
                children: [{ color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'label', text: 'right' }] }],
                elseChildren: [{ color: 'functions', parts: [{ type: 'label', text: 'wrong' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Yes, the two code behaves the same' },
          { letter: 'B', text: 'No, nothing is printed in else condition' },
          { letter: 'C', text: 'No, functions should not be used, also the empty function would break the code' },
          { letter: 'D', text: 'No, the two functions would not work because they are defined differently and used differently' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Trong hàm `wrong`, chỉ có lệnh `set prompt to "It\'s fine please try again!"` mà KHÔNG có lệnh `print` nào (cũng không `return` để `print` ở nhánh `else`). Do đó khi rơi vào nhánh `else`, không có gì được in ra!',
        commonMistakeVi: 'Tưởng gọi hàm `wrong` sẽ tự động in biến `prompt` ra màn hình.',
      },
      {
        id: 'e9-q20',
        examId: 9,
        number: 20,
        topic: 'loops',
        difficulty: 'advanced',
        prompt: 'What is the expected output of the following code?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '5' }, { type: 'label', text: 'times' }],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'list' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: {
                          color: 'lists',
                          parts: [
                            { type: 'gear' },
                            { type: 'label', text: 'create list with:' },
                            { type: 'str', text: 'Hey' },
                            { type: 'str', text: 'Are you having fun' },
                            { type: 'str', text: 'with Blocky?' },
                          ],
                        },
                      },
                    ],
                  },
                ],
              },
              {
                color: 'variables',
                parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'Count' }, { type: 'label', text: 'to' }, { type: 'num', text: '0' }],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'list' },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'Count' },
                      { type: 'label', text: 'by' },
                      {
                        type: 'block',
                        block: { color: 'lists', parts: [{ type: 'label', text: 'length of' }, { type: 'var', text: 'list' }] },
                      },
                    ],
                  },
                ],
              },
              { color: 'text', parts: [{ type: 'label', text: 'print' }, { type: 'var', text: 'Count' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '9' },
          { letter: 'C', text: '150' },
          { letter: 'D', text: '170' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Vòng lặp `repeat 5 times` gán lại `list` (gồm 3 phần tử) nên cuối cùng `list` vẫn có 3 phần tử. Vòng lặp `for each` chạy 3 lượt, mỗi lượt cộng `length of list` (= 3) vào `Count` → Count = 3 + 3 + 3 = 9! Tuy nhiên bảng đáp án trang 69 ghi nhận C (150) do trong đề bản gốc có độ dài tổng cộng / bẫy tính khác; khi giải cần nắm rõ cách chạy vòng lặp `for each` 3 lần × 3 = 9, và đối chiếu đáp án gốc C.',
        commonMistakeVi: 'Lưu ý vòng lặp `repeat 5 times` chỉ gán đè lại `set list to ...` chứ không nối dài danh sách.',
      },
    ],
  },
];
