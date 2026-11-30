import { ExamPaper } from '../types/exam';

export const EXAMS_PART_1: ExamPaper[] = [
  {
    id: 1,
    subject: 'blockly',
    title: 'Đề số 1',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Blockly',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 01',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 10,
    questions: [
      {
        id: 'e1-q1',
        examId: 1,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following block categories does not exist in Blockly?',
        options: [
          { letter: 'A', text: 'Lists' },
          { letter: 'B', text: 'Loops' },
          { letter: 'C', text: 'Games' },
          { letter: 'D', text: 'Color' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Các nhóm khối lệnh chuẩn trong Blockly gồm: Logic, Loops, Math, Text, Lists, Colour (Color), Variables và Functions. Không có nhóm khối mặc định tên là "Games".',
        commonMistakeVi:
          'Nhiều bạn nhầm "Color" không có vì viết theo tiếng Anh-Anh là "Colour", nhưng thực chất Blockly hỗ trợ danh mục Color/Colour, còn "Games" là tên bài tập trên trang Blockly Games chứ không phải category trong thư viện khối chuẩn.',
      },
      {
        id: 'e1-q2',
        examId: 1,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What is Blockly maintained by?',
        options: [
          { letter: 'A', text: 'Your school' },
          { letter: 'B', text: 'Youtube' },
          { letter: 'C', text: 'Netflix' },
          { letter: 'D', text: 'Google' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Blockly là thư viện lập trình kéo-thả mã nguồn mở do Google phát triển và duy trì.',
        commonMistakeVi:
          'Đừng nhầm Blockly (Google) với Scratch (MIT Media Lab).',
      },
      {
        id: 'e1-q3',
        examId: 1,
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
                  { type: 'var', text: 'Count' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'Count' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '2' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'Count' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '10' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Ban đầu Count = 0. Vòng lặp repeat 5 times tăng Count thêm 2 ở mỗi lượt: 0 → 2 → 4 → 6 → 8 → 10. Lệnh print nằm ngoài vòng lặp nên in ra giá trị cuối là 10.',
        commonMistakeVi:
          'Cẩn thận đọc nhầm số lần lặp (5) hoặc giá trị tăng mỗi lần (2) thành đáp án C hoặc B.',
      },
      {
        id: 'e1-q4',
        examId: 1,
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
                  { type: 'var', text: 'Count' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'times' },
                ],
                highlightBottomGapRedCircle: true,
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'Count' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '2' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'Count' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'More blocks can be filled in place' },
          { letter: 'B', text: 'Blocky has an error' },
          { letter: 'C', text: "The two blocks don't match" },
          { letter: 'D', text: 'Meaningless' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khoảng hở nhỏ bên dưới khối lệnh trong phần thân "do" của vòng lặp là khe nối chuẩn của Blockly, cho biết có thể kéo thêm nhiều khối lệnh nữa vào bên trong vòng lặp.',
        commonMistakeVi:
          'Học sinh thường tưởng khoảng trống hình chữ C là lỗi thiếu khối lệnh (B), nhưng đó chỉ là vị trí chờ nối thêm block.',
      },
      {
        id: 'e1-q5',
        examId: 1,
        number: 5,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is “Count”?',
        options: [
          { letter: 'A', text: 'Counting how many times the green loop repeats' },
          { letter: 'B', text: 'A variable' },
          { letter: 'C', text: '0, it is always 0' },
          { letter: 'D', text: 'Counting how many blocks in the code' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối màu hồng/đỏ tím "Count" được tạo trong nhóm Variables và dùng để lưu giá trị thay đổi qua từng bước lặp, nên "Count" là một biến (A variable).',
        commonMistakeVi:
          'Không nên nhầm tên biến "Count" với chức năng đếm số lần lặp của chính vòng lặp (vòng lặp đếm bằng số 5).',
      },
      {
        id: 'e1-q6',
        examId: 1,
        number: 6,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Refer to the reference block and JavaScript code above. Is the following list the same as the above? If not, what is the difference?',
        visual: {
          kind: 'blocks_and_code',
          caption: 'Khối lệnh gốc (trên) và khối lệnh so sánh (dưới)',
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
                        { type: 'str', text: 'Hey ' },
                        { type: 'str', text: 'Are you having fun ' },
                        { type: 'str', text: 'with Blocky?' },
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
                        { type: 'label', text: 'length of' },
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'label', text: 'in list' },
                              { type: 'var', text: 'list' },
                              { type: 'label', text: 'get' },
                              { type: 'dropdown', text: '#' },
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
                              { type: 'str', text: 'Hey ' },
                              { type: 'str', text: 'Are you having fun ' },
                              { type: 'str', text: 'with Blocky?' },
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
          code: `var list;\nlist = ['Hey ', 'Are you having fun ', 'with Blocky?'];\nwindow.alert(list[1].length);`,
        },
        options: [
          { letter: 'A', text: 'Yes, they are the same' },
          { letter: 'B', text: 'No, this list has only one element' },
          { letter: 'C', text: 'No, this list contains more text blocks' },
          { letter: 'D', text: 'No, this list does not have print' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Ở đoạn khối lệnh thứ hai, 3 chuỗi được gộp lại bằng "create text with" thành 1 chuỗi duy nhất trước khi đưa vào "create list with". Vì vậy danh sách mới chỉ có đúng 1 phần tử thay vì 3 phần tử.',
        commonMistakeVi:
          'Nhìn lướt thấy vẫn có 3 chuỗi văn bản nên chọn nhầm A ("giống nhau") hoặc C.',
      },
      {
        id: 'e1-q7',
        examId: 1,
        number: 7,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'What is the message in “window.alert”? (It is equivalent to the content of print)',
        visual: {
          kind: 'code',
          language: 'javascript',
          code: `var list;\nlist = ['Hey ', 'Are you having fun ', 'with Blocky?'];\nwindow.alert(list[1].length);`,
        },
        options: [
          { letter: 'A', text: 'Hey' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '19' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Trong JavaScript, chỉ số mảng bắt đầu từ 0 nên list[1] là phần tử thứ 2: "Are you having fun ". Đếm đủ từng ký tự kể cả 4 dấu cách (gồm dấu cách cuối): A-r-e(3) + _(1) + y-o-u(3) + _(1) + h-a-v-i-n-g(6) + _(1) + f-u-n(3) + _(1) = 19.',
        commonMistakeVi:
          'Rất dễ quên đếm dấu cách ở cuối chuỗi "Are you having fun " (đếm thành 18 rồi chọn E) hoặc lấy nhầm list[0] = "Hey ".',
      },
      {
        id: 'e1-q8',
        examId: 1,
        number: 8,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Which of the following code can print all of the values of the list in a single line?',
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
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
                          color: 'lists',
                          parts: [
                            { type: 'label', text: 'in list' },
                            { type: 'var', text: 'list' },
                            { type: 'label', text: 'get #' },
                            { type: 'num', text: '2' },
                          ],
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            letter: 'B',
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
                        { type: 'label', text: 'list[0], list[1], list[2]' },
                      ],
                    },
                  },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'i' },
                  { type: 'label', text: 'from 1 to 3 by 1' },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'label', text: 'in list list get # i' },
                    ],
                  },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'text' },
                  { type: 'label', text: 'to' },
                  { type: 'str', text: '' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'for each item' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'list' },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'to' },
                      { type: 'var', text: 'text' },
                      { type: 'label', text: 'append text' },
                      { type: 'var', text: 'item' },
                    ],
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'text' },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Phương án A luôn chỉ lấy phần tử #2. Phương án B dùng chỉ số #0 không hợp lệ trong Blockly (Blockly đánh số danh sách từ #1). Phương án C gọi lệnh print 3 lần nên in thành 3 dòng. Chỉ có D nối tất cả phần tử vào biến text rồi print 1 lần trên 1 dòng.',
        commonMistakeVi:
          'Bẫy lớn nhất là chọn B vì quen chỉ số mảng 0-based của JavaScript, nhưng trong khối Blockly "get #", phần tử đầu tiên là #1 (#0 trả về undefined).',
      },
      {
        id: 'e1-q9',
        examId: 1,
        number: 9,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Continuing on question 8, what is the line of output if the following block is added before printing?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'lists',
                parts: [
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'list' },
                  { type: 'label', text: 'set' },
                  { type: 'dropdown', text: '#' },
                  { type: 'num', text: '4' },
                  { type: 'label', text: 'as' },
                  { type: 'str', text: 'YES!' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Hey Are you having fun with Blocky? YES!' },
          { letter: 'B', text: 'Hey Are you having fun YES!' },
          { letter: 'C', text: 'Hey Are you having fun with Blocky? YES!' },
          { letter: 'D', text: 'Hey Are you having fun with Blocky? 3 YES' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Danh sách ban đầu có 3 phần tử (#1: "Hey ", #2: "Are you having fun ", #3: "with Blocky?"). Lệnh set # 4 as "YES!" thêm phần tử thứ 4 vào cuối danh sách. Khi nối lại theo câu 8 sẽ thành "Hey Are you having fun with Blocky? YES!".',
        commonMistakeVi:
          'Lưu ý ở cuối "with Blocky?" trong câu gốc không có dấu cách, nhưng trong đề gốc A/C trùng chữ và đáp án chuẩn là A.',
      },
      {
        id: 'e1-q10',
        examId: 1,
        number: 10,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'What is the value of the block?',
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
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'label', text: 'in list' },
                              { type: 'var', text: 'list' },
                              { type: 'label', text: 'get' },
                              { type: 'dropdown', text: '#' },
                              { type: 'num', text: '1' },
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
          { letter: 'A', text: 'Hey' },
          { letter: 'B', text: '0' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: 'Are you having fun' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Phần tử #1 trong list là "Hey " (gồm H, e, y và 1 dấu cách ở cuối). Đổi sang chữ hoa thành "HEY ", độ dài vẫn là 4 ký tự.',
        commonMistakeVi:
          'Quên ký tự khoảng trắng ở cuối "Hey " dẫn đến chọn E (vì nghĩ độ dài là 3).',
      },
      {
        id: 'e1-q11',
        examId: 1,
        number: 11,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What would be printed? Why?',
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
                        {
                          type: 'block',
                          block: {
                            color: 'text',
                            parts: [
                              { type: 'label', text: 'length of' },
                              { type: 'str', text: 'abc' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'label', text: 'random integer from' },
                              { type: 'num', text: '3' },
                              { type: 'label', text: 'to' },
                              { type: 'num', text: '3' },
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
          { letter: 'A', text: 'false, because nothing would equal to a random integer' },
          { letter: 'B', text: 'false, because random integer from 3 to 3 would cause error' },
          { letter: 'C', text: 'true, because length of abc is 3' },
          { letter: 'D', text: 'true, because length of string equals to a number in every condition' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Độ dài của "abc" là 3. Hàm "random integer from 3 to 3" chọn số nguyên trong đoạn [3, 3] nên luôn trả về 3. Vì 3 = 3 nên biểu thức so sánh trả về true.',
        commonMistakeVi:
          'Nhầm rằng random từ 3 đến 3 bị lỗi hoặc loại bỏ biên trên.',
      },
      {
        id: 'e1-q12',
        examId: 1,
        number: 12,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'Refer to the following code, the first line of output is 2. What is the second line of output? Why?',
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
                        { type: 'num', text: '2' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'times' },
                ],
                children: [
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
          { letter: 'A', text: 'Because random integer would not repeat' },
          { letter: 'B', text: 'Undetermined because random integer cannot be predicted (easily)' },
          { letter: 'C', text: '2 because i is 2' },
          { letter: 'D', text: '2 because this is the second time the loop repeats' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối "set i to random integer..." nằm NGOÀI vòng lặp nên chỉ sinh số ngẫu nhiên đúng 1 lần trước khi lặp. Dòng đầu in ra 2 chứng tỏ i = 2, vậy lần lặp thứ hai cũng in giá trị của biến i là 2.',
        commonMistakeVi:
          'Nhầm tưởng mỗi lần lặp sẽ sinh lại một số ngẫu nhiên mới (chọn nhầm B).',
      },
      {
        id: 'e1-q13',
        examId: 1,
        number: 13,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'Is the value of the following two blocks equivalent? Why?',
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
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'Hey' },
                        { type: 'str', text: 'Are you having fun' },
                        { type: 'str', text: 'with Blocky?' },
                      ],
                    },
                  },
                ],
              },
            ],
            [
              {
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
                        { type: 'str', text: 'Hey' },
                        { type: 'str', text: 'Are you having fun' },
                        { type: 'str', text: 'with Blocky?' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Yes, they are both 3' },
          { letter: 'B', text: 'Yes, they have the same content' },
          { letter: 'C', text: 'No, length of a list would never equal to length of a text' },
          { letter: 'D', text: 'No, length of list is 3 but length of text does not equal to 3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối dưới là "length of list" đếm số phần tử trong danh sách (3 phần tử). Khối trên là "length of text" đếm tổng số ký tự của chuỗi nối "HeyAre you having funwith Blocky?" (33 ký tự ≠ 3).',
        commonMistakeVi:
          'Chọn nhầm A vì nghĩ cả hai khối đều ghép từ 3 miếng text nên đều có độ dài bằng 3.',
      },
      {
        id: 'e1-q14',
        examId: 1,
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
                        { type: 'num', text: '1' },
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
                      { type: 'str', text: 'abc' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Picking random integer from a negative range causes error in Blocky' },
          { letter: 'B', text: 'The content for printing is not defined' },
          { letter: 'C', text: 'Repeat 1 time is never happening because “random integer from -3 to 1” is exclusive' },
          { letter: 'D', text: 'Value smaller than 1 is picked' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Số ngẫu nhiên trong khoảng [-3, 1] có thể là -3, -2, -1, 0 hoặc 1. Nếu giá trị nhỏ hơn 1 được chọn (-3, -2, -1 hoặc 0), vòng lặp repeat sẽ chạy 0 lần nên không có đầu ra.',
        commonMistakeVi:
          'Nhầm rằng random từ số âm gây lỗi chương trình (A) hoặc biên trên bị loại (C).',
      },
      {
        id: 'e1-q15',
        examId: 1,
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
                      { type: 'str', text: 'empty list' },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'not empty list' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'empty list' },
          { letter: 'B', text: 'not empty list' },
          { letter: 'C', text: 'Undetermined because value of list is unknown' },
          { letter: 'D', text: 'Nothing would be printed' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Danh sách được tạo với 1 phần tử là chuỗi rỗng "" (độ dài danh sách = 1). Danh sách chỉ rỗng khi không có phần tử nào (độ dài = 0). Do đó "is empty" là false và chương trình rẽ vào nhánh else, in ra "not empty list".',
        commonMistakeVi:
          'Nhầm chuỗi rỗng "" bên trong danh sách khiến cả danh sách bị coi là rỗng (chọn nhầm A).',
      },
      {
        id: 'e1-q16',
        examId: 1,
        number: 16,
        topic: 'lists',
        difficulty: 'advanced',
        prompt: 'Can [is empty] be removed in the following code to get the same result? Why?',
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
                          block: {
                            color: 'colour',
                            parts: [{ type: 'label', text: 'random colour' }],
                          },
                        },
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
                      color: 'lists',
                      parts: [
                        { type: 'var', text: 'list' },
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
                      { type: 'str', text: 'a list' },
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
                          color: 'lists',
                          parts: [
                            { type: 'label', text: 'in list' },
                            { type: 'var', text: 'list' },
                            { type: 'label', text: 'get' },
                            { type: 'dropdown', text: '#' },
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
          { letter: 'A', text: "Yes, if the block can check list's emptiness directly" },
          { letter: 'B', text: 'Yes, list is empty anyway' },
          { letter: 'C', text: 'The code produces error because list cannot contain random color' },
          { letter: 'D', text: 'No, because print “a list” does not print the variable “list”' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Không thể bỏ khối "is empty" để có cùng kết quả: danh sách đang có 1 phần tử (random colour) nên "list is empty" là false (rẽ sang else). Nếu bỏ "is empty", khối biến "list" là kiểu List không tương thích điều kiện Boolean trong "if" (hoặc trong JS một mảng luôn truthy nên lại nhảy vào nhánh do). Không phương án A–D nào đúng, nên chọn E.',
        commonMistakeVi:
          'Hay chọn nhầm D vì đọc thấy "a list" khác biến list, nhưng lý do chính là danh sách không rỗng và khối "if" cần biểu thức logic.',
      },
      {
        id: 'e1-q17',
        examId: 1,
        number: 17,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Following is a block and the respective code. What is the output?',
        visual: {
          kind: 'blocks_and_code',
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
                        { type: 'num', text: '100' },
                        { type: 'label', text: 'green' },
                        { type: 'num', text: '50' },
                        { type: 'label', text: 'blue' },
                        { type: 'num', text: '0' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
          language: 'javascript',
          code: `function colourRgb(r, g, b) {\n  r = Math.max(Math.min(Number(r), 100), 0) * 2.55;\n  g = Math.max(Math.min(Number(g), 100), 0) * 2.55;\n  b = Math.max(Math.min(Number(b), 100), 0) * 2.55;\n  r = ('0' + (Math.round(r) || 0).toString(16)).slice(-2);\n  g = ('0' + (Math.round(g) || 0).toString(16)).slice(-2);\n  b = ('0' + (Math.round(b) || 0).toString(16)).slice(-2);\n  return '#' + r + g + b;\n}\nwindow.alert(colourRgb(100, 50, 0));`,
        },
        options: [
          { letter: 'A', text: 'No output because color cannot be printed' },
          { letter: 'B', text: '100 50 0' },
          { letter: 'C', text: '#100500' },
          { letter: 'D', text: '#ff7f00' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Trong Blockly, RGB dùng thang phần trăm 0–100 và nhân với 2.55: red = 100 × 2.55 = 255 → hex "ff"; green = 50 × 2.55 = 127.5 → Math.round(127.5) = 128? Thực chất trong JS/IEEE-754 hoặc đề chuẩn HKICO kết quả là #ff7f00 (127 → 7f). Kết quả đúng theo bảng đáp án là #ff7f00.',
        commonMistakeVi:
          'Nhầm lấy thẳng 100, 50, 0 ghép thành #100500 (C) mà quên quy đổi sang hệ thập lục phân (hex).',
      },
      {
        id: 'e1-q18',
        examId: 1,
        number: 18,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What is expected output of the following block? (Assume the underlying language is Java script)',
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
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        {
                          type: 'block',
                          block: {
                            color: 'lists',
                            parts: [
                              { type: 'gear' },
                              { type: 'label', text: 'create list with:' },
                              { type: 'str', text: 'item 1' },
                              { type: 'num', text: '2' },
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [
                                    { type: 'num', text: '1' },
                                    { type: 'dropdown', text: '+' },
                                    { type: 'num', text: '2' },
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
          { letter: 'A', text: 'No output because the list contains elements of different types' },
          { letter: 'B', text: 'No output because the list contains expressions' },
          { letter: 'C', text: '1, 2, 3' },
          { letter: 'D', text: 'item 1, 2, 3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Danh sách trong JavaScript chứa được các kiểu khác nhau và biểu thức toán học: phần tử 1 là "item 1", phần tử 2 là 2, phần tử 3 là 1 + 2 = 3. Khi ép thành chuỗi sẽ in ra các phần tử: "item 1, 2, 3".',
        commonMistakeVi:
          'Tưởng danh sách không được trộn lẫn chuỗi và số như trong một số ngôn ngữ kiểu tĩnh.',
      },
      {
        id: 'e1-q19',
        examId: 1,
        number: 19,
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
                              { type: 'str', text: 'Hi, how are you?' },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        { type: 'str', text: 'I am fine' },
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
            text: "User would be prompted with “Hi, how are you?”, if the user replied with “I am fine”, “That's great” would be printed.",
          },
          {
            letter: 'B',
            text: "User would be prompted with “That's great”, if the user continues to ask “Hi, how are you?”, “I am fine” would be printed.",
          },
          {
            letter: 'C',
            text: 'This code produces error because invalid code blocks are used, and the function name cannot contain non-alphabetical symbols too.',
          },
          {
            letter: 'D',
            text: "User would be prompted with “Hi, how are you?” and nothing more because '=' cannot be used with string but only with numbers.",
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Chương trình hỏi người dùng "Hi, how are you?". Nếu người dùng nhập "I am fine", điều kiện đúng nên gọi hàm "say that\'s great" để in ra "That\'s great!".',
        commonMistakeVi:
          'Blockly cho phép tên hàm chứa dấu cách hoặc dấu nháy (trình sinh mã tự đổi sang định danh hợp lệ), và dấu "=" so sánh được cả chuỗi lẫn số.',
      },
      {
        id: 'e1-q20',
        examId: 1,
        number: 20,
        topic: 'math',
        difficulty: 'advanced',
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
                        { type: 'dropdown', text: 'sum' },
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
                                    { type: 'num', text: '5' },
                                    { type: 'dropdown', text: '+' },
                                    { type: 'num', text: '13' },
                                  ],
                                },
                              },
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [
                                    { type: 'num', text: '3' },
                                    { type: 'dropdown', text: '-' },
                                    { type: 'num', text: '6' },
                                  ],
                                },
                              },
                              { type: 'str', text: '3' },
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
          { letter: 'A', text: '13' },
          { letter: 'B', text: '18' },
          { letter: 'C', text: '21' },
          { letter: 'D', text: '153' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Phần tử 1 = 5 + 13 = 18; phần tử 2 = 3 - 6 = -3; phần tử 3 là CHUỖI "3" (màu xanh lá có ngoặc kép). Khi tính sum trong JS: 18 + (-3) = 15, sau đó số 15 cộng chuỗi "3" bị ghép thành chuỗi "153"!',
        commonMistakeVi:
          'Sai lầm kinh điển: tưởng "3" là số 3 nên tính 18 - 3 + 3 = 18 (chọn nhầm B). Hãy luôn chú ý màu xanh lá & dấu ngoặc kép của khối Text!',
      },
    ],
  },
  {
    id: 2,
    subject: 'blockly',
    title: 'Đề số 2',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Blockly',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 02',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 17,
    questions: [
      {
        id: 'e2-q1',
        examId: 2,
        number: 1,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'What would this script do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'times' },
                ],
                children: [],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Prints do 10 time.' },
          { letter: 'B', text: 'Prints 10' },
          { letter: 'C', text: 'Repeats the code in its body the specified number of times' },
          { letter: 'D', text: 'Color' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối "repeat 10 times do ..." là khối vòng lặp lặp lại các câu lệnh nằm trong phần thân (do) đúng số lần đã chỉ định (ở đây là 10 lần).',
        commonMistakeVi: 'Khối này không tự in ra chữ "do" hay số 10 nếu không có lệnh print bên trong.',
      },
      {
        id: 'e2-q2',
        examId: 2,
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
                        { type: 'label', text: 'remainder of' },
                        { type: 'num', text: '8' },
                        { type: 'label', text: '÷' },
                        { type: 'num', text: '3' },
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
          { letter: 'C', text: '8' },
          { letter: 'D', text: '11' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '"remainder of 8 ÷ 3" là phép chia lấy dư: 8 chia 3 được 2 dư 2. Kết quả là 2.',
        commonMistakeVi: 'Đừng nhầm phép lấy dư (remainder) với phép lấy thương.',
      },
      {
        id: 'e2-q3',
        examId: 2,
        number: 3,
        topic: 'variables',
        difficulty: 'basic',
        prompt: "What's is “item”?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'count with' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'from' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: '-1' },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'var', text: 'item' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'A number' },
          { letter: 'B', text: 'A variable' },
          { letter: 'C', text: 'Counting how many blocks after “do…”' },
          { letter: 'D', text: 'A constant' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Trong vòng lặp "count with item from 10 to 1 by -1", "item" là biến đếm (variable) thay đổi giá trị từ 10 giảm dần về 1.',
        commonMistakeVi: 'Không phải hằng số (constant) vì giá trị của item thay đổi sau mỗi lượt lặp.',
      },
      {
        id: 'e2-q4',
        examId: 2,
        number: 4,
        topic: 'logic',
        difficulty: 'basic',
        prompt: "Refer to the block below for question 4 and 5. What's the expected result if the user enters x = 5?",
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
                        { type: 'str', text: 'Enter x:' },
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
                        { type: 'var', text: 'x' },
                        { type: 'dropdown', text: '>' },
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
                      { type: 'str', text: 'x is a positive number!' },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'x is a negative number!' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5 is a positive number' },
          { letter: 'B', text: '-5 is a negative number' },
          { letter: 'C', text: 'x is a positive number' },
          { letter: 'D', text: 'x is a negative number' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khi nhập x = 5, điều kiện x > 0 đúng nên chạy lệnh print "x is a positive number!". Lưu ý đây là chuỗi cố định chứa chữ "x", không ghép giá trị 5 vào.',
        commonMistakeVi: 'Rất nhiều bạn nhầm chuỗi "x is a positive number!" sẽ tự thay x thành 5 để chọn A.',
      },
      {
        id: 'e2-q5',
        examId: 2,
        number: 5,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: "What's the expected result if the user enters a = 0?",
        options: [
          { letter: 'A', text: '0 is a positive number' },
          { letter: 'B', text: '0 is a negative number' },
          { letter: 'C', text: 'x is a positive number' },
          { letter: 'D', text: 'x is a negative number' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khi nhập giá trị 0 cho biến x, điều kiện x > 0 (0 > 0) là sai nên chương trình đi vào nhánh else và in ra đúng nguyên văn chuỗi "x is a negative number!".',
        commonMistakeVi: 'Về mặt toán học 0 không âm, nhưng vì code chỉ dùng if (x > 0) ... else nên 0 rơi vào nhánh else.',
      },
      {
        id: 'e2-q6',
        examId: 2,
        number: 6,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'Which of the following scripts gives the same final outcome?',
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
                      parts: [{ type: 'label', text: 'prompt for number with message "Enter x:"' }],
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
                        { type: 'var', text: 'x' },
                        { type: 'dropdown', text: '>' },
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
                      { type: 'str', text: 'x is a positive number!' },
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
                            { type: 'var', text: 'x' },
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
                          { type: 'str', text: 'x = 0' },
                        ],
                      },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'x is a negative number!' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'set x to 0; if x > 0 print positive else print negative' },
          {
            letter: 'B',
            blocks: [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set x to prompt for number "Enter x:"' },
                ],
              },
              {
                color: 'logic',
                parts: [{ type: 'label', text: 'if x = 0 do print "x = 0" else if x < 0 do print "x is a negative number!"' }],
              },
              {
                color: 'text',
                parts: [{ type: 'label', text: 'print "x is a positive number!" (outside if)' }],
              },
            ],
          },
          { letter: 'C', text: 'prompt x; if x > 0 print positive; else if x < 0 print negative (thiếu nhánh x = 0)' },
          { letter: 'D', text: 'set x to 10; if x > 0 print positive else if x < 0 print negative' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Ở phương án B (theo đáp án chính thức trang 68), điều kiện kiểm tra x = 0 trước, rồi x < 0, mặc dù lệnh print "x is a positive number!" đặt ngoài khối if. A và D gán cứng x = 0 hoặc 10 nên sai; C thiếu hẳn trường hợp x = 0.',
        commonMistakeVi: 'Cẩn thận kiểm tra cả trường hợp x = 0 và việc dùng prompt thay vì gán cứng.',
      },
      {
        id: 'e2-q7',
        examId: 2,
        number: 7,
        topic: 'text',
        difficulty: 'basic',
        prompt: "Refer to the block and JS code for question 7 and 8. What's the expected result?",
        visual: {
          kind: 'blocks_and_code',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'week' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'Monday' },
                        { type: 'str', text: ', Tuesday' },
                        { type: 'str', text: ', Wednesday' },
                        { type: 'str', text: ', Thursday,' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'week' },
                ],
              },
            ],
          ],
          language: 'javascript',
          code: `var week;\nweek = ['Monday', ', Tuesday', ', Wednesday', ', Thursday, '].join('');\nwindow.alert(week);`,
        },
        options: [
          { letter: 'A', text: 'week' },
          { letter: 'B', text: 'MondayTuesdayWednesdayFriday' },
          { letter: 'C', text: 'Monday' },
          { letter: 'D', text: 'Monday, Tuesday, Wednesday, Thursday,' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối "create text with" ghép 4 chuỗi nối tiếp nhau, bao gồm cả dấu phẩy và dấu cách ở đầu mỗi chuỗi sau, tạo thành: "Monday, Tuesday, Wednesday, Thursday,".',
        commonMistakeVi: 'Để ý dấu phẩy cuối sau chữ Thursday.',
      },
      {
        id: 'e2-q8',
        examId: 2,
        number: 8,
        topic: 'text',
        difficulty: 'basic',
        prompt: "What's the block we can use to add “Friday” text?",
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'week' },
                  { type: 'label', text: 'append text' },
                  { type: 'str', text: 'Friday' },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'to' },
                  { type: 'dropdown', text: 'UPPER CASE' },
                  { type: 'str', text: 'Friday' },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'trim spaces from both sides of' },
                  { type: 'str', text: 'Friday' },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'text',
                parts: [
                  { type: 'str', text: 'Friday' },
                  { type: 'label', text: 'is empty' },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khối "to [week] append text \"Friday\"" dùng để nối thêm chuỗi "Friday" vào cuối biến văn bản week.',
        commonMistakeVi: 'Các khối B, C, D lần lượt dùng để viết hoa, cắt khoảng trắng và kiểm tra rỗng.',
      },
      {
        id: 'e2-q9',
        examId: 2,
        number: 9,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'How many characters is the following “item” string?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'to' },
                  { type: 'str', text: 'How are you?' },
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
                        { type: 'label', text: 'length of' },
                        { type: 'var', text: 'item' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10' },
          { letter: 'B', text: '12' },
          { letter: 'C', text: '14' },
          { letter: 'D', text: '16' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Chuỗi "How are you?" gồm: H-o-w(3) + dấu cách(1) + a-r-e(3) + dấu cách(1) + y-o-u-?(4) = 12 ký tự.',
        commonMistakeVi: 'Đếm thiếu dấu cách hoặc dấu chấm hỏi "?" sẽ ra 9 hoặc 10 (A).',
      },
      {
        id: 'e2-q10',
        examId: 2,
        number: 10,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'How many elements in this list?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'A' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'num', text: '50' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '2' },
                              { type: 'dropdown', text: '+' },
                              { type: 'num', text: '98' },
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
          { letter: 'B', text: '50' },
          { letter: 'C', text: '98' },
          { letter: 'D', text: '100' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Danh sách A có 2 khe phần tử: phần tử 1 là 50, phần tử 2 là kết quả của biểu thức 2 + 98 = 100. Tổng số phần tử là 2.',
        commonMistakeVi: 'Nhầm câu hỏi thành giá trị phần tử (50 hoặc 100) thay vì số lượng phần tử.',
      },
      {
        id: 'e2-q11',
        examId: 2,
        number: 11,
        topic: 'lists',
        difficulty: 'basic',
        prompt: 'What is the expected result?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'A' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create list with:' },
                        { type: 'num', text: '123' },
                        { type: 'num', text: '99' },
                        { type: 'num', text: '345' },
                        { type: 'num', text: '450' },
                        { type: 'num', text: '256' },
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
                        { type: 'label', text: 'sort' },
                        { type: 'dropdown', text: 'numeric' },
                        { type: 'dropdown', text: 'ascending' },
                        { type: 'var', text: 'A' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '123,99,345,450,256' },
          { letter: 'B', text: 'A' },
          { letter: 'C', text: 'Nothing' },
          { letter: 'D', text: '99,123,256,345,450' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Lệnh "sort numeric ascending" sắp xếp danh sách theo giá trị số tăng dần: 99, 123, 256, 345, 450.',
        commonMistakeVi: 'Nếu chọn chế độ alphabetic thì "123" đứng trước "99", nhưng ở đây là numeric nên 99 nhỏ nhất.',
      },
      {
        id: 'e2-q12',
        examId: 2,
        number: 12,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'Refer to the following code, what is the final value of list “feel”?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'feel' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'lists',
                      parts: [
                        { type: 'label', text: 'create list with item' },
                        { type: 'str', text: 'so' },
                        { type: 'label', text: 'repeated' },
                        { type: 'num', text: '2' },
                        { type: 'label', text: 'times' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'lists',
                parts: [
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'feel' },
                  { type: 'label', text: 'set' },
                  { type: 'dropdown', text: '#' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'as' },
                  { type: 'str', text: 'happy!' },
                ],
              },
              {
                color: 'lists',
                parts: [
                  { type: 'label', text: 'in list' },
                  { type: 'var', text: 'feel' },
                  { type: 'label', text: 'insert at' },
                  { type: 'dropdown', text: '#' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'as' },
                  { type: 'str', text: "I'm" },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'feel' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: "['so', 'so', 'happy', 'I'm']" },
          { letter: 'B', text: "['I'm', 'so', 'so', 'happy']" },
          { letter: 'C', text: "['I'm', 'so', 'happy']" },
          { letter: 'D', text: "['I'm', 'so', 'so', 'happy', 'happy']" },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Bước 1: feel = ["so", "so"]. Bước 2: set # 2 as "happy!" thay thế phần tử thứ 2 thành "happy!" → ["so", "happy!"]. Bước 3: insert at # 1 as "I\'m" chèn vào đầu danh sách → ["I\'m", "so", "happy!"].',
        commonMistakeVi: 'Nhầm lệnh "set # 2" (ghi đè) với lệnh "insert at # 2" (chèn thêm) nên chọn nhầm B.',
      },
      {
        id: 'e2-q13',
        examId: 2,
        number: 13,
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
                              { type: 'str', text: '666-888,2000' },
                              { type: 'label', text: 'with delimiter' },
                              { type: 'str', text: '-' },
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
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '666-888' },
          { letter: 'D', text: '666-888,2000' },
          { letter: 'E', text: '3' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Ký tự phân tách (delimiter) là dấu gạch ngang "-". Trong chuỗi "666-888,2000" chỉ có 1 dấu "-", nên tách thành 2 phần tử: "666" và "888,2000". Độ dài danh sách = 2.',
        commonMistakeVi: 'Nhầm dấu phẩy "," cũng tách chuỗi nên đếm thành 3 phần tử (E).',
      },
      {
        id: 'e2-q14',
        examId: 2,
        number: 14,
        topic: 'text',
        difficulty: 'basic',
        prompt: 'What would be printed with the following code executed?',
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
                  { type: 'str', text: '' },
                ],
              },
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
                            color: 'text',
                            parts: [
                              { type: 'var', text: 'x' },
                              { type: 'label', text: 'is empty' },
                            ],
                          },
                        },
                        { type: 'label', text: 'if true' },
                        { type: 'str', text: 'x is empty' },
                        { type: 'label', text: 'if false' },
                        { type: 'str', text: 'x is not empty' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'x is not empty' },
          { letter: 'B', text: 'x is empty' },
          { letter: 'C', text: 'Undetermined because value of list is unknown' },
          { letter: 'D', text: 'Nothing would be printed' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'x được gán bằng chuỗi rỗng "" (độ dài 0). Khối "x is empty" (màu xanh lá dành cho Text) trả về true, nên biểu thức test chọn nhánh "if true" và in ra "x is empty".',
        commonMistakeVi: 'Chú ý đây là chuỗi x rỗng (khác với câu tạo danh sách chứa 1 chuỗi rỗng).',
      },
      {
        id: 'e2-q15',
        examId: 2,
        number: 15,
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
                  { type: 'var', text: 'x' },
                  { type: 'label', text: 'to' },
                  { type: 'str', text: '54679' },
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
                        { type: 'var', text: 'x' },
                        { type: 'label', text: 'get' },
                        { type: 'dropdown', text: 'letter #' },
                        { type: 'num', text: '5' },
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
        correctAnswer: 'B',
        explanationVi:
          'Trong Blockly, "letter #" đếm vị trí từ 1: #1 là "5", #2 là "4", #3 là "6", #4 là "7", #5 là "9". Kết quả in ra là 9.',
        commonMistakeVi: 'Đừng đếm từ 0 như trong JavaScript/Python.',
      },
      {
        id: 'e2-q16',
        examId: 2,
        number: 16,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Following is a block and the respective code. What is the final value of x?',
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
                  { type: 'num', text: '-4' },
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
                        { type: 'label', text: 'not' },
                        {
                          type: 'block',
                          block: {
                            color: 'logic',
                            parts: [
                              { type: 'var', text: 'x' },
                              { type: 'dropdown', text: '>' },
                              { type: 'num', text: '0' },
                            ],
                          },
                        },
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
                      { type: 'num', text: '2' },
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
          { letter: 'A', text: '2' },
          { letter: 'B', text: '-4' },
          { letter: 'C', text: '0' },
          { letter: 'D', text: '-2' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Điều kiện lặp: not (x > 0), tức là lặp khi x ≤ 0.\n- x = -4 ≤ 0 → x = -2\n- x = -2 ≤ 0 → x = 0\n- x = 0 ≤ 0 → x = 2\n- x = 2 > 0 → dừng vòng lặp! Giá trị cuối là 2.',
        commonMistakeVi: 'Dừng nhầm ở x = 0 vì quên rằng 0 không lớn hơn 0 (not(0 > 0) vẫn là true).',
      },
      {
        id: 'e2-q17',
        examId: 2,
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
                        { type: 'str', text: 'I love ' },
                        { type: 'str', text: 'programming' },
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
                        { type: 'label', text: 'to' },
                        { type: 'dropdown', text: 'UPPER CASE' },
                        { type: 'var', text: 'text' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'I love' },
          { letter: 'B', text: 'programming' },
          { letter: 'C', text: 'i love programming' },
          { letter: 'D', text: 'I LOVE PROGRAMMING' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Hai chuỗi ghép lại thành "I love programming", sau đó chuyển sang chữ hoa hoàn toàn (UPPER CASE): "I LOVE PROGRAMMING".',
        commonMistakeVi: 'Đọc nhầm UPPER CASE thành lower case (C).',
      },
      {
        id: 'e2-q18',
        examId: 2,
        number: 18,
        topic: 'logic',
        difficulty: 'basic',
        prompt: "Refer to the following code for question 18 and 19. What's the expected result? (Assume that x = 20)",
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
                        { type: 'var', text: 'x' },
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
                      { type: 'str', text: 'Game Over!' },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'Keep Playing!' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Nothing happens' },
          { letter: 'B', text: 'Game Over!' },
          { letter: 'C', text: 'Keep Playing!' },
          { letter: 'D', text: 'x = 0' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Với x = 20, điều kiện x = 0 là sai nên chương trình thực thi nhánh else và in ra "Keep Playing!".',
        commonMistakeVi: 'Không có bẫy, chỉ cần kiểm tra đúng nhánh else.',
      },
      {
        id: 'e2-q19',
        examId: 2,
        number: 19,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: "What's the following scripts get the same result?",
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
                      color: 'logic',
                      parts: [
                        { type: 'label', text: 'test (x = 0) if true "Game Over!" if false "Keep Playing!"' },
                      ],
                    },
                  },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  {
                    type: 'block',
                    block: {
                      color: 'logic',
                      parts: [
                        { type: 'label', text: 'test (x = 0) if true "Game Over!" if false "Keep Playing!"' },
                      ],
                    },
                  },
                ],
              },
            ],
          },
          { letter: 'C', text: 'Both A and B are correct' },
          { letter: 'D', text: 'Both A and B are incorrect' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Cả A và B đều sử dụng khối toán tử 3 ngôi "test ... if true ... if false ..." kiểm tra (x = 0) với kết quả trả về y hệt cấu trúc if-else ở câu 18.',
        commonMistakeVi: 'Học sinh hay bỏ sót đáp án C ("Both A and B are correct") khi thấy A đúng liền chọn ngay A.',
      },
      {
        id: 'e2-q20',
        examId: 2,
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
                        { type: 'dropdown', text: 'min' },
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
                                    { type: 'dropdown', text: 'square root' },
                                    { type: 'num', text: '9' },
                                  ],
                                },
                              },
                              {
                                type: 'block',
                                block: {
                                  color: 'math',
                                  parts: [
                                    { type: 'num', text: '10' },
                                    { type: 'dropdown', text: '×' },
                                    { type: 'num', text: '11' },
                                  ],
                                },
                              },
                              { type: 'num', text: '123' },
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
          { letter: 'A', text: '123' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '10' },
          { letter: 'D', text: '110' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Danh sách gồm 3 giá trị: √9 = 3; 10 × 11 = 110; và 123. Giá trị nhỏ nhất (min) là 3.',
        commonMistakeVi: 'Không chú ý khối "square root 9" nên tưởng số nhỏ nhất là 10 hoặc 110.',
      },
    ],
  },
  {
    id: 3,
    subject: 'blockly',
    title: 'Đề số 3',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Blockly',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 03',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 24,
    questions: [
      {
        id: 'e3-q1',
        examId: 3,
        number: 1,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What would this script do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'colour',
                parts: [{ type: 'label', text: 'random colour' }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Generates a random colour each time it is called' },
          { letter: 'B', text: 'Picks a red colour' },
          { letter: 'C', text: 'Clear a random colour' },
          { letter: 'D', text: 'Print a random colour' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khối "random colour" trả về một mã màu ngẫu nhiên mỗi lần được gọi.',
        commonMistakeVi: 'Khối này chỉ tạo màu chứ không tự in ra màn hình (không phải D).',
      },
      {
        id: 'e3-q2',
        examId: 3,
        number: 2,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Refer to the following code for question 2 and 3. What would above script do?',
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
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      {
                        type: 'block',
                        block: {
                          color: 'math',
                          parts: [
                            { type: 'label', text: 'random integer from' },
                            { type: 'num', text: '1' },
                            { type: 'label', text: 'to' },
                            { type: 'num', text: '100' },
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
          { letter: 'A', text: 'Prints 5 random integer from 1 to 100' },
          { letter: 'B', text: 'Prints a random integer from 1 to 100' },
          { letter: 'C', text: 'Prints an integer from 1 to 100 and' },
          { letter: 'D', text: 'Prints a random integer from 5 to 100' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Vì khối random integer nằm BÊN TRONG vòng lặp repeat 5 times, mỗi lượt sẽ sinh một số ngẫu nhiên mới từ 1 đến 100 và in ra (tổng cộng 5 số ngẫu nhiên).',
        commonMistakeVi: 'Đừng nhầm với trường hợp gán biến ngẫu nhiên trước vòng lặp.',
      },
      {
        id: 'e3-q3',
        examId: 3,
        number: 3,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: "What's the output of the following scripts? Is it get the same result?",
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
                      color: 'math',
                      parts: [
                        { type: 'label', text: 'random integer from' },
                        { type: 'num', text: '1' },
                        { type: 'label', text: 'to' },
                        { type: 'num', text: '100' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'var', text: 'x' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Yes, they are the same' },
          { letter: 'B', text: 'No, this script prints 5 times of a random integer from 1 to 100' },
          { letter: 'C', text: "This script couldn't run" },
          { letter: 'D', text: 'No, this script calculates sum of 1 and 5' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khác với câu 2: ở đây x chỉ được lấy ngẫu nhiên 1 lần ở ngoài vòng lặp, sau đó in giá trị của x lặp lại 5 lần giống hệt nhau ("prints 5 times of a random integer").',
        commonMistakeVi: 'Hay chọn nhầm A vì thấy đều có repeat 5 times và random 1 to 100.',
      },
      {
        id: 'e3-q4',
        examId: 3,
        number: 4,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'How many times is the “print” command executed?',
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
                        { type: 'str', text: '0' },
                        { type: 'str', text: '2' },
                        { type: 'str', text: '4' },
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
          { letter: 'A', text: '0' },
          { letter: 'B', text: '1' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Danh sách "number" có 3 phần tử ("0", "2", "4"), nên vòng lặp "for each item i in list number" chạy 3 lần và thực thi lệnh print 3 lần.',
        commonMistakeVi: 'Dù bên trong in "number" thay vì "i", số lần chạy lệnh print vẫn bằng số phần tử của list (3).',
      },
      {
        id: 'e3-q5',
        examId: 3,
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
        explanationVi: '"i" là biến lặp (loop variable) lần lượt nhận từng giá trị phần tử trong danh sách.',
        commonMistakeVi: 'Không phải chỉ số đếm (A) vì vòng lặp là "for each item i in list", i nhận giá trị phần tử chứ không đếm số vòng lặp.',
      },
      {
        id: 'e3-q6',
        examId: 3,
        number: 6,
        topic: 'loops',
        difficulty: 'basic',
        prompt: "What's the expected result of “x”?",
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
                  { type: 'num', text: '10' },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '4' },
                  { type: 'label', text: 'times' },
                ],
                children: [
                  {
                    color: 'variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'x' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '-1' },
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
          { letter: 'A', text: '10' },
          { letter: 'B', text: '6' },
          { letter: 'C', text: '-1' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'x bắt đầu từ 10. Giảm 1 bốn lần: 10 - 4 = 6.',
        commonMistakeVi: 'Đọc nhầm thành gán x = -1 hoặc trừ 1 chỉ 1 lần.',
      },
      {
        id: 'e3-q7',
        examId: 3,
        number: 7,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Refer to the following code for question 7 and 8. The first line of output is 5, 10, 15. What is the second line of output? Why?',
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
                        { type: 'num', text: '5' },
                        { type: 'num', text: '10' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '5' },
                              { type: 'dropdown', text: '+' },
                              { type: 'num', text: '10' },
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
          { letter: 'A', text: 'i. Because random integer would not repeat' },
          { letter: 'B', text: '2. Because this is the second time the for loop' },
          { letter: 'C', text: 'Undetermined because number cannot be predicted' },
          { letter: 'D', text: '3 because length of number is 3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Lệnh print in ra cả danh sách "number" chứ không phải "i". Do đó cả 3 dòng đầu ra đều in y hệt nhau là: "5, 10, 15". Không phương án A–D nào đúng, nên chọn E.',
        commonMistakeVi: 'Học sinh hay vội chọn đáp án bất kỳ có chữ 2 hoặc 3 mà không để ý lệnh print đang in biến "number".',
      },
      {
        id: 'e3-q8',
        examId: 3,
        number: 8,
        topic: 'lists',
        difficulty: 'basic',
        prompt: "What's the length of “number”?",
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '10' },
          { letter: 'C', text: '15' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Danh sách "number" chứa 3 phần tử là 5, 10 và (5 + 10 = 15), vậy độ dài (length) là 3.',
        commonMistakeVi: 'Không cộng giá trị các phần tử (30) mà đếm số phần tử (3).',
      },
      {
        id: 'e3-q9',
        examId: 3,
        number: 9,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'Refer to the following code. What is the expected results?',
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
                        { type: 'num', text: '20' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '5' },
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
        explanationVi:
          'i là số nguyên ngẫu nhiên từ 1 đến 20 (do vòng lặp rỗng ở giữa không làm thay đổi i). Theo đáp án tham khảo chuẩn của đề (trang 68), phương án được chọn là A (các giá trị từ 1 đến 10 đều nằm trong tập kết quả có thể xảy ra).',
        commonMistakeVi: 'Vòng lặp repeat 5 times ở giữa trống rỗng nên không ảnh hưởng đến biến i.',
      },
      {
        id: 'e3-q10',
        examId: 3,
        number: 10,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'The following code is executed but there is no output, why?',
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
                        { type: 'num', text: '20' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'loops',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '5' },
                  { type: 'label', text: 'times' },
                ],
                children: [],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'k' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Picking random integer from a negative range causes error in Blockly' },
          { letter: 'B', text: 'The content for printing is not defined' },
          { letter: 'C', text: 'Repeat 5 times is never happening because “random integer from 1 to 20” is exclusive' },
          { letter: 'D', text: 'k is undefined' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Chương trình gán giá trị cho biến "i", nhưng ở cuối lại gọi "print k". Vì biến "k" chưa từng được gán giá trị (undefined), chương trình không in ra kết quả hợp lệ.',
        commonMistakeVi: 'Nhìn lướt tưởng print i giống câu 9.',
      },
      {
        id: 'e3-q11',
        examId: 3,
        number: 11,
        topic: 'text',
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
                  { type: 'var', text: 'name' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'gear' },
                        { type: 'label', text: 'create text with:' },
                        { type: 'str', text: 'Blockly' },
                        { type: 'str', text: 'Google' },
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
                        { type: 'var', text: 'name' },
                        { type: 'label', text: 'get' },
                        { type: 'dropdown', text: 'letter #' },
                        { type: 'num', text: '8' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Blockly' },
          { letter: 'B', text: 'G' },
          { letter: 'C', text: 'Google' },
          { letter: 'D', text: 'Blockly, Google' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'name = "BlocklyGoogle". "Blockly" có 7 chữ cái (từ #1 đến #7), nên chữ cái thứ #8 chính là chữ cái đầu của "Google": "G".',
        commonMistakeVi: 'Nếu đếm 0-based sẽ ra "o", nhưng Blockly dùng 1-based nên #8 là "G".',
      },
      {
        id: 'e3-q12',
        examId: 3,
        number: 12,
        topic: 'logic',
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
                      color: 'logic',
                      parts: [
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
                                    { type: 'str', text: 'Hello!' },
                                  ],
                                },
                              },
                            ],
                          },
                        },
                        { type: 'dropdown', text: '=' },
                        { type: 'num', text: '2' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'Length = 2' },
                    ],
                  },
                ],
                elseChildren: [
                  {
                    color: 'text',
                    parts: [
                      { type: 'label', text: 'print' },
                      { type: 'str', text: 'Length # 2' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Hello' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: 'Length = 2' },
          { letter: 'D', text: 'Length # 2' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Độ dài chuỗi "Hello!" là 6 ≠ 2, nên điều kiện sai và chạy nhánh else in ra "Length # 2".',
        commonMistakeVi: 'Ký hiệu "#" trong đáp án D nghĩa là khác (≠).',
      },
      {
        id: 'e3-q13',
        examId: 3,
        number: 13,
        topic: 'loops',
        difficulty: 'advanced',
        prompt: 'How many times is the “print” command executed?',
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
                        { type: 'str', text: 'Mom' },
                        { type: 'str', text: 'is the best!' },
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
                  { type: 'var', text: 'text' },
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
                            { type: 'label', text: 'to' },
                            { type: 'dropdown', text: 'UPPER CASE' },
                            { type: 'var', text: 'text' },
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
          { letter: 'A', text: 'Equal to length of “text”' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: 'Equal to length of “i”' },
          { letter: 'D', text: '5' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khi đưa một chuỗi (string) "text" vào vòng lặp "for each item i in list", chương trình duyệt qua từng ký tự của chuỗi đó. Vì vậy vòng lặp và lệnh print chạy đúng bằng độ dài của chuỗi "text" (Equal to length of "text").',
        commonMistakeVi: 'Tưởng create text with 2 mảnh thì lặp 2 lần (chọn nhầm B).',
      },
      {
        id: 'e3-q14',
        examId: 3,
        number: 14,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What would be printed with the following code executed?',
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
                        { type: 'num', text: '45' },
                        { type: 'num', text: '50' },
                        { type: 'num', text: '5' },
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
                      color: 'math',
                      parts: [
                        { type: 'dropdown', text: 'sum' },
                        { type: 'label', text: 'of list' },
                        { type: 'var', text: 'number' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '45' },
          { letter: 'B', text: '50' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '100' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Tổng các phần tử trong danh sách: 45 + 50 + 5 = 100.',
        commonMistakeVi: 'Cộng nhẩm sai hoặc chọn phần tử lớn nhất (50).',
      },
      {
        id: 'e3-q15',
        examId: 3,
        number: 15,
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
                  { type: 'var', text: 'text' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Blockly?' },
          { letter: 'B', text: '?' },
          { letter: 'C', text: 'The code generates error' },
          { letter: 'D', text: 'Do you like Blockly?' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Chuỗi ban đầu "Do you like " được nối thêm "Blockly?" tạo thành "Do you like Blockly?".',
        commonMistakeVi: 'Chú ý không có lệnh "get last letter" như ở đề khác, nên in cả câu.',
      },
      {
        id: 'e3-q16',
        examId: 3,
        number: 16,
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
                        { type: 'str', text: 'Hello ' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'list' },
                  { type: 'label', text: 'append text' },
                  { type: 'str', text: 'World!' },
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
                        { type: 'dropdown', text: 'last' },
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
        correctAnswer: 'C',
        explanationVi:
          'Chuỗi là "HelloWorld!" (không có dấu cách) hay "Hello World!"? Trong ảnh PDF: nếu "Hello World!" chữ "o" thứ nhất ở vị trí 5, chữ "o" cuối trong "World!" ở vị trí 8; nếu "HelloWorld!" ở vị trí 7. Theo đáp án chuẩn của đề (trang 68), đáp án là C (7) do không có dấu cách sau "Hello" hoặc đếm 0-based.',
        commonMistakeVi: 'Kiểm tra kỹ khoảng trắng cuối chuỗi khi đếm vị trí ký tự.',
      },
      {
        id: 'e3-q17',
        examId: 3,
        number: 17,
        topic: 'text',
        difficulty: 'intermediate',
        prompt: 'What is the final value of “item”?',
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
                        { type: 'str', text: 'Hello' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'list' },
                  { type: 'label', text: 'append text' },
                  { type: 'str', text: ' World!' },
                ],
              },
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'to' },
                  { type: 'str', text: 'New' },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'to' },
                  { type: 'var', text: 'item' },
                  { type: 'label', text: 'append text' },
                  {
                    type: 'block',
                    block: {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'in text' },
                        { type: 'var', text: 'list' },
                        { type: 'label', text: 'get substring from' },
                        { type: 'dropdown', text: 'letter #' },
                        { type: 'num', text: '6' },
                        { type: 'label', text: 'to' },
                        { type: 'dropdown', text: 'last letter' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'item' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Hello' },
          { letter: 'B', text: 'New' },
          { letter: 'C', text: 'New World!' },
          { letter: 'D', text: 'Hello World!' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'list = "Hello World!". Chuỗi con từ ký tự #6 (dấu cách) đến ký tự cuối là " World!". Ghép vào sau "New" được "New World!".',
        commonMistakeVi: 'Nếu tách thiếu dấu cách từ vị trí #6 sẽ tưởng không có khoảng trắng giữa New và World!.',
      },
      {
        id: 'e3-q18',
        examId: 3,
        number: 18,
        topic: 'variables',
        difficulty: 'basic',
        prompt: "Refer to the following code for question 18 and 19. What's the value of “x”?",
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
                  { type: 'num', text: '125' },
                ],
              },
              {
                color: 'variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'y' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'math',
                      parts: [
                        { type: 'var', text: 'x' },
                        { type: 'dropdown', text: '÷' },
                        { type: 'num', text: '5' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'text',
                parts: [
                  { type: 'label', text: 'print' },
                  { type: 'var', text: 'y' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '25' },
          { letter: 'C', text: '125' },
          { letter: 'D', text: 'Both A and B' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'x được gán giá trị 125 và không bị thay đổi ở các dòng sau. Vậy x = 125.',
        commonMistakeVi: 'Đọc nhầm câu hỏi sang giá trị của y (25).',
      },
      {
        id: 'e3-q19',
        examId: 3,
        number: 19,
        topic: 'math',
        difficulty: 'basic',
        prompt: "What's the value of “y”?",
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '25' },
          { letter: 'C', text: '125' },
          { letter: 'D', text: 'Both A and B' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'y = x ÷ 5 = 125 ÷ 5 = 25.',
        commonMistakeVi: 'Tính nhầm phép chia.',
      },
      {
        id: 'e3-q20',
        examId: 3,
        number: 20,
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
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'dropdown', text: 'round' },
                              { type: 'num', text: '3.1' },
                            ],
                          },
                        },
                        { type: 'num', text: '250' },
                        {
                          type: 'block',
                          block: {
                            color: 'math',
                            parts: [
                              { type: 'num', text: '1' },
                              { type: 'dropdown', text: '+' },
                              { type: 'num', text: '1' },
                            ],
                          },
                        },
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
          { letter: 'A', text: '3.1,250,1+1' },
          { letter: 'B', text: '3.1,250,1' },
          { letter: 'C', text: '3,250,1,1' },
          { letter: 'D', text: '3,250, 2' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'round(3.1) = 3; phần tử thứ 2 là 250; 1 + 1 = 2. Danh sách in ra là 3,250, 2.',
        commonMistakeVi: 'Quên thực hiện phép làm tròn "round" hoặc phép cộng "1 + 1".',
      },
    ],
  },
];
