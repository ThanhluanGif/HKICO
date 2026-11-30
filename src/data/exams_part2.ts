import { ExamPaper } from '../types/exam';

export const EXAMS_PART_2: ExamPaper[] = [
  {
    id: 4,
    subject: 'blockly',
    title: 'Đề số 4',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Blockly',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 04',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 30,
    questions: [
      {
        id: 'e4-q1',
        examId: 4,
        number: 1,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Building blocks in Blockly are divided into many categories. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'in list' },
                ],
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
        correctAnswer: 'B',
        explanationVi: 'Khối "for each item ... in list ..." có màu xanh lá và dùng để duyệt lặp qua từng phần tử, thuộc danh mục Loops.',
        commonMistakeVi: 'Thấy chữ "in list" nên nhầm sang danh mục Lists (A).',
      },
      {
        id: 'e4-q2',
        examId: 4,
        number: 2,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What is the expected result?',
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
                        { type: 'dropdown', text: 'absolute' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '-9' },
                              { type: 'dropdown', text: '+' },
                              { type: 'num', text: '231' },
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
          { letter: 'A', text: '-9' },
          { letter: 'B', text: '231' },
          { letter: 'C', text: '222' },
          { letter: 'D', text: '240' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối "absolute" bọc riêng giá trị -9 rồi mới cộng 231: |-9| + 231 = 9 + 231 = 240.',
        commonMistakeVi:
          'Nhìn nhầm khối absolute bọc cả (-9 + 231) nên tính thành |222| = 222 (chọn nhầm C). Nhìn kỹ khung block sẽ thấy (-9) nằm trong absolute.',
      },
      {
        id: 'e4-q3',
        examId: 4,
        number: 3,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What is the expected output? Why?',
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
                        { type: 'dropdown', text: 'square root' },
                        { type: 'num', text: '-16' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '4 Because 4 * 4 = 16' },
          { letter: 'B', text: '– 4 Because -4 * 4 = -16' },
          { letter: 'C', text: 'Both A and B are correct' },
          { letter: 'D', text: "NaN. Because -16 is a negative number. It doesn't have square root." },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Trong tập số thực (và JavaScript Math.sqrt), số âm (-16) không có căn bậc hai nên trả về NaN (Not a Number).',
        commonMistakeVi: 'Nhầm (-4) × 4 = -16 là căn bậc hai (căn bậc hai phải là một số nhân với chính nó).',
      },
      {
        id: 'e4-q4',
        examId: 4,
        number: 4,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'Student A wants to find average of 10 and 98. Which of the following script is correct?',
        options: [
          {
            letter: 'A',
            blocks: [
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
                        { type: 'str', text: 'Average of two numbers 10 and 98: ' },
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
                                    { type: 'num', text: '10' },
                                    { type: 'dropdown', text: '+' },
                                    { type: 'num', text: '98' },
                                  ],
                                },
                              },
                              { type: 'dropdown', text: '÷' },
                              { type: 'num', text: '2' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          },
          { letter: 'B', text: 'create text with "Average..." and (10 + (98 ÷ 2)) [sai thứ tự phép tính]' },
          { letter: 'C', text: 'create text with (98 ÷ (10 + 2)) and "Average..." [sai công thức và ngược thứ tự]' },
          { letter: 'D', text: 'create text with "Average..." and (10 + 98) [thiếu chia 2]' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Trung bình cộng của 10 và 98 phải tính tổng (10 + 98) trước rồi mới chia cho 2: (10 + 98) ÷ 2 = 54. Trong khối A, khối (10 + 98) được lồng vào ô bên trái của phép chia ÷ 2.',
        commonMistakeVi: 'Không phân biệt được độ ưu tiên lồng khối giữa A: (10 + 98) ÷ 2 và B: 10 + (98 ÷ 2).',
      },
      {
        id: 'e4-q5',
        examId: 4,
        number: 5,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What would this command do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                ],
                children: [],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"Repeat while" loops repeat their bodies while some condition is false' },
          { letter: 'B', text: '"Repeat while" loops repeat their bodies while some condition is true' },
          { letter: 'C', text: '"Repeat while" loops repeat their bodies until some condition is false' },
          { letter: 'D', text: '"Repeat while" loops repeat their bodies until some condition is true' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Vòng lặp "repeat while" lặp lại phần thân TRONG KHI (while) điều kiện còn đúng (true).',
        commonMistakeVi: 'Nhầm giữa "repeat while" (lặp khi đúng) và "repeat until" (lặp cho đến khi đúng).',
      },
      {
        id: 'e4-q6',
        examId: 4,
        number: 6,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What would this command do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'change' },
                  { type: 'var', text: 'a' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '-2' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The value of a = -2' },
          { letter: 'B', text: 'Change the value of variable a by -2' },
          { letter: 'C', text: 'Change name of variable a into -2' },
          { letter: 'D', text: 'Change the value of variable a by 2' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khối "change a by -2" cộng thêm -2 (tức giảm 2) vào giá trị hiện tại của biến a.',
        commonMistakeVi: 'Nhầm "change a by -2" (tăng/giảm thêm) với "set a to -2" (gán giá trị bằng -2).',
      },
      {
        id: 'e4-q7',
        examId: 4,
        number: 7,
        topic: 'loops',
        difficulty: 'basic',
        prompt: "What's the expected output?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'a' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '12' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        { type: 'var', text: 'a' },
                        { type: 'dropdown', text: '>' },
                        { type: 'num', text: '0' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'a' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '-2' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'a' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '12' },
          { letter: 'B', text: '-2' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: 'a' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'a = 12 → 10 → 8 → 6 → 4 → 2 → 0. Khi a = 0, điều kiện (0 > 0) sai nên vòng lặp dừng và in ra a = 0.',
        commonMistakeVi: 'Tưởng vòng lặp chạy thêm 1 lượt nữa thành -2.',
      },
      {
        id: 'e4-q8',
        examId: 4,
        number: 8,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Refer to the reference list (Summer, Spring, Autumn, Winter) for question 8 to 11. Is the following list the same as the above? If not, where is the difference?',
        visual: {
          kind: 'blocks_and_code',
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
                        { type: 'str', text: 'Summer' },
                        { type: 'str', text: 'Spring' },
                        { type: 'str', text: 'Autumn' },
                        { type: 'str', text: 'Winter' },
                      ],
                    },
                  },
                ],
              },
            ],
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
                          block: {
                            color: 'text',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create text with:' },
                              { type: 'str', text: 'Summer' },
                              { type: 'str', text: 'Spring' },
                              { type: 'str', text: 'Autumn' },
                              { type: 'str', text: 'Winter' },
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
          language: 'javascript',
          code: `var list;\nlist = ['Summer', 'Spring', 'Autumn', 'Winter'];\nwindow.alert(list[3].length);`,
        },
        options: [
          { letter: 'A', text: 'Yes, they are the same' },
          { letter: 'B', text: 'No, this list has only one element' },
          { letter: 'C', text: 'No, this list contains fewer text blocks' },
          { letter: 'D', text: 'No, this list has print' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối so sánh nối 4 chuỗi lại thành 1 chuỗi duy nhất ("SummerSpringAutumnWinter") rồi mới đưa vào danh sách. Do đó danh sách chỉ có 1 phần tử.',
        commonMistakeVi: 'Nhầm lẫn giữa 4 phần tử trong danh sách và 1 chuỗi ghép từ 4 đoạn text.',
      },
      {
        id: 'e4-q9',
        examId: 4,
        number: 9,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What does the “var list” do?',
        options: [
          { letter: 'A', text: 'Declare a variable named var' },
          { letter: 'B', text: 'Delete a variable' },
          { letter: 'C', text: 'Declare length of list' },
          { letter: 'D', text: 'Declare a variable named list' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Trong JavaScript, câu lệnh "var list;" dùng để khai báo một biến có tên là "list".',
        commonMistakeVi: 'Từ khóa là "var", tên biến là "list" (không phải tên là "var").',
      },
      {
        id: 'e4-q10',
        examId: 4,
        number: 10,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What is the line of output if the following block added before printing?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'lists',
                parts: [
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'list' },
                  { type: 'label', text: 'insert at' },
                  { type: 'dropdown', text: 'last' },
                  { type: 'label', text: 'as' },
                  { type: 'str', text: '4 Seasons' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Summer,Spring,Autumn,4 Sesons,Winter' },
          { letter: 'B', text: 'SummerSpringAutumnWinter4 Seasons' },
          { letter: 'C', text: 'Summer,Spring,Autumn,Winter,4 Seasons' },
          { letter: 'D', text: 'Summer,Spring,Autumn,Winter' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Lệnh "insert at last as 4 Seasons" chèn phần tử "4 Seasons" vào cuối danh sách, nên kết quả in ra danh sách là: Summer,Spring,Autumn,Winter,4 Seasons.',
        commonMistakeVi: 'Khi in cả danh sách (print list), JavaScript dùng dấu phẩy "," ngăn cách các phần tử chứ không nối liền không dấu phẩy (B).',
      },
      {
        id: 'e4-q11',
        examId: 4,
        number: 11,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: "What's the value of the block?",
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
                        { type: 'dropdown', text: 'lower case' },
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'label', text: 'in list' },
                              { type: 'var', text: 'list' },
                              { type: 'label', text: 'get' },
                              { type: 'dropdown', text: '#' },
                              { type: 'num', text: '4' },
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
          { letter: 'A', text: '4 Seasons' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Phần tử thứ #4 của danh sách ["Summer", "Spring", "Autumn", "Winter"] là "Winter". Chuyển sang chữ thường thành "winter", có độ dài 6 ký tự.',
        commonMistakeVi: 'Đếm từ 0 (0-based) sẽ lấy nhầm "4 Seasons" hoặc báo lỗi, nhưng Blockly get #4 lấy phần tử thứ 4 ("Winter").',
      },
      {
        id: 'e4-q12',
        examId: 4,
        number: 12,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'The following code is executed but there is no output sometimes, why?',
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
                        { type: 'num', text: '-4' },
                        { type: 'label', text: 'to' },
                        { type: 'num', text: '2' },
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
                      { type: 'str', text: 'Blockly!' },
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
          { letter: 'C', text: 'Repeat 1 time is never happening because “random integer from -4 to 2” is exclusive' },
          { letter: 'D', text: 'Value smaller than 1 is picked in range of (-4, 2)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Số ngẫu nhiên từ -4 đến 2 có thể rơi vào các số nhỏ hơn 1 (-4, -3, -2, -1, 0). Khi đó vòng lặp repeat không chạy lần nào nên đôi khi không có kết quả in ra.',
        commonMistakeVi: 'Chú ý cụm từ "sometimes" (đôi khi): chỉ khi bốc trúng ≤ 0 mới không có output.',
      },
      {
        id: 'e4-q13',
        examId: 4,
        number: 13,
        topic: 'text',
        difficulty: 'basic',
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
                      color: 'text',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'text',
                            parts: [
                              { type: 'label', text: 'to' },
                              { type: 'dropdown', text: 'UPPER CASE' },
                              { type: 'str', text: '' },
                            ],
                          },
                        },
                        { type: 'label', text: 'is empty' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'This is an empty list!' },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'This is not an empty list!' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'This is an empty list!' },
          { letter: 'B', text: 'This is not an empty list!' },
          { letter: 'C', text: 'Undetermined because value of list is unknown' },
          { letter: 'D', text: 'Nothing would be printed' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Chuỗi rỗng "" chuyển sang chữ hoa vẫn là chuỗi rỗng "". Kiểm tra "is empty" trả về true nên thực hiện nhánh do và in "This is an empty list!".',
        commonMistakeVi: 'Dù câu chữ in ra ghi "empty list" nhưng thực chất khối kiểm tra là chuỗi rỗng "".',
      },
      {
        id: 'e4-q14',
        examId: 4,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: "What's the output of the following code?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'colour' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'colour',
                      parts: [{ type: 'label', text: 'random colour' }],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'colour' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'No output because colour cannot be printed' },
          { letter: 'B', text: '100 50 0' },
          { letter: 'C', text: '#rrggbb' },
          { letter: 'D', text: 'A random color is represented as text of the form "#rrggbb' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Trong Blockly, giá trị màu là một chuỗi ký tự dạng hex "#rrggbb" (ví dụ #3a7f12).',
        commonMistakeVi: 'Chọn nhầm C (#rrggbb viết nguyên chữ, trong khi D giải thích đúng dạng biểu diễn).',
      },
      {
        id: 'e4-q15',
        examId: 4,
        number: 15,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'How many elements in this list?',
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
                              { type: 'label', text: 'make' },
                              { type: 'dropdown', text: 'list from text' },
                              { type: 'str', text: '2, 6, 8 - 10' },
                              { type: 'label', text: 'with delimiter' },
                              { type: 'str', text: ',' },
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
          { letter: 'C', text: '2, 6, 8 - 10' },
          { letter: 'D', text: '2, 6, 8' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Tách chuỗi "2, 6, 8 - 10" theo dấu phẩy "," tạo thành 3 phần tử: "2", " 6", " 8 - 10". Độ dài là 3.',
        commonMistakeVi: 'Dấu "-" không phải delimiter nên "8 - 10" nằm chung 1 phần tử.',
      },
      {
        id: 'e4-q16',
        examId: 4,
        number: 16,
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
                  { type: 'str', text: '4567893' },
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
                        { type: 'num', text: '4' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '7' },
          { letter: 'B', text: '9' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Chuỗi "4567893" có các vị trí: #1=4, #2=5, #3=6, #4=7. Ký tự thứ #4 là 7.',
        commonMistakeVi: 'Đếm từ 0 sẽ ra nhầm 8 (không có trong đáp án hoặc nhầm sang 6).',
      },
      {
        id: 'e4-q17',
        examId: 4,
        number: 17,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Refer to the block below for question 17 and 18. How many times is the “print” command executed?',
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
                        { type: 'num', text: '55' },
                        { type: 'num', text: '150' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'j' },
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
          { letter: 'A', text: '0' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Danh sách "number" có 2 phần tử (55 và 150) nên vòng lặp for each chạy 2 lần.',
        commonMistakeVi: 'Chú ý số phần tử của list là 2.',
      },
      {
        id: 'e4-q18',
        examId: 4,
        number: 18,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is “j”?',
        options: [
          { letter: 'A', text: '0, it is always 0' },
          { letter: 'B', text: 'Counting how many times the green loop repeats' },
          { letter: 'C', text: 'A variable' },
          { letter: 'D', text: 'Counting how many blocks in the code' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: '"j" là tên biến dùng trong vòng lặp for each để chứa phần tử đang duyệt.',
        commonMistakeVi: 'j không phải biến đếm số lần lặp (B).',
      },
      {
        id: 'e4-q19',
        examId: 4,
        number: 19,
        topic: 'lists',
        difficulty: 'basic',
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
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'num', text: '55' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'dropdown', text: 'square root' },
                              { type: 'num', text: '9' },
                            ],
                          },
                        },
                        { type: 'num', text: '150' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'list' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '55' },
          { letter: 'B', text: '55,9,150' },
          { letter: 'C', text: '150' },
          { letter: 'D', text: '55,3,150' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Căn bậc hai của 9 bằng 3, nên danh sách in ra là 55,3,150.',
        commonMistakeVi: 'Quên tính √9 = 3 mà giữ nguyên số 9 (chọn nhầm B).',
      },
      {
        id: 'e4-q20',
        examId: 4,
        number: 20,
        topic: 'functions',
        difficulty: 'intermediate',
        prompt: 'Which of the following is a correct description of the code below?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'functions',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'to' },
                  { type: 'var', text: "say that's great" },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: "That's great!" },
                    ],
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
                            color: 'text',
                            parts: [
                              { type: 'label', text: 'prompt for' },
                              { type: 'dropdown', text: 'text' },
                              { type: 'label', text: 'with message' },
                              { type: 'str', text: 'Do you love Blockly?' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        { type: 'str', text: 'YES' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'functions',
                    parts: [{ type: 'label', text: "say that's great" }],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            text: 'This code produces error because invalid code blocks are used, and the function name cannot contain non-alphabetical symbols too',
          },
          {
            letter: 'B',
            text: "User would be prompted with “That's great”, if the user continues to ask “Do you love Blockly?”, “YES” would be printed",
          },
          {
            letter: 'C',
            text: "User would be prompted with “Do you love Blockly?”, if the user replied with “YES”, “That's great” would be printed",
          },
          {
            letter: 'D',
            text: "User would be prompted with “Do you love Blockly?” and nothing more because '=' cannot be used with string but only with numbers",
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Chương trình hiện hộp thoại hỏi "Do you love Blockly?". Nếu người dùng nhập "YES", điều kiện bằng đúng nên gọi hàm "say that\'s great" để in "That\'s great!".',
        commonMistakeVi: 'Khối định nghĩa hàm chỉ chạy khi được gọi bên trong nhánh if, không chạy trước câu hỏi.',
      },
    ],
  },
  {
    id: 5,
    subject: 'blockly',
    title: 'Đề số 5 (Vòng loại QG 2021–2022)',
    subtitle: 'Đề thi chính thức Vòng loại quốc gia 2021–2022',
    roundType: 'preliminary',
    yearLabel: '2021 – 2022',
    questionCount: 16,
    durationMinutes: 45,
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 16,
    maxScore: 48,
    pdfStartPage: 36,
    questions: [
      {
        id: 'e5-q1',
        examId: 5,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which is a drag and drop text-based programming language used to learn the basics of coding?',
        options: [
          { letter: 'A', text: 'Algorithm' },
          { letter: 'B', text: 'Blockly' },
          { letter: 'C', text: 'Loop' },
          { letter: 'D', text: 'Sprite' },
          { letter: 'E', text: 'Block' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Blockly là ngôn ngữ lập trình kéo-thả trực quan giúp người mới bắt đầu học kiến thức nền tảng lập trình.',
        commonMistakeVi: 'Nhầm thuật ngữ chung "Block" (E) với tên công cụ/ngôn ngữ "Blockly" (B).',
      },
      {
        id: 'e5-q2',
        examId: 5,
        number: 2,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Which of these would create a loop?',
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'functions',
                parts: [{ type: 'label', text: 'repeat until' }, { type: 'hole' }],
                children: [],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'turtle',
                parts: [{ type: 'label', text: 'turn' }, { type: 'hole' }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'logic',
                parts: [
                  { type: 'label', text: 'set color' },
                  { type: 'label', text: 'random color' },
                ],
              },
            ],
          },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khối hình chữ C "repeat until" dùng để lặp đi lặp lại các lệnh bên trong cho đến khi điều kiện thỏa mãn.',
        commonMistakeVi: 'B là lệnh rẽ hướng, C là lệnh đổi màu nét vẽ.',
      },
      {
        id: 'e5-q3',
        examId: 5,
        number: 3,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which block would change the color of the outline of a shape?',
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'turtle',
                parts: [{ type: 'label', text: 'set background color to' }, { type: 'hole' }],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'turtle',
                parts: [{ type: 'label', text: 'fill with color' }, { type: 'hole' }],
                children: [],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'turtle',
                parts: [{ type: 'label', text: 'set pen size to' }, { type: 'hole' }],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'turtle',
                parts: [{ type: 'label', text: 'set pen color to' }, { type: 'hole' }],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: '"set pen color to" đổi màu của bút vẽ (tức đường viền - outline của hình).',
        commonMistakeVi: '"fill with color" (B) là tô màu bên trong hình, còn "set background color" (A) đổi màu nền.',
      },
      {
        id: 'e5-q4',
        examId: 5,
        number: 4,
        topic: 'loops',
        difficulty: 'basic',
        prompt: "What is this a definition of: repeating steps, or instructions, over and over again? This is often called a 'loop'.",
        options: [
          { letter: 'A', text: 'Sequence' },
          { letter: 'B', text: 'Variable' },
          { letter: 'C', text: 'Iteration' },
          { letter: 'D', text: 'Selection' },
          { letter: 'E', text: 'Logic' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Trong khoa học máy tính, 3 cấu trúc cơ bản là: Sequence (Tuần tự), Selection (Rẽ nhánh if-else), và Iteration (Lặp - Loop).',
        commonMistakeVi: 'Cần nhớ thuật ngữ tiếng Anh: Iteration = sự lặp lại.',
      },
      {
        id: 'e5-q5',
        examId: 5,
        number: 5,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Here is a program that draws a square. Which of the following would make the same square in the same position?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'move forward' },
                  { type: 'num', text: '50' },
                  { type: 'label', text: 'steps' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'turn' },
                  { type: 'dropdown', text: 'right' },
                  { type: 'num', text: '90' },
                  { type: 'label', text: 'degrees' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'move forward' },
                  { type: 'num', text: '50' },
                  { type: 'label', text: 'steps' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'turn' },
                  { type: 'dropdown', text: 'right' },
                  { type: 'num', text: '90' },
                  { type: 'label', text: 'degrees' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'move forward' },
                  { type: 'num', text: '50' },
                  { type: 'label', text: 'steps' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'turn' },
                  { type: 'dropdown', text: 'right' },
                  { type: 'num', text: '90' },
                  { type: 'label', text: 'degrees' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'move forward' },
                  { type: 'num', text: '50' },
                  { type: 'label', text: 'steps' },
                ],
              },
              {
                color: 'turtle',
                parts: [
                  { type: 'label', text: 'turn' },
                  { type: 'dropdown', text: 'right' },
                  { type: 'num', text: '90' },
                  { type: 'label', text: 'degrees' },
                ],
              },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'colour',
                parts: [{ type: 'label', text: 'repeat 4 times' }],
                children: [
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right 90 degrees' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward 50 steps' }] },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'colour',
                parts: [{ type: 'label', text: 'repeat 4 times' }],
                children: [
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward 50 steps' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right 90 degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'colour',
                parts: [{ type: 'label', text: 'repeat 4 times' }],
                children: [
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right 90 degrees' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward 40 steps' }] },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'colour',
                parts: [{ type: 'label', text: 'repeat 4 times' }],
                children: [
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right 50 degrees' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward 90 steps' }] },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Chương trình gốc thực hiện cặp lệnh (move forward 50 steps → turn right 90 degrees) lặp lại 4 lần. Để vẽ cùng hình vuông ở cùng vị trí, phải giữ đúng thứ tự "move forward 50" trước rồi mới "turn right 90" (phương án B).',
        commonMistakeVi: 'Phương án A đảo thứ tự turn trước move nên sẽ vẽ hình vuông quay sang hướng khác (khác vị trí)!',
      },
      {
        id: 'e5-q6',
        examId: 5,
        number: 6,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'Which of these blocks do you use to make a variable called side?',
        options: [
          { letter: 'A', text: 'Create variable...' },
          { letter: 'B', text: 'set [ ] to [ ]' },
          { letter: 'C', text: '[dropdown]' },
          { letter: 'D', text: 'increase [ ] by [ ]' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Để tạo mới (make) một biến tên là "side", ta bấm nút "Create variable..." trong danh mục Variables.',
        commonMistakeVi: 'Khối "set ... to ..." dùng để gán giá trị sau khi biến đã được tạo.',
      },
      {
        id: 'e5-q7',
        examId: 5,
        number: 7,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'Which is a placeholder for a piece of information that can change?',
        options: [
          { letter: 'A', text: 'Sequencing' },
          { letter: 'B', text: 'Variable' },
          { letter: 'C', text: 'Command' },
          { letter: 'D', text: 'Logical' },
          { letter: 'E', text: 'Event' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Biến (Variable) là vùng nhớ/vật giữ chỗ cho một dữ liệu có thể thay đổi trong quá trình chạy chương trình.',
        commonMistakeVi: 'Định nghĩa kinh điển của Variable trong chương trình Code.org / HKICO.',
      },
      {
        id: 'e5-q8',
        examId: 5,
        number: 8,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'Look at the following code. This traffic lights program should draw a green square if it is safe to go and if not a red square. It is not working - what is happening?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'colour',
                parts: [
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'loops',
                            parts: [
                              { type: 'label', text: 'ask' },
                              { type: 'str', text: 'Is it safe to go?' },
                            ],
                          },
                        },
                        { type: 'label', text: '=' },
                        { type: 'str', text: 'yes' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'turtle',
                    parts: [
                      { type: 'label', text: 'set pen size to' },
                      { type: 'num', text: '8' },
                    ],
                  },
                  {
                    color: 'turtle',
                    parts: [
                      { type: 'label', text: 'fill with color' },
                      { type: 'str', text: 'red' },
                    ],
                  },
                  {
                    color: 'colour',
                    parts: [
                      { type: 'label', text: 'repeat' },
                      { type: 'num', text: '4' },
                      { type: 'label', text: 'times' },
                    ],
                    children: [
                      {
                        color: 'turtle',
                        parts: [
                          { type: 'label', text: 'move forward' },
                          { type: 'num', text: '60' },
                          { type: 'label', text: 'steps' },
                        ],
                      },
                      {
                        color: 'turtle',
                        parts: [
                          { type: 'label', text: 'turn' },
                          { type: 'dropdown', text: 'left' },
                        ],
                      },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'turtle',
                    parts: [
                      { type: 'label', text: 'set pen size to' },
                      { type: 'num', text: '8' },
                    ],
                  },
                  {
                    color: 'turtle',
                    parts: [
                      { type: 'label', text: 'fill with color' },
                      { type: 'str', text: 'green' },
                    ],
                  },
                  {
                    color: 'colour',
                    parts: [
                      { type: 'label', text: 'repeat' },
                      { type: 'num', text: '4' },
                      { type: 'label', text: 'times' },
                    ],
                    children: [
                      {
                        color: 'turtle',
                        parts: [
                          { type: 'label', text: 'move forward' },
                          { type: 'num', text: '60' },
                          { type: 'label', text: 'steps' },
                        ],
                      },
                      {
                        color: 'turtle',
                        parts: [
                          { type: 'label', text: 'turn' },
                          { type: 'dropdown', text: 'left' },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: "It doesn't draw squares" },
          { letter: 'B', text: 'It draws a red square instead of a green square' },
          { letter: 'C', text: 'The user cannot enter yes' },
          { letter: 'D', text: 'The red square never works' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khi người dùng trả lời "yes" (an toàn để đi), điều kiện đúng nên nhánh "do" chạy — nhưng trong nhánh "do" lại tô màu "red" (đỏ) thay vì "green" (xanh)! Do đó nó vẽ hình vuông đỏ thay cho xanh.',
        commonMistakeVi: 'Cần đối chiếu yêu cầu đề ("green square if safe") với màu trong nhánh do và nhánh else.',
      },
      {
        id: 'e5-q9',
        examId: 5,
        number: 9,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is the main purpose of a variable?',
        options: [
          { letter: 'A', text: 'To help you find sprites.' },
          { letter: 'B', text: 'So you can draw circles and change colors.' },
          {
            letter: 'C',
            text: 'To have to enter code into the variable and then it will be throughout your program wherever you put the variable.',
          },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Mục đích chính của biến là lưu một giá trị/dữ liệu và tái sử dụng nó ở bất kỳ nơi nào đặt biến trong chương trình.',
        commonMistakeVi: 'A và B chỉ là các ví dụ cụ thể không đúng bản chất của biến.',
      },
      {
        id: 'e5-q10',
        examId: 5,
        number: 10,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is this a definition of: the program makes decisions to take different paths depending on if a condition is true or false?',
        options: [
          { letter: 'A', text: 'Sequence' },
          { letter: 'B', text: 'Variable' },
          { letter: 'C', text: 'Iteration' },
          { letter: 'D', text: 'Selection' },
          { letter: 'E', text: 'Logic' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Selection (Lựa chọn / Rẽ nhánh) là cấu trúc quyết định đi theo nhánh nào tùy điều kiện đúng hay sai (if-else).',
        commonMistakeVi: 'Đừng nhầm Selection (D) với Logic (E).',
      },
      {
        id: 'e5-q11',
        examId: 5,
        number: 11,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What is a binary decision?',
        options: [
          { letter: 'A', text: 'Something that only has two possible answers' },
          { letter: 'B', text: 'An answer that is only Yes or No' },
          { letter: 'C', text: 'Something that uses a linear approach to solve problems' },
          { letter: 'D', text: 'Following steps to reach a single solution' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Quyết định nhị phân (binary decision) là lựa chọn chỉ có đúng 2 khả năng/kết quả (ví dụ True/False, 0/1, Đúng/Sai, Có/Không).',
        commonMistakeVi: 'Phương án B ("only Yes or No") quá hẹp vì 2 khả năng có thể là True/False hoặc Trái/Phải.',
      },
      {
        id: 'e5-q12',
        examId: 5,
        number: 12,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Referring the following script below. What’s the result of “Count”?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'Count' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '1' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        { type: 'var', text: 'Count' },
                        { type: 'dropdown', text: '≤' },
                        { type: 'num', text: '3' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'Hello World!' },
                    ],
                  },
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'Count' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: {
                          color: 'math',
                          parts: [
                            { type: 'var', text: 'Count' },
                            { type: 'dropdown', text: '+' },
                            { type: 'num', text: '1' },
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
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Count = 1 (≤ 3) → tăng thành 2 → 3 → 4. Khi Count = 4, điều kiện (4 ≤ 3) sai nên thoát vòng lặp. Giá trị cuối cùng của Count là 4.',
        commonMistakeVi: 'Rất hay chọn nhầm C (3) vì thấy điều kiện ≤ 3 mà quên bước cộng 1 cuối cùng đẩy Count lên 4 để thoát vòng lặp.',
      },
      {
        id: 'e5-q13',
        examId: 5,
        number: 13,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Which blocks are missing in this maze?',
        visual: {
          kind: 'maze',
          caption: 'Blockly Games: Maze Level 2',
          stacks: [
            [
              { color: 'functions', parts: [{ type: 'label', text: 'move forward' }] },
              { color: 'functions', parts: [{ type: 'label', text: 'turn [ ? ]' }] },
              { color: 'functions', parts: [{ type: 'label', text: 'move forward' }] },
              { color: 'functions', parts: [{ type: 'label', text: 'turn [ ? ]' }] },
              { color: 'functions', parts: [{ type: 'label', text: 'move forward' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Left' },
          { letter: 'B', text: 'Right' },
          { letter: 'C', text: 'Left-Left' },
          { letter: 'D', text: 'Right-Right' },
          { letter: 'E', text: 'Left-Right' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Nhân vật đang hướng sang phải: bước 1 đi thẳng (move forward) đến góc quẹo lên trên → cần rẽ Trái (Left). Bước 2 đi thẳng lên đến góc quẹo sang phải về đích → cần rẽ Phải (Right). Thứ tự thiếu là Left-Right.',
        commonMistakeVi: 'Hãy đặt mình vào hướng mặt của nhân vật (đang nhìn sang phải) để xác định trái/phải.',
      },
      {
        id: 'e5-q14',
        examId: 5,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Choose the correct coding for the given picture.',
        visual: {
          kind: 'star_turtle',
          caption: 'Hình ngôi sao 5 cánh màu đỏ',
        },
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat 4 times' }],
                children: [
                  { color: 'colour', parts: [{ type: 'label', text: 'set colour to red' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward by 100' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right by 1°' }] },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat 5 times' }],
                children: [
                  { color: 'colour', parts: [{ type: 'label', text: 'set colour to red' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward by 100' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right by 72°' }] },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'loops',
                parts: [{ type: 'label', text: 'repeat 5 times' }],
                children: [
                  { color: 'colour', parts: [{ type: 'label', text: 'set colour to red' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'move forward by 100' }] },
                  { color: 'turtle', parts: [{ type: 'label', text: 'turn right by 144°' }] },
                ],
              },
            ],
          },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ngôi sao 5 cánh quay 2 vòng (720°) qua 5 cạnh, nên góc quay ngoài ở mỗi đỉnh là 720° ÷ 5 = 144°. Vậy phải repeat 5 times và turn right by 144°.',
        commonMistakeVi: 'Góc quay 72° (B) sẽ vẽ ra ngũ giác đều, không phải ngôi sao 5 cánh!',
      },
      {
        id: 'e5-q15',
        examId: 5,
        number: 15,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following statements about Blockly are FALSE?',
        options: [
          { letter: 'A', text: 'Blockly is a programming language which makes use visual blocks of code.' },
          { letter: 'B', text: 'Blockly is used by business programmers to create code.' },
          { letter: 'C', text: 'When you use Blockly, although you are coding in blocks you are still using code that underlies the blocks.' },
          { letter: 'D', text: 'The blocks in Blockly can be dragged and dropped into the programming area.' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Blockly là công cụ học lập trình trực quan cho học sinh/người mới bắt đầu, không phải ngôn ngữ lập trình thương mại mà lập trình viên doanh nghiệp dùng hàng ngày (câu B là sai).',
        commonMistakeVi: 'Chú ý đề hỏi câu SAI (FALSE).',
      },
      {
        id: 'e5-q16',
        examId: 5,
        number: 16,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What are the three main parts of a Blockly screen on Code.org?',
        options: [
          { letter: 'A', text: 'a television, a video game and worksheets' },
          { letter: 'B', text: 'toolbox, game space and workspace' },
          { letter: 'C', text: 'tires, fires and wires' },
          { letter: 'D', text: 'breakfast, lunch and dinner' },
          { letter: 'E', text: 'block, script, sprite' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Giao diện Blockly trên Code.org gồm 3 khu vực chính: Game space (khu vực trò chơi/kết quả), Toolbox (hộp công cụ chứa các khối) và Workspace (vùng ghép lệnh).',
        commonMistakeVi: 'E là các khái niệm trong Scratch.',
      },
    ],
  },
  {
    id: 6,
    subject: 'blockly',
    title: 'Đề số 6 (Chung kết QG 2021–2022)',
    subtitle: 'Đề thi chính thức Vòng chung kết quốc gia 2021–2022',
    roundType: 'national_final',
    yearLabel: '2021 – 2022',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 41,
    questions: [
      {
        id: 'e6-q1',
        examId: 6,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following code type is/are NOT generated by Blockly?',
        options: [
          { letter: 'A', text: 'JavaScript' },
          { letter: 'B', text: 'Python' },
          { letter: 'C', text: 'PHP' },
          { letter: 'D', text: 'SAS' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Blockly hỗ trợ xuất mã sang JavaScript, Python, PHP, Lua và Dart. Blockly không xuất sang ngôn ngữ thống kê SAS.',
        commonMistakeVi: 'PHP có nằm trong 5 ngôn ngữ xuất chuẩn của Blockly, đừng loại nhầm PHP.',
      },
      {
        id: 'e6-q2',
        examId: 6,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following platform can use Blockly?',
        options: [
          { letter: 'A', text: 'Android' },
          { letter: 'B', text: 'iOS' },
          { letter: 'C', text: 'Google Chrome' },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Blockly hoạt động đa nền tảng: trên trình duyệt Web (Chrome, Safari, Firefox...), Android SDK và iOS SDK.',
        commonMistakeVi: 'Chọn chỉ Google Chrome là thiếu vì Google cung cấp thư viện Blockly cho cả Android và iOS.',
      },
      {
        id: 'e6-q3',
        examId: 6,
        number: 3,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Which of the following statement is correct to fill in the blank space?\n“The Web-based of Blockly is using __________”',
        options: [
          { letter: 'A', text: 'Flash' },
          { letter: 'B', text: 'SVG' },
          { letter: 'C', text: 'GIF' },
          { letter: 'D', text: 'JPEG' },
          { letter: 'E', text: 'PNG' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Phiên bản Web của Blockly vẽ toàn bộ các khối ghép hình và giao diện kéo-thả bằng đồ họa vector SVG (Scalable Vector Graphics).',
        commonMistakeVi: 'Flash đã ngừng hỗ trợ; GIF/JPEG/PNG là ảnh bitmap.',
      },
      {
        id: 'e6-q4',
        examId: 6,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following browser(s) support for Blockly?',
        options: [
          { letter: 'A', text: 'Chrome' },
          { letter: 'B', text: 'Safari' },
          { letter: 'C', text: 'Firefox' },
          { letter: 'D', text: 'Internet Explorer' },
          { letter: 'E', text: 'All the above' },
        ],
        correctAnswer: 'E',
        explanationVi: 'Blockly dựa trên chuẩn HTML/SVG/JavaScript nên hỗ trợ mọi trình duyệt phổ biến gồm Chrome, Safari, Firefox và cả Internet Explorer (IE10+).',
        commonMistakeVi: 'Tưởng Internet Explorer không hỗ trợ nên bỏ qua E.',
      },
      {
        id: 'e6-q5',
        examId: 6,
        number: 5,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: "Refer to the following code. What is the value of ‘number’ after executing this code? (What is the number printed?)",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'ABC' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '1' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        { type: 'var', text: 'ABC' },
                        { type: 'dropdown', text: '≤' },
                        { type: 'num', text: '3' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'ABC' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: {
                          color: 'math',
                          parts: [
                            { type: 'var', text: 'ABC' },
                            { type: 'dropdown', text: '+' },
                            { type: 'num', text: '1' },
                          ],
                        },
                      },
                    ],
                  },
                  {
                    color: 'loops',
                    parts: [
                      { type: 'dropdown', text: 'break out' },
                      { type: 'label', text: 'of loop' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'ABC' },
                ],
              },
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
        correctAnswer: 'C',
        explanationVi:
          'ABC = 1 (≤ 3). Ở lượt lặp đầu tiên: ABC tăng từ 1 lên 2, sau đó gặp ngay lệnh "break out of loop" nên thoát khỏi vòng lặp lập tức. Lệnh print in ra 2.',
        commonMistakeVi: 'Quên để ý khối "break out of loop" nên giải nhầm thành 4 (E).',
      },
      {
        id: 'e6-q6',
        examId: 6,
        number: 6,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'Notice the block in the image below. Which of the following block(s) is/are suitable for put into the red circle?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'logic',
                parts: [
                  { type: 'gear' },
                  { type: 'label', text: 'if' },
                  { type: 'hole', highlightRedCircle: true },
                ],
                children: [],
              },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'text',
                parts: [{ type: 'label', text: 'in text [text] find first occurrence of text "abc"' }],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'logic',
                parts: [
                  { type: 'var', text: 'list' },
                  { type: 'dropdown', text: '=' },
                  { type: 'num', text: '123' },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'math',
                parts: [
                  { type: 'num', text: '1' },
                  { type: 'dropdown', text: '+' },
                  { type: 'num', text: '1' },
                ],
              },
            ],
          },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Vị trí điều kiện của khối "if" yêu cầu một biểu thức kiểu Boolean (đúng/sai). Chỉ có khối so sánh B (list = 123) trả về kiểu Boolean; còn A và C trả về số (Number).',
        commonMistakeVi: 'Thấy cả 3 khối đều có đầu nối mảnh ghép bên trái nên tưởng cả 3 đều gắn được (chọn nhầm D).',
      },
      {
        id: 'e6-q7',
        examId: 6,
        number: 7,
        topic: 'logic',
        difficulty: 'advanced',
        prompt: 'Refer to the JavaScript code for question 7 and 8. Which of following block is most suitable for the while condition if the output = 10?',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `var i, j;\n\ni = 121;\nj = 1331;\nwhile ( [ condition ] ) {\n  j = j / 11;\n  i = i / 11;\n}\nwindow.alert(j - i);`,
        },
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'logic',
                parts: [{ type: 'label', text: '(j ≥ 15) and (i ≥ 150)' }],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'logic',
                parts: [{ type: 'label', text: '(j ≥ 15) or (i ≥ 150)' }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'logic',
                parts: [{ type: 'label', text: '(j ≥ 15) = (i ≥ 100)' }],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'logic',
                parts: [{ type: 'label', text: '(j ≥ 15) ≠ (i ≥ 100)' }],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Ban đầu j = 1331, i = 121 → j - i = 1210.\nSau lần lặp 1: j = 121, i = 11 → j - i = 110.\nSau lần lặp 2: j = 11, i = 1 → j - i = 10!\nVậy cần vòng lặp chạy ĐÚNG 2 lần rồi dừng:\nKiểm tra B `(j ≥ 15) or (i ≥ 150)`:\n- Đầu: j=1331≥15 (True) → chạy lần 1.\n- Lần 1 xong: j=121≥15 (True) → chạy lần 2.\n- Lần 2 xong: j=11<15 (False) và i=1<150 (False) → False or False = False → Dừng! Output = 11 - 1 = 10.',
        commonMistakeVi: 'Với A (`and`), ngay từ đầu i = 121 < 150 nên điều kiện sai ngay, không chạy lần nào (output = 1210).',
      },
      {
        id: 'e6-q8',
        examId: 6,
        number: 8,
        topic: 'logic',
        difficulty: 'advanced',
        prompt: 'Which of following block is most suitable for the while condition if the output = 121?',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `var i, j;\n\ni = 121;\nj = 1331;\nwhile ( [ condition ] ) {\n  j = j / 11;\n  i = i / 11;\n}\nwindow.alert(j - i);`,
        },
        options: [
          { letter: 'A', blocks: [{ color: 'logic', parts: [{ type: 'label', text: '(j ≥ 15) and (i ≥ 150)' }] }] },
          { letter: 'B', blocks: [{ color: 'logic', parts: [{ type: 'label', text: '(j ≥ 15) or (i ≥ 150)' }] }] },
          { letter: 'C', blocks: [{ color: 'logic', parts: [{ type: 'label', text: '(j ≥ 15) = (i ≥ 100)' }] }] },
          { letter: 'D', blocks: [{ color: 'logic', parts: [{ type: 'label', text: '(j ≥ 15) ≠ (i ≥ 100)' }] }] },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Các giá trị có thể của (j - i) sau 0, 1, 2, 3 lần chia cho 11 lần lượt là: 1210, 110, 10, 10/11... Không thể nào thu được output = 121! Do đó chọn E (None of the above).',
        commonMistakeVi: 'Dễ nhầm giá trị i = 121 ban đầu với hiệu (j - i).',
      },
      {
        id: 'e6-q9',
        examId: 6,
        number: 9,
        topic: 'math',
        difficulty: 'basic',
        prompt: "What is the value of ‘number’ after executing this code?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'math',
                parts: [
                  { type: 'label', text: 'remainder of' },
                  { type: 'num', text: '60' },
                  { type: 'label', text: '÷' },
                  { type: 'num', text: '12' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '5' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '60 chia hết cho 12 (được thương 5, dư 0). Phép lấy dư "remainder of 60 ÷ 12" bằng 0.',
        commonMistakeVi: 'Chọn nhầm D (5) là thương của phép chia thay vì số dư.',
      },
      {
        id: 'e6-q10',
        examId: 6,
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
                        { type: 'dropdown', text: 'Title Case' },
                        { type: 'str', text: 'Abc' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'ABC' },
          { letter: 'B', text: 'abc' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Khối ngoài cùng là "length of ..." nên trả về độ dài của chuỗi "Abc" là 3 ký tự.',
        commonMistakeVi: 'Quên đọc khối "length of" ở ngoài mà chọn luôn chuỗi.',
      },
      {
        id: 'e6-q11',
        examId: 6,
        number: 11,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'The following code is generated by the block. Would the output ALWAYS be the same? Why?',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `var ab, a, b;\n\nfunction mathRandomInt(a, b) {\n  if (a > b) {\n    var c = a; a = b; b = c;\n  }\n  return Math.floor(Math.random() * (b - a + 1) + a);\n}\n\nab = mathRandomInt(0, 20);\na = ab / 1;\nb = ab % 10;\nif (a / b > a + b) {\n  window.alert('large');\n} else {\n  window.alert('small');\n}`,
        },
        options: [
          { letter: 'A', text: 'Yes, there is a chance the values in the list repeat even they are random integer from 0 to 20' },
          { letter: 'B', text: 'Yes, only one random integer is used in the list' },
          { letter: 'C', text: 'No, the values are random integer from 0 to 20' },
          { letter: 'D', text: 'No, the output is the remainder of 10 from random integer 0 to 20' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'ab là số ngẫu nhiên từ 0 đến 20; a = ab, b = ab % 10 (số dư khi chia 10). Khi b = 0 (ab = 0, 10 hoặc 20) thì a / b = Infinity > a + b → in "large"; còn các trường hợp khác (b ≥ 1) thì a / b ≤ a ≤ a + b → in "small". Như vậy kết quả không phải lúc nào cũng giống nhau (theo đáp án trang 69 là D).',
        commonMistakeVi: 'Chú ý trường hợp đặc biệt khi b = ab % 10 = 0 (lúc đó phép chia a / 0 ra Infinity).',
      },
      {
        id: 'e6-q12',
        examId: 6,
        number: 12,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'Refer to the same JavaScript code in question 11. Which of the following block(s) is/are included?',
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'math', parts: [{ type: 'var', text: 'a' }, { type: 'dropdown', text: '÷' }, { type: 'var', text: 'b' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'math', parts: [{ type: 'var', text: 'a' }, { type: 'dropdown', text: '-' }, { type: 'var', text: 'b' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'math', parts: [{ type: 'var', text: 'ab' }, { type: 'dropdown', text: '+' }, { type: 'num', text: '1' }] }],
          },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Trong mã JavaScript có dòng `if (a / b > a + b)`, biểu thức `a / b` tương ứng chính xác với khối A (`a ÷ b`). Không có `a - b` hay `ab + 1`.',
        commonMistakeVi: 'Thấy trong hàm mathRandomInt có `(b - a + 1)` nên dễ nhầm có khối `a - b`.',
      },
      {
        id: 'e6-q13',
        examId: 6,
        number: 13,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt: 'What is the functionality indicated with the gear icon (⚙) in the if block below?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'in list' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'str', text: 'sadness' },
                        { type: 'str', text: 'and' },
                        { type: 'str', text: 'face' },
                      ],
                    },
                  },
                ],
                children: [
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
                            { type: 'var', text: 'i' },
                            { type: 'dropdown', text: '=' },
                            { type: 'str', text: 'and' },
                          ],
                        },
                      },
                    ],
                    children: [
                      {
                        color: 'loops',
                        parts: [
                          { type: 'dropdown', text: 'continue with next iteration' },
                          { type: 'label', text: 'of loop' },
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
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Tooltips' },
          { letter: 'B', text: 'Configurations' },
          { letter: 'C', text: 'Mutators' },
          { letter: 'D', text: 'Gear' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Biểu tượng bánh răng trên khối lệnh giúp mở bảng cấu hình để thêm/bớt các nhánh (như else if, else). Theo đáp án chính thức của Đề số 6 (trang 69), đáp án là B (Configurations).',
        commonMistakeVi: 'Dù thuật ngữ kỹ thuật là Mutator, ở câu hỏi này bảng đáp án HKICO 2021-2022 chọn B (Configurations).',
      },
      {
        id: 'e6-q14',
        examId: 6,
        number: 14,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'What is the function of the following block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'dropdown', text: 'continue with next iteration' },
                  { type: 'label', text: 'of loop' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'To return the control to the beginning' },
          { letter: 'B', text: 'To execute when the condition becomes false' },
          { letter: 'C', text: 'To terminate the current loop' },
          { letter: 'D', text: 'To use when a statement is required syntactically' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Lệnh "continue with next iteration of loop" bỏ qua phần lệnh còn lại của lượt lặp hiện tại và quay luồng điều khiển về đầu vòng lặp cho lượt kế tiếp.',
        commonMistakeVi: 'C là mô tả của "break out of loop" (dừng hẳn vòng lặp), khác với "continue".',
      },
      {
        id: 'e6-q15',
        examId: 6,
        number: 15,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Refer to the loop block in question 13. What is the expected output?',
        options: [
          { letter: 'A', text: 'sadness and face' },
          { letter: 'B', text: 'sadness and' },
          { letter: 'C', text: 'sadness face' },
          { letter: 'D', text: 'sadness' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Danh sách có 3 từ: "sadness", "and", "face".\n- Lượt 1: i = "sadness" ≠ "and" → in "sadness".\n- Lượt 2: i = "and" = "and" → chạy continue, bỏ qua lệnh print!\n- Lượt 3: i = "face" ≠ "and" → in "face".\nKết quả là "sadness" và "face".',
        commonMistakeVi: 'Nhầm continue thành break nên tưởng dừng luôn ở "and" và chọn D ("sadness").',
      },
      {
        id: 'e6-q16',
        examId: 6,
        number: 16,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Refer to the block below for question 16 and 17. What is the expected output?',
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
                      color: 'colour',
                      parts: [
                        { type: 'label', text: 'colour with red' },
                        { type: 'num', text: '0' },
                        { type: 'label', text: 'green' },
                        { type: 'num', text: '0' },
                        { type: 'label', text: 'blue' },
                        { type: 'num', text: '0' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '#0000' },
          { letter: 'B', text: '#000000' },
          { letter: 'C', text: '#0000000' },
          { letter: 'D', text: '#000' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Mã màu hex đầy đủ có 6 chữ số sau dấu # (2 chữ số cho mỗi kênh Red, Green, Blue): #000000.',
        commonMistakeVi: 'Đếm nhầm số lượng số 0 (6 số 0, không phải 3 hay 4).',
      },
      {
        id: 'e6-q17',
        examId: 6,
        number: 17,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What is the color if it is displayed?',
        options: [
          { letter: 'A', text: 'White' },
          { letter: 'B', text: 'Black' },
          { letter: 'C', text: 'Red' },
          { letter: 'D', text: 'Blue' },
          { letter: 'E', text: 'Green' },
        ],
        correctAnswer: 'B',
        explanationVi: 'RGB(0, 0, 0) hay #000000 là màu đen tuyệt đối (Black), không có ánh sáng nào được phát ra.',
        commonMistakeVi: 'RGB(100%, 100%, 100%) mới là màu trắng (White).',
      },
      {
        id: 'e6-q18',
        examId: 6,
        number: 18,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Refer to the following block. How many times of "z" are displayed?',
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
                  { type: 'num', text: '20' },
                ],
              },
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'y' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '15' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'dropdown', text: 'while' },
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
                              { type: 'var', text: 'x' },
                              { type: 'dropdown', text: '+' },
                              { type: 'var', text: 'y' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '≤' },
                        { type: 'num', text: '100' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'z' },
                    ],
                  },
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'set' },
                      { type: 'var', text: 'x' },
                      { type: 'label', text: 'to' },
                      {
                        type: 'block',
                        block: {
                          color: 'math',
                          parts: [
                            { type: 'var', text: 'x' },
                            { type: 'dropdown', text: '+' },
                            { type: 'var', text: 'y' },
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
          { letter: 'A', text: '4' },
          { letter: 'B', text: '5' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '7' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'y luôn = 15. Ta theo dõi (x + y) trước mỗi lần lặp:\n- Lần 1: x = 20, x + y = 35 ≤ 100 → in "z" (1), x = 35\n- Lần 2: x = 35, x + y = 50 ≤ 100 → in "z" (2), x = 50\n- Lần 3: x = 50, x + y = 65 ≤ 100 → in "z" (3), x = 65\n- Lần 4: x = 65, x + y = 80 ≤ 100 → in "z" (4), x = 80\n- Lần 5: x = 80, x + y = 95 ≤ 100 → in "z" (5), x = 95\n- Kiểm tra tiếp: x = 95, x + y = 110 > 100 → dừng!\nTổng cộng in "z" 5 lần.',
        commonMistakeVi: 'Dễ đếm nhầm thêm 1 lần nữa khi x = 95 (vì 95 ≤ 100 nhưng điều kiện là x + y ≤ 100!).',
      },
      {
        id: 'e6-q19',
        examId: 6,
        number: 19,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What is/are the other option other than "letter"?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'in text' },
                  { type: 'var', text: 'text' },
                  { type: 'label', text: 'get' },
                  { type: 'dropdown', text: 'letter #' },
                  { type: 'hole' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'first letter' },
          { letter: 'B', text: 'last letter' },
          { letter: 'C', text: 'random letter' },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Danh sách xổ xuống (dropdown) của khối lấy ký tự trong chuỗi Blockly gồm đủ các tùy chọn: letter #, letter # from end, first letter, last letter, random letter.',
        commonMistakeVi: 'Cần nhớ đầy đủ các lựa chọn trong dropdown của khối Text.',
      },
      {
        id: 'e6-q20',
        examId: 6,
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
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'j' },
                  { type: 'label', text: 'in list' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'str', text: 'Sam' },
                        { type: 'str', text: 'Ben' },
                        { type: 'str', text: 'Alex' },
                        { type: 'str', text: 'Anna' },
                      ],
                    },
                  },
                ],
                children: [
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
                            { type: 'var', text: 'j' },
                            { type: 'dropdown', text: '=' },
                            { type: 'str', text: 'Sam' },
                          ],
                        },
                      },
                    ],
                    children: [
                      {
                        color: 'text',
                        parts: [
                          { type: 'label', text: 'print' },
                          { type: 'str', text: "That's Sam" },
                        ],
                      },
                      {
                        color: 'loops',
                        parts: [
                          { type: 'dropdown', text: 'continue with next iteration' },
                          { type: 'label', text: 'of loop' },
                        ],
                      },
                    ],
                    elseIfBranches: [
                      {
                        parts: [
                          { type: 'label', text: 'else if' },
                          {
                            type: 'block',
                            block: {
                              color: 'logic',
                              parts: [
                                { type: 'var', text: 'j' },
                                { type: 'dropdown', text: '=' },
                                { type: 'str', text: 'Alex' },
                              ],
                            },
                          },
                        ],
                        children: [
                          {
                            color: 'text',
                            parts: [
                              { type: 'label', text: 'print' },
                              { type: 'str', text: "That's Alex" },
                            ],
                          },
                          {
                            color: 'loops',
                            parts: [
                              { type: 'dropdown', text: 'break out' },
                              { type: 'label', text: 'of loop' },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'var', text: 'j' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: "That's Sam / That's Alex / Ben" },
          { letter: 'B', text: "That's Sam / Ben / That's Alex" },
          { letter: 'C', text: "That's Sam / That's Alex / Ben / Anna" },
          { letter: 'D', text: "That's Sam / Ben / Anna / That's Alex" },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Duyệt lần lượt ["Sam", "Ben", "Alex", "Anna"]:\n1. j = "Sam": in "That\'s Sam", gặp continue → nhảy sang lượt mới (không chạy print j).\n2. j = "Ben": không khớp if/else if → chạy print j → in "Ben".\n3. j = "Alex": vào else if → in "That\'s Alex", gặp break out of loop → thoát hẳn vòng lặp (không in "Alex" và không duyệt "Anna").\nKết quả: That\'s Sam → Ben → That\'s Alex.',
        commonMistakeVi: 'Quên vị trí "Alex" đứng sau "Ben" hoặc quên lệnh break sẽ dừng vòng lặp trước "Anna".',
      },
    ],
  },
];
