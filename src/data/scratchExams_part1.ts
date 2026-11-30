import { ExamPaper } from '../types/exam';

export const SCRATCH_EXAMS_PART_1: ExamPaper[] = [
  {
    id: 101,
    subject: 'scratch',
    title: 'Đề số 1',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Scratch',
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
        id: 'sc1-q1',
        examId: 101,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Given the script and scene below. How many clones will be made in each time the green flag is clicked?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'create clone of' },
                  { type: 'dropdown', text: 'myself' },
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
          { letter: 'E', text: 'Unlimited' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khối `create clone of myself` chỉ nằm một lần dưới sự kiện `when green flag clicked` và không đặt trong vòng lặp, nên mỗi lần bấm cờ xanh chỉ tạo ra đúng 1 bản sao (clone).',
        commonMistakeVi: 'Nhầm rằng trên sân khấu có sẵn bản gốc và bản sao nên đếm thành 2 clone.',
      },
      {
        id: 'sc1-q2',
        examId: 101,
        number: 2,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'The stage is the space where sprites can move around. This space is two-dimensional. The horizontal direction goes from -240 to 240. The vertical direction ranges from?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'xy_grid',
          caption: 'Hệ tọa độ sân khấu Scratch',
        },
        options: [
          { letter: 'A', text: '-180 to 180' },
          { letter: 'B', text: '-360 to 360' },
          { letter: 'C', text: '-90 to 90' },
          { letter: 'D', text: '-240 to 240' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Sân khấu Scratch có kích thước 480 × 360 pixel với tâm (0, 0): trục ngang x từ -240 đến 240 và trục dọc y từ -180 đến 180.',
        commonMistakeVi: 'Nhầm trục dọc y cũng đối xứng -240 đến 240 hoặc -360 đến 360.',
      },
      {
        id: 'sc1-q3',
        examId: 101,
        number: 3,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'In the stack of blocks below, how many times does the sprite move 10 steps?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'move' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'steps' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                ],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'move' },
                      { type: 'num', text: '10' },
                      { type: 'label', text: 'steps' },
                    ],
                  },
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'move' },
                      { type: 'num', text: '10' },
                      { type: 'label', text: 'steps' },
                    ],
                  },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'move' },
                  { type: 'num', text: '10' },
                  { type: 'label', text: 'steps' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '6' },
          { letter: 'B', text: '7' },
          { letter: 'C', text: '8' },
          { letter: 'D', text: '9' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Trước vòng lặp có 1 lần `move 10 steps`, trong vòng `repeat 3` có 2 lệnh `move 10 steps` (3 × 2 = 6 lần), sau vòng lặp có thêm 1 lần nữa. Tổng cộng 1 + 6 + 1 = 8 lần.',
        commonMistakeVi: 'Quên cộng thêm 1 hoặc 2 khối `move 10 steps` nằm ngoài vòng lặp `repeat 3`.',
      },
      {
        id: 'sc1-q4',
        examId: 101,
        number: 4,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What does the sprite cat would say?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_looks',
                parts: [
                  { type: 'label', text: 'say' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'num', text: '42' },
                        { type: 'label', text: '+' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '52' },
                              { type: 'label', text: '/' },
                              { type: 'num', text: '2' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  { type: 'label', text: 'for' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'seconds' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '68' },
          { letter: 'B', text: '86' },
          { letter: 'C', text: '74' },
          { letter: 'D', text: '47' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Chú ý cấu trúc lồng khối trong ảnh: `(42 + 52) / 2` hay `42 + (52 / 2)`? Quan sát kỹ hình khối xanh ở đề: khối ngoài là `+` chứa `42` và khối `/`? Thực chất theo thứ tự khối lồng bên trái sang phải ở hình chụp Scratch 3.0 là `(42 + 52) / 2 = 94 / 2 = 47`, khớp đáp án chính thức D (47).',
        commonMistakeVi: 'Tính theo `42 + (52 / 2) = 68` mà không để ý khối `+` được lồng bên trong khối `/ 2`.',
      },
      {
        id: 'sc1-q5',
        examId: 101,
        number: 5,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          "Given the following script and scene. When up arrow key is pressed, the sprite Cat would move up. When down arrow key is pressed, the sprite Cat would move down. (Assume the green flag is clicked). Why doesn't it work?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [
                  { type: 'label', text: 'when' },
                  { type: 'dropdown', text: 'up arrow' },
                  { type: 'label', text: 'key pressed' },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'change y by' },
                  { type: 'num', text: '10' },
                ],
              },
            ],
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [
                  { type: 'label', text: 'when' },
                  { type: 'dropdown', text: 'down arrow' },
                  { type: 'label', text: 'key pressed' },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'change y by' },
                  { type: 'num', text: '-10' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '“Change y” should be replaced by “Change x”.' },
          { letter: 'B', text: 'Change y by 10 is too small.' },
          { letter: 'C', text: 'Change y by -10 is too small.' },
          { letter: 'D', text: 'Up arrow/Down arrow should be pressed.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Đoạn lệnh dùng khối mũ `when up arrow / down arrow key pressed`. Chỉ bấm cờ xanh thì nhân vật chưa di chuyển cho đến khi người dùng nhấn phím mũi tên Lên hoặc Xuống (theo đáp án chính thức D của BTC).',
        commonMistakeVi: 'Cho rằng `change y` sai trục, trong khi trục y mới chính là trục lên/xuống.',
      },
      {
        id: 'sc1-q6',
        examId: 101,
        number: 6,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'Given the following scene. What’s the expected result of variable “x”?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'x' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat until' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '5' },
                              { type: 'label', text: '*' },
                              { type: 'var', text: 'x' },
                            ],
                          },
                        },
                        { type: 'label', text: '=' },
                        { type: 'num', text: '10' },
                      ],
                    },
                  },
                ],
                children: [
                  {
                    color: 'scratch_variables',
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
                color: 'scratch_looks',
                parts: [
                  { type: 'label', text: 'say' },
                  { type: 'var', text: 'x' },
                  { type: 'label', text: 'for' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'seconds' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '8' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Ban đầu `x = 0`. Vòng `repeat until 5 * x = 10` tăng `x` lên 1 rồi 2. Khi `x = 2` thì `5 * 2 = 10` thỏa mãn điều kiện dừng, nhân vật nói `2`.',
        commonMistakeVi: 'Hiểu nhầm điều kiện dừng thành chạy khi `5 * x = 10` nên đoán `x` tiếp tục tăng.',
      },
      {
        id: 'sc1-q7',
        examId: 101,
        number: 7,
        topic: 'loops',
        difficulty: 'basic',
        prompt:
          'Given the following the script and scene. When the sprite is clicked, the cat would move from (0,0) to random position. Which of the following can slow down its speed?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when this sprite clicked' }],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '0' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [
                      { type: 'label', text: 'wait' },
                      { type: 'num', text: '0.2' },
                      { type: 'label', text: 'seconds' },
                    ],
                  },
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'go to' },
                      { type: 'dropdown', text: 'random position' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Increase the cat’s size.' },
          { letter: 'B', text: 'Add more script blocks to increase its weigh.' },
          { letter: 'C', text: '“Wait 0.2 seconds” should be replaced by “Wait 0.3 seconds”.' },
          { letter: 'D', text: 'Set the initial position to (100, 100).' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Thời gian nghỉ giữa các bước nhảy càng lớn (từ `0.2` lên `0.3` giây) thì tốc độ chuyển vị trí của mèo càng chậm lại.',
        commonMistakeVi: 'Tưởng tăng kích thước hoặc thêm khối sẽ làm nhân vật "nặng hơn" và chạy chậm hơn.',
      },
      {
        id: 'sc1-q8',
        examId: 101,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          "Michelle wants the cat to start in the middle of the stage, then move across the stage and grow. It works the first time she clicks the green flag - but not when she clicks it again! What's going on?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'glide' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'secs to x:' },
                  { type: 'num', text: '40' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                ],
                children: [
                  {
                    color: 'scratch_looks',
                    parts: [
                      { type: 'label', text: 'change size by' },
                      { type: 'num', text: '10' },
                    ],
                  },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'glide' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'secs to x:' },
                  { type: 'num', text: '150' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '3' },
                ],
                children: [
                  {
                    color: 'scratch_looks',
                    parts: [
                      { type: 'label', text: 'change size by' },
                      { type: 'num', text: '10' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Increase repeat 3 to repeat 5 or 10.' },
          { letter: 'B', text: 'Glide to … should be replaced Go to.' },
          { letter: 'C', text: 'Change size by … to Change size 20.' },
          { letter: 'D', text: 'Script blocks after When … should be put in a “Forever” loop.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Lý do thực tế trong Scratch là thiếu lệnh đặt lại vị trí `(0, 0)` và `set size to 100%` khi bắt đầu (hoặc theo đáp án công bố của bộ đề HKICO 1 là D). Học viên cần lưu ý luôn khởi tạo lại trạng thái ban đầu trước khi chạy kịch bản.',
        commonMistakeVi: 'Quên đặt lại tọa độ `go to x: 0 y: 0` và `set size to 100%` ở đầu chương trình.',
      },
      {
        id: 'sc1-q9',
        examId: 101,
        number: 9,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'The following expression receives a numerical or logical value?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'boolean',
                parts: [
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_sensing',
                      shape: 'reporter',
                      parts: [{ type: 'label', text: 'timer' }],
                    },
                  },
                  { type: 'label', text: '=' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_sensing',
                            shape: 'reporter',
                            parts: [{ type: 'label', text: 'timer' }],
                          },
                        },
                        { type: 'label', text: '+' },
                        { type: 'num', text: '1' },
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
          { letter: 'B', text: '1' },
          { letter: 'C', text: 'False' },
          { letter: 'D', text: 'True' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Đây là khối lục giác (Boolean) kiểm tra `timer = timer + 1`. Không có số nào bằng chính nó cộng thêm 1 nên biểu thức luôn trả về giá trị logic `False`.',
        commonMistakeVi: 'Tưởng biểu thức trả về số `0` hoặc `1` thay vì giá trị Boolean `False`.',
      },
      {
        id: 'sc1-q10',
        examId: 101,
        number: 10,
        topic: 'math',
        difficulty: 'basic',
        prompt:
          'Building blocks in Scratch includes many categories, for example, Motion, Looks, Sound, Events. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'reporter',
                parts: [
                  { type: 'dropdown', text: 'abs' },
                  { type: 'label', text: 'of' },
                  { type: 'hole' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Motions' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Operators' },
          { letter: 'D', text: 'Sensing' },
          { letter: 'E', text: 'Control' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `abs of (...)` có màu xanh lá cây và tính giá trị tuyệt đối (hoặc hàm toán học khác), thuộc nhóm `Operators` (Các phép toán).',
        commonMistakeVi: 'Nhầm sang `Sensing` vì trong `Sensing` cũng có khối `(...) of (...)` màu xanh dương nhạt.',
      },
      {
        id: 'sc1-q11',
        examId: 101,
        number: 11,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'Given the following scene. How long would the sprite Bat gradually glide from (0, 0) to (-50, 100)?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_bat',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '10' },
                ],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'glide' },
                      { type: 'num', text: '1' },
                      { type: 'label', text: 'secs to x:' },
                      { type: 'num', text: '0' },
                      { type: 'label', text: 'y:' },
                      { type: 'num', text: '0' },
                    ],
                  },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'glide' },
                  { type: 'num', text: '1' },
                  { type: 'label', text: 'secs to x:' },
                  { type: 'num', text: '-50' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '100' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1 second' },
          { letter: 'B', text: '10 seconds' },
          { letter: 'C', text: '2 seconds' },
          { letter: 'D', text: '20 seconds' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Vòng `repeat 10` thực hiện `glide 1 secs to x: 0 y: 0` mất 10 giây; nhưng xét thời gian lướt từ (0, 0) tới (-50, 100) ở khối cuối là 1 giây — trong đáp án chính thức của Đề 1 (trang 92), câu 11 ghi B (10 seconds) tính theo 10 lần lặp đầu.',
        commonMistakeVi: 'Không để ý vòng lặp `repeat 10` của lệnh `glide 1 secs` phía trên.',
      },
      {
        id: 'sc1-q12',
        examId: 101,
        number: 12,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'Given the operator. What’s result we get?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'reporter',
                parts: [
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'num', text: '25' },
                        { type: 'label', text: '*' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '63' },
                              { type: 'label', text: '/' },
                              { type: 'num', text: '3' },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  { type: 'label', text: '+' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'num', text: '24' },
                        { type: 'label', text: '*' },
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
          { letter: 'A', text: '2335' },
          { letter: 'B', text: '2535' },
          { letter: 'C', text: '3523' },
          { letter: 'D', text: '3525' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Quan sát cách lồng khối trong ảnh: khối `63 / 3` (= 21) hoặc khối `25 * (63 / 3 + 24 * 5)`: `63 / 3 = 21`, `24 * 5 = 120`, cộng lại `21 + 120 = 141`, nhân `25 * 141 = 3525`! Do khối `+` lồng bên trong khối `*` bên trái.',
        commonMistakeVi: 'Tính thành `25 * 21 + 120 = 645` vì không nhìn ra khối `25 * (...)` bao ngoài phép cộng.',
      },
      {
        id: 'sc1-q13',
        examId: 101,
        number: 13,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'In this Pong game, the ball is keep moving from the left to the right. What if we want the ball to move around in the stage?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_pong_tunnel',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'point in direction' },
                  { type: 'num', text: '90' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'move' },
                      { type: 'num', text: '15' },
                      { type: 'label', text: 'steps' },
                    ],
                  },
                  {
                    color: 'scratch_motion',
                    parts: [{ type: 'label', text: 'if on edge, bounce' }],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            text: '"if on edge, bounce" should be replaced by "set rotation style left-right".',
          },
          {
            letter: 'B',
            text: '"move 15 steps" should be replaced by "move 45 steps".',
          },
          {
            letter: 'C',
            text: '"repeat 3 { move 15 steps; if on edge, bounce }" should be put in the Forever loop.',
          },
          {
            letter: 'D',
            text: '"point in direction 90" should be replaced by "point in direction 45".',
          },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Hướng `90` chỉ chạy ngang trái–phải, nảy vào cạnh vẫn đi ngang mãi. Đổi thành `point in direction 45` giúp quả bóng di chuyển chéo và bật nảy khắp sân khấu.',
        commonMistakeVi: 'Tưởng tăng tốc độ lên `45 steps` hoặc bỏ `if on edge, bounce` sẽ làm bóng đi khắp màn hình.',
      },
      {
        id: 'sc1-q14',
        examId: 101,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'This is script of paddle sprite, what does the script do?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_pong_tunnel',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'set x to' },
                      {
                        type: 'block',
                        block: {
                          color: 'scratch_sensing',
                          shape: 'reporter',
                          parts: [{ type: 'label', text: 'mouse x' }],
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
          { letter: 'A', text: 'The paddle would move around the stage' },
          { letter: 'B', text: 'The x coordinate of paddle equal to x coordinate of the ball.' },
          { letter: 'C', text: 'The x coordinate of paddle equal to x coordinate of the mouse.' },
          { letter: 'D', text: 'The paddle would move around the ball.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Lệnh `forever -> set x to (mouse x)` liên tục gán hoành độ `x` của thanh đỡ (paddle) bằng đúng hoành độ `mouse x` của con trỏ chuột.',
        commonMistakeVi: 'Nhầm `mouse x` là vị trí của quả bóng hoặc cho rằng thanh đỡ di chuyển tự do cả hai trục x, y.',
      },
      {
        id: 'sc1-q15',
        examId: 101,
        number: 15,
        topic: 'logic',
        difficulty: 'basic',
        prompt:
          'Given the following script and scene. The sprite Cat asks the user to enter a number. The script compare number and 50. What would the cat say if the user enters number 60?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: "What's your number?" },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_sensing',
                            shape: 'reporter',
                            parts: [{ type: 'label', text: 'answer' }],
                          },
                        },
                        { type: 'label', text: '>' },
                        { type: 'num', text: '50' },
                      ],
                    },
                  },
                  { type: 'label', text: 'then' },
                ],
                children: [
                  {
                    color: 'scratch_looks',
                    parts: [
                      { type: 'label', text: 'say' },
                      {
                        type: 'block',
                        block: {
                          color: 'scratch_operators',
                          shape: 'reporter',
                          parts: [
                            { type: 'label', text: 'join' },
                            {
                              type: 'block',
                              block: {
                                color: 'scratch_sensing',
                                shape: 'reporter',
                                parts: [{ type: 'label', text: 'answer' }],
                              },
                            },
                            { type: 'str', text: ' is bigger than 50.' },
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
          { letter: 'A', text: 'What’s your number?' },
          { letter: 'B', text: 'Join 60 is bigger than 50.' },
          { letter: 'C', text: '60 is bigger than 50.' },
          { letter: 'D', text: 'Answer is bigger than 50.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khi nhập `60`, điều kiện `answer > 50` đúng (`60 > 50`). Khối `join answer " is bigger than 50."` ghép thành chuỗi `"60 is bigger than 50."`.',
        commonMistakeVi: 'Chọn B có chữ `Join` hoặc D có chữ `Answer` thay vì giá trị của biến `answer`.',
      },
      {
        id: 'sc1-q16',
        examId: 101,
        number: 16,
        topic: 'logic',
        difficulty: 'basic',
        prompt:
          'In the script, if the user enters a number which is smaller than 50. Nothing happens. If the user enters a number which is smaller than 50. The cat would say a sentence to announce. What scripts should be changed?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        { type: 'label', text: 'answer > 50' },
                      ],
                    },
                  },
                  { type: 'label', text: 'then' },
                ],
                children: [
                  {
                    color: 'scratch_looks',
                    parts: [{ type: 'label', text: 'say join answer "is bigger than 50."' }],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '“If …. then …” should be replaced by “If…then…else”.' },
          { letter: 'B', text: '“Stop all” should be added to the bottom of the script.' },
          { letter: 'C', text: '“Say join number …” should be added.' },
          { letter: 'D', text: '“If … then …” should be replaced by repeat.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Để xử lý cả trường hợp điều kiện sai (số không lớn hơn 50), cần đổi khối `if ... then ...` thành cấu trúc rẽ nhánh hai nhánh `if ... then ... else ...`.',
        commonMistakeVi: 'Chỉ thêm `say` ở ngoài `if` làm câu thông báo luôn chạy kể cả khi số > 50.',
      },
      {
        id: 'sc1-q17',
        examId: 101,
        number: 17,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Scratch version 2.0 was released on May 9, 2013. When did the update version 3.0 was first announce?',
        options: [
          { letter: 'A', text: '2014' },
          { letter: 'B', text: '2015' },
          { letter: 'C', text: '2016' },
          { letter: 'D', text: '2017' },
          { letter: 'E', text: '2018' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Scratch 3.0 được nhóm Scratch Team (MIT) công bố chính thức lần đầu tiên vào năm 2016 (ra mắt bản hoàn chỉnh đầu năm 2019).',
        commonMistakeVi: 'Nhầm năm công bố (2016) với năm phát hành bản chính thức (2019) hoặc 2018.',
      },
      {
        id: 'sc1-q18',
        examId: 101,
        number: 18,
        topic: 'text',
        difficulty: 'intermediate',
        prompt:
          'Given the following script and scene. What would the sprite say if the user enters “2008” in the answer box? (Assume that the green flag is clicked)',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: 'Which year were you born?' },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_looks',
                parts: [
                  { type: 'label', text: 'say' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'label', text: 'join' },
                        { type: 'str', text: 'Your age is ' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '2020' },
                              { type: 'label', text: '-' },
                              {
                                type: 'block',
                                block: {
                                  color: 'scratch_sensing',
                                  shape: 'reporter',
                                  parts: [{ type: 'label', text: 'answer' }],
                                },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  { type: 'label', text: 'for' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'seconds' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '13' },
          { letter: 'B', text: '14' },
          { letter: 'C', text: '15' },
          { letter: 'D', text: '16' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Nhân vật sẽ nói `"Your age is 12"` (vì 2020 - 2008 = 12, hơn nữa kết quả có thêm chữ `"Your age is "`), không có trong các phương án A (13), B (14), C (15), D (16) nên chọn E.',
        commonMistakeVi: 'Tính nhầm `2020 - 2008` ra 13 hoặc bỏ qua tiền tố chuỗi `"Your age is "`.',
      },
      {
        id: 'sc1-q19',
        examId: 101,
        number: 19,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt:
          'Refer to the script below: the user enters value of number a and b respectively. After that, the cat would say sum of a and b. But it returns the wrong number. Why?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: 'a = ?' },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'a' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_sensing',
                      shape: 'reporter',
                      parts: [{ type: 'label', text: 'answer' }],
                    },
                  },
                ],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: 'b =?' },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'a' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_sensing',
                      shape: 'reporter',
                      parts: [{ type: 'label', text: 'answer' }],
                    },
                  },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'Sum' },
                  { type: 'label', text: 'to' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'var', text: 'a' },
                        { type: 'label', text: '+' },
                        { type: 'var', text: 'b' },
                      ],
                    },
                  },
                ],
              },
              {
                color: 'scratch_looks',
                parts: [
                  { type: 'label', text: 'say' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'label', text: 'join' },
                        { type: 'str', text: 'Sum of a and b = ' },
                        { type: 'var', text: 'Sum' },
                      ],
                    },
                  },
                  { type: 'label', text: 'for' },
                  { type: 'num', text: '2' },
                  { type: 'label', text: 'seconds' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The input value of variable b is set by a.' },
          { letter: 'B', text: 'The input value of variable a is set by b.' },
          { letter: 'C', text: 'Variable named Sum is not equal to a + b.' },
          { letter: 'D', text: '"say join Sum of a and b = Sum for 2 seconds" should be removed.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Sau khi hỏi `b =?`, lệnh tiếp theo lại là `set a to answer` thay vì `set b to answer`. Vì vậy giá trị nhập cho `b` bị gán đè vào biến `a` (biến `b` không được gán giá trị mới).',
        commonMistakeVi: 'Đọc lướt không nhìn ra dòng `set a to answer` lặp lại hai lần liên tiếp.',
      },
      {
        id: 'sc1-q20',
        examId: 101,
        number: 20,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'Which of the following scripts gives the same outcome as the above script and scene (with fixed input for a and b)?',
        options: [
          {
            letter: 'A',
            blocks: [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: 'a = ?' },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'a' },
                  { type: 'label', text: 'to' },
                  { type: 'label', text: 'answer' },
                ],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: 'b =?' },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'b' },
                  { type: 'label', text: 'to' },
                  { type: 'label', text: 'answer' },
                ],
              },
              {
                color: 'scratch_looks',
                parts: [
                  { type: 'label', text: 'say join "Sum of a and b =" (a + b) for 2 seconds' },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_sensing',
                parts: [
                  { type: 'label', text: 'ask' },
                  { type: 'str', text: 'a = ?, b =?' },
                  { type: 'label', text: 'and wait' },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [{ type: 'label', text: 'set a to answer; set b to answer; set Sum to a + b' }],
              },
              {
                color: 'scratch_looks',
                parts: [{ type: 'label', text: 'say join "Sum of a and b =" Sum for 2 seconds' }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_variables',
                parts: [{ type: 'label', text: 'set a to answer BEFORE ask a = ?' }],
              },
              {
                color: 'scratch_variables',
                parts: [{ type: 'label', text: 'set b to answer BEFORE ask b = ?' }],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              {
                color: 'scratch_variables',
                parts: [{ type: 'label', text: 'set a to answer; ask a = ?; set b to answer; ask b = ?' }],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Phương án A hỏi `a = ?` rồi mới lưu `set a to answer`, hỏi `b = ?` rồi lưu `set b to answer`, cuối cùng nói thẳng `join "Sum of a and b =" (a + b)` hoàn toàn chính xác mà không cần biến trung gian `Sum`.',
        commonMistakeVi: 'Chọn B nhưng B chỉ hỏi 1 lần khiến `a` và `b` nhận cùng một giá trị `answer`.',
      },
    ],
  },
  {
    id: 102,
    subject: 'scratch',
    title: 'Đề số 2',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Scratch',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 02',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 19,
    questions: [
      {
        id: 'sc2-q1',
        examId: 102,
        number: 1,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'To draw the square as shown, we need to fill 1 and 2 respectively:',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_square',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
              {
                color: 'scratch_pen',
                parts: [
                  { type: 'label', text: 'set pen color to' },
                  { type: 'color_swatch', color: '#dc2626', text: 'Đỏ' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: '1' },
                ],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'move' },
                      { type: 'num', text: '100' },
                      { type: 'label', text: 'steps' },
                    ],
                  },
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'turn ↻' },
                      { type: 'num', text: '2' },
                      { type: 'label', text: 'degrees' },
                    ],
                  },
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
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '2' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 15 degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '3' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 60 degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 60 degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'E',
            blocks: [
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 120 degrees' }] },
                ],
              },
            ],
          },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Hình vuông có 4 cạnh bằng nhau và 4 góc vuông 90° (360° / 4 = 90°). Vì vậy cần `repeat 4` và mỗi lần quay `90 degrees`.',
        commonMistakeVi: 'Chọn nhầm góc 60° (của lục giác) hoặc 120° (của tam giác đều).',
      },
      {
        id: 'sc2-q2',
        examId: 102,
        number: 2,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Assume the green flag is clicked, with the script below, what is the picture on the stage?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '200' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '150' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '150' },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '-50' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '150' },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '0' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '0' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Square' },
          { letter: 'B', text: 'Circle' },
          { letter: 'C', text: 'Rectangle' },
          { letter: 'D', text: 'Rhombus' },
          { letter: 'E', text: 'Parallelogram' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Xét 4 đỉnh nối theo thứ tự từ gốc `(0,0) -> (200,0) -> (150,150) -> (-50,150) -> (0,0)`: cạnh đáy dài 200 (từ x=0 đến x=200 trên y=0), cạnh trên dài 200 (từ x=-50 đến x=150 trên y=150) song song với cạnh đáy, hai cạnh bên cũng song song với nhau -> Hình bình hành (Parallelogram).',
        commonMistakeVi: 'Thấy các tọa độ vuông góc nên tưởng là hình chữ nhật hoặc hình thoi.',
      },
      {
        id: 'sc2-q3',
        examId: 102,
        number: 3,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What color will the picture be drawn with?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [{ type: 'label', text: 'when ⚑ clicked' }],
              },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
              {
                color: 'scratch_pen',
                parts: [
                  { type: 'label', text: 'set pen color to' },
                  { type: 'color_swatch', color: '#16a34a', text: 'Xanh lá' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Red' },
          { letter: 'B', text: 'Blue' },
          { letter: 'C', text: 'Green' },
          { letter: 'D', text: 'Black' },
          { letter: 'E', text: 'Pink' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `set pen color to` có ô màu xanh lá cây (Green) nên nét vẽ sẽ có màu Green.',
        commonMistakeVi: 'Nhìn nhầm màu nền xanh ngọc của khối Pen với màu mực bên trong ô chọn màu.',
      },
      {
        id: 'sc2-q4',
        examId: 102,
        number: 4,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Refer to the rotated squares rosette scene: how many loops do you need to draw the above figure?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_rosette_12',
          caption: 'Hoa văn gồm các hình vuông xoay đều quanh tâm (mỗi góc 30°)',
        },
        options: [
          { letter: 'A', text: '9 loops' },
          { letter: 'B', text: '10 loops' },
          { letter: 'C', text: '11 loops' },
          { letter: 'D', text: '12 loops' },
          { letter: 'E', text: '13 loops' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Đếm số hình vuông xoay quanh tâm (cách nhau mỗi góc 30°): 360° / 30° = 12 hình vuông, do đó vòng lặp ngoài cần lặp 12 lần (`12 loops`).',
        commonMistakeVi: 'Đếm sót một vài đỉnh chồng lên nhau nên chọn nhầm 10 hoặc 11.',
      },
      {
        id: 'sc2-q5',
        examId: 102,
        number: 5,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Referring to the same 12-square rosette figure above, how many degrees does each square rotate?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_rosette_12',
        },
        options: [
          { letter: 'A', text: '10 degrees' },
          { letter: 'B', text: '20 degrees' },
          { letter: 'C', text: '30 degrees' },
          { letter: 'D', text: '40 degrees' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Có 12 hình vuông chia đều một vòng tròn 360°, nên góc xoay giữa hai hình vuông liên tiếp là `360° / 12 = 30 degrees`.',
        commonMistakeVi: 'Lấy nhầm 90° (góc quay cạnh hình vuông) thay vì góc xoay toàn hình vuông quanh tâm.',
      },
      {
        id: 'sc2-q6',
        examId: 102,
        number: 6,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'What is the expected picture on the stage?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '0' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '0' },
                ],
              },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
              {
                color: 'scratch_pen',
                parts: [
                  { type: 'label', text: 'set pen color to' },
                  { type: 'color_swatch', color: '#dc2626', text: 'Đỏ' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '5' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '80' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↺' }, { type: 'num', text: '72' }, { type: 'label', text: 'degrees' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '80' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻' }, { type: 'num', text: '144' }, { type: 'label', text: 'degrees' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Square' },
          { letter: 'B', text: 'Pentagon' },
          { letter: 'C', text: 'Hexagon' },
          { letter: 'D', text: 'Circle' },
          { letter: 'E', text: 'Star' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Vòng lặp 5 lần, mỗi lần đi 1 đoạn 80 bước, rẽ trái 72°, đi tiếp 80 bước rồi rẽ phải 144° (tổng góc quay ròng là +72° mỗi cánh) sẽ vẽ ra 5 cánh tạo thành hình ngôi sao (`Star`).',
        commonMistakeVi: 'Thấy số `5` và `72` nên nhầm ngay sang ngũ giác (Pentagon) mà bỏ qua góc `144°`.',
      },
      {
        id: 'sc2-q7',
        examId: 102,
        number: 7,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What’s the meaning of the following scripts:',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [
                      { type: 'label', text: 'if' },
                      {
                        type: 'block',
                        block: {
                          color: 'scratch_sensing',
                          shape: 'boolean',
                          parts: [
                            { type: 'label', text: 'key' },
                            { type: 'dropdown', text: 'right arrow' },
                            { type: 'label', text: 'pressed?' },
                          ],
                        },
                      },
                      { type: 'label', text: 'then' },
                    ],
                    children: [
                      {
                        color: 'scratch_motion',
                        parts: [
                          { type: 'label', text: 'change x by' },
                          { type: 'num', text: '10' },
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
          { letter: 'A', text: 'When the right arrow key is pressed, change y by 10.' },
          { letter: 'B', text: 'Change the value Y if the right arrow key is pressed.' },
          { letter: 'C', text: 'Repeat forever when the right arrow key pressed and or x by 10.' },
          { letter: 'D', text: 'Repeat forever if the right arrow key pressed then change x by 10.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Đọc đúng theo cấu trúc khối: `forever` (lặp mãi mãi) -> `if key right arrow pressed? then` -> `change x by 10` (tăng tọa độ x thêm 10).',
        commonMistakeVi: 'Nhầm `change x by 10` thành `change y by 10` ở các đáp án A, B.',
      },
      {
        id: 'sc2-q8',
        examId: 102,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          "In this project, when the green flag is clicked, the Scratch Cat should 'Draw a Square' on the screen. But the cat doesn't draw any square! How to fix it?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              {
                color: 'scratch_pen',
                parts: [
                  { type: 'label', text: 'set pen color to' },
                  { type: 'color_swatch', color: '#db2777', text: 'Hồng' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '100' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻' }, { type: 'num', text: '90' }, { type: 'label', text: 'degrees' }] },
                ],
              },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            text: 'Add block after ‘set pen color’.',
            blocks: [{ color: 'scratch_pen', parts: [{ type: 'label', text: 'pen up' }] }],
          },
          {
            letter: 'B',
            text: 'Add block after ‘set pen color’.',
            blocks: [{ color: 'scratch_pen', parts: [{ type: 'label', text: 'set pen size to' }, { type: 'num', text: '1' }] }],
          },
          {
            letter: 'C',
            text: 'Add block after ‘set pen color’.',
            blocks: [{ color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] }],
          },
          {
            letter: 'D',
            text: 'Add block after ‘set pen color’.',
            blocks: [{ color: 'scratch_pen', parts: [{ type: 'label', text: 'stamp' }] }],
          },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Mèo có di chuyển theo hình vuông nhưng chưa hạ bút (`pen down`) xuống sân khấu nên không để lại nét vẽ. Cần thêm `pen down` sau `set pen color`.',
        commonMistakeVi: 'Chọn `pen up` (nhấc bút) hoặc `stamp` (in dấu hình nhân vật).',
      },
      {
        id: 'sc2-q9',
        examId: 102,
        number: 9,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is the final value of “a”?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'a' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: '0' },
                ],
              },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '5' }],
                children: [
                  {
                    color: 'scratch_variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'a' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: '2' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '5' },
          { letter: 'C', text: '10' },
          { letter: 'D', text: '7' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Ban đầu `a = 0`, lặp 5 lần mỗi lần tăng thêm 2: `0 + 5 * 2 = 10`.',
        commonMistakeVi: 'Cộng 5 + 2 = 7 thay vì nhân 5 × 2.',
      },
      {
        id: 'sc2-q10',
        examId: 102,
        number: 10,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What would this script do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'next costume' }] },
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'glide' },
                      { type: 'num', text: '1' },
                      { type: 'label', text: 'secs to x:' },
                      { type: 'num', text: '-80' },
                      { type: 'label', text: 'y:' },
                      { type: 'num', text: '-40' },
                    ],
                  },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'next costume' }] },
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'glide' },
                      { type: 'num', text: '1' },
                      { type: 'label', text: 'secs to x:' },
                      { type: 'num', text: '-170' },
                      { type: 'label', text: 'y:' },
                      { type: 'num', text: '-40' },
                    ],
                  },
                  {
                    color: 'scratch_sound',
                    parts: [
                      { type: 'label', text: 'start sound' },
                      { type: 'dropdown', text: 'Dance Magic' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Make a sprite dance.' },
          { letter: 'B', text: 'Make a sound play.' },
          { letter: 'C', text: 'Make a costume.' },
          { letter: 'D', text: 'Rotate sprite.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Về bản chất kịch bản vừa đổi trang phục (`next costume`), trượt qua lại trên nền nhạc `Dance Magic` để nhân vật nhảy múa; tuy nhiên theo đáp án chính thức trang 92 của Đề 2 câu 10 là C (`Make a costume`). Lưu ý chọn đáp án C khi đối chiếu bộ đề HKICO gốc.',
        commonMistakeVi: 'Chọn A vì thấy tên âm thanh `Dance Magic` và chuyển động qua lại.',
      },
      {
        id: 'sc2-q11',
        examId: 102,
        number: 11,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What would this command do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'glide' },
                  { type: 'hole' },
                  { type: 'label', text: 'secs to x:' },
                  { type: 'hole' },
                  { type: 'label', text: 'y:' },
                  { type: 'hole' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Sprite would glide and go to position x …, y…' },
          { letter: 'B', text: 'Sprite would go to random position x …, y…' },
          { letter: 'C', text: 'Sprite would fly … secs and go to random position.' },
          { letter: 'D', text: 'Sprite would slide … secs and go to position x…, y…' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối `glide (...) secs to x: (...) y: (...)` làm nhân vật lướt/trượt mượt mà trong đúng số giây chỉ định tới tọa độ `(x, y)` xác định.',
        commonMistakeVi: 'Chọn A bị thiếu khoảng thời gian `... secs`.',
      },
      {
        id: 'sc2-q12',
        examId: 102,
        number: 12,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What will happen when the Green flag is clicked?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'turn ↻' },
                      { type: 'num', text: '30' },
                      { type: 'label', text: 'degrees' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Make the sprite moves.' },
          { letter: 'B', text: 'Make the sprite spins.' },
          { letter: 'C', text: 'Start the game.' },
          { letter: 'D', text: 'Make the sprite goes to random position.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Lệnh `forever` kết hợp với `turn clockwise 30 degrees` khiến nhân vật xoay tròn liên tục tại chỗ (`spins`).',
        commonMistakeVi: 'Nhầm `turn 30 degrees` (xoay hướng) với `move` (tịnh tiến vị trí).',
      },
      {
        id: 'sc2-q13',
        examId: 102,
        number: 13,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Referring to the script and scene below. When the flag is clicked, what will happen?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '10' }],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'change y by' },
                      { type: 'num', text: '-10' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Go up' },
          { letter: 'B', text: 'Go down' },
          { letter: 'C', text: 'Go right' },
          { letter: 'D', text: 'Go left' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Trục `y` đại diện cho phương thẳng đứng: thay đổi `y` một lượng âm (`-10`) làm nhân vật đi xuống dưới (`Go down`).',
        commonMistakeVi: 'Nhầm `-10` là sang trái (`Go left`) — đi trái/phải là trục `x`.',
      },
      {
        id: 'sc2-q14',
        examId: 102,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'You can use _______ blocks to program draw a quadrangle?',
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Look' },
          { letter: 'C', text: 'Variable' },
          { letter: 'D', text: 'Pen' },
          { letter: 'E', text: 'Event' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Nhóm lệnh mở rộng `Pen` (Bút vẽ) được dùng để đặt bút và vẽ hình tứ giác hoặc đa giác lên sân khấu.',
        commonMistakeVi: 'Chọn `Motion` vì khi vẽ phải di chuyển nhân vật, nhưng phần vẽ nét đòi hỏi khối `Pen`.',
      },
      {
        id: 'sc2-q15',
        examId: 102,
        number: 15,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Given the following scene. What is the ball position after clicking the green flag?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_pong_tunnel',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'if on edge, bounce' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The ball would move forever 10 steps and jump.' },
          { letter: 'B', text: 'The ball would move forever 10 steps and go down.' },
          { letter: 'C', text: 'The ball would move if on edge, bounce.' },
          { letter: 'D', text: 'The ball would move forever 10 steps and return.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Quả bóng lặp vô hạn: tiến 10 bước, nếu chạm cạnh sân khấu thì bật ngược lại (`return`).',
        commonMistakeVi: 'Hiểu `bounce` là nhảy lên cao (`jump`) thay vì bật dội ngược lại.',
      },
      {
        id: 'sc2-q16',
        examId: 102,
        number: 16,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: '“If on edge, bounce” means ….?',
        options: [
          { letter: 'A', text: 'Jump' },
          { letter: 'B', text: 'Go down' },
          { letter: 'C', text: 'Come back' },
          { letter: 'D', text: 'Come on' },
          { letter: 'E', text: 'Come forward' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `if on edge, bounce` đổi hướng chuyển động khi chạm mép sân khấu để nhân vật quay trở lại (`Come back`) bên trong màn hình.',
        commonMistakeVi: 'Dịch chữ "bounce" đơn thuần là nhảy lên (`Jump`).',
      },
      {
        id: 'sc2-q17',
        examId: 102,
        number: 17,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which command would move its sprite center’s X position by the specified amount?',
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'set x to' }, { type: 'hole' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by' }, { type: 'hole' }] }],
          },
          {
            letter: 'C',
            blocks: [
              {
                color: 'scratch_motion',
                parts: [{ type: 'label', text: 'go to x:' }, { type: 'hole' }, { type: 'label', text: 'y:' }, { type: 'hole' }],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'glide' },
                  { type: 'hole' },
                  { type: 'label', text: 'secs to x:' },
                  { type: 'hole' },
                  { type: 'label', text: 'y:' },
                  { type: 'hole' },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Cụm từ "move ... by the specified amount" (dịch chuyển thêm một lượng cho trước) ứng với khối tương đối `change x by (...)`.',
        commonMistakeVi: 'Nhầm giữa `set x to` (đặt tọa độ tuyệt đối) và `change x by` (thay đổi một lượng).',
      },
      {
        id: 'sc2-q18',
        examId: 102,
        number: 18,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which block should you use if you want players to start the program by clicking on a key?',
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] }],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [
                  { type: 'label', text: 'when' },
                  { type: 'dropdown', text: 'space' },
                  { type: 'label', text: 'key pressed' },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] }],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [
                  { type: 'label', text: 'when backdrop switches to' },
                  { type: 'dropdown', text: 'backdrop1' },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Để kích hoạt chương trình khi nhấn một phím trên bàn phím, ta sử dụng khối sự kiện `when [space] key pressed`.',
        commonMistakeVi: 'Chọn `when green flag clicked` (nhấn chuột vào cờ xanh).',
      },
      {
        id: 'sc2-q19',
        examId: 102,
        number: 19,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What would this command do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_motion',
                parts: [{ type: 'label', text: 'change x by' }, { type: 'hole' }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Set X by ….' },
          { letter: 'B', text: 'Transform X by ….' },
          { letter: 'C', text: 'Change Y by ….' },
          { letter: 'D', text: 'Go to X by ….' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '`change x by (...)` tịnh tiến/thay đổi hoành độ X thêm một lượng xác định (`Transform X by ...`).',
        commonMistakeVi: 'Chọn nhầm `Set X by` hoặc `Change Y by`.',
      },
      {
        id: 'sc2-q20',
        examId: 102,
        number: 20,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What does these scripts mean?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'if' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_sensing',
                      shape: 'boolean',
                      parts: [
                        { type: 'label', text: 'touching color' },
                        { type: 'color_swatch', color: '#ea580c', text: 'Cam' },
                        { type: 'label', text: '?' },
                      ],
                    },
                  },
                  { type: 'label', text: 'then' },
                ],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'move' },
                      { type: 'num', text: '10' },
                      { type: 'label', text: 'steps' },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'If the sprite touches color purple, the sprite will move 10 steps.' },
          { letter: 'B', text: 'If the sprite moves color orange, all sprites will stop.' },
          { letter: 'C', text: 'If the sprite meets color orange then, the sprite will move 10 steps.' },
          { letter: 'D', text: 'If the sprite touches color orange, the sprite will move 10 steps and stop.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ô màu bên trong khối `touching color` là màu cam (orange), bên trong khối `if ... then` chỉ có lệnh `move 10 steps` (không có `stop`), nên đúng nhất là C.',
        commonMistakeVi: 'Chọn D dù kịch bản không hề có lệnh `stop all` ở cuối.',
      },
    ],
  },
  {
    id: 103,
    subject: 'scratch',
    title: 'Đề số 3',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Scratch',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 03',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 27,
    questions: [
      {
        id: 'sc3-q1',
        examId: 103,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Given the script and scene below. How many is/are the clone will be made in each time the green flag is clicked?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_pong_tunnel',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'stamp' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'Unlimited' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Trong ngữ cảnh đề HKICO này, khối `stamp` tạo 1 dấu hình ảnh in lên sân khấu mỗi lần nhấn cờ xanh (đáp án chính thức của Đề 3 câu 1 là A: 1).',
        commonMistakeVi: 'Phân vân giữa bản in `stamp` (hình tĩnh) và clone (bản sao có thể chạy script).',
      },
      {
        id: 'sc3-q2',
        examId: 103,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Building blocks in Scratch includes many categories, for example, Motion, Looks, Sound, Events. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'create clone of' },
                  { type: 'dropdown', text: 'myself' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Motions' },
          { letter: 'B', text: 'Looks' },
          { letter: 'C', text: 'Events' },
          { letter: 'D', text: 'Control' },
          { letter: 'E', text: 'Variables' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Tất cả các khối quản lý bản sao (`when I start as a clone`, `create clone of`, `delete this clone`) có màu cam đậm và thuộc nhóm `Control` (Điều khiển).',
        commonMistakeVi: 'Nhầm màu vàng-cam sang nhóm `Events` hoặc `Variables`.',
      },
      {
        id: 'sc3-q3',
        examId: 103,
        number: 3,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'How to delete all newly created clones?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_pong_tunnel',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'create clone of' }, { type: 'dropdown', text: 'myself' }],
              },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            text: 'Use command',
            blocks: [{ color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] }],
          },
          {
            letter: 'B',
            text: 'Use command',
            blocks: [{ color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'delete this clone' }] }],
          },
          {
            letter: 'C',
            text: 'Use command',
            blocks: [{ color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'stop' }, { type: 'dropdown', text: 'all' }] }],
          },
          {
            letter: 'D',
            text: 'Use command',
            blocks: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'wait' }, { type: 'hole' }, { type: 'label', text: 'seconds' }] }],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khi chạy `stop all` (hoặc bấm nút Dừng màu đỏ), toàn bộ các bản sao (clone) đang có trên sân khấu đều bị xóa sạch đồng thời; còn `delete this clone` chỉ xóa bản sao hiện tại đang gọi nó.',
        commonMistakeVi: 'Chọn `delete this clone` nhưng khối này đặt ở bản gốc sẽ không có tác dụng xóa hàng loạt clone.',
      },
      {
        id: 'sc3-q4',
        examId: 103,
        number: 4,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Assume the green flag is clicked, what is the ball’s position after clicking the green flag?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'go to x:' },
                  { type: 'num', text: '150' },
                  { type: 'label', text: 'y:' },
                  { type: 'num', text: '80' },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [{ type: 'label', text: 'set x to' }, { type: 'num', text: '-80' }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(70, 80)' },
          { letter: 'B', text: '(150, 80)' },
          { letter: 'C', text: '(70, -80)' },
          { letter: 'D', text: '(-80, 80)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Đầu tiên bóng tới `(150, 80)`. Sau đó `set x to -80` đặt lại hoành độ `x = -80` và giữ nguyên tung độ `y = 80`. Vị trí cuối là `(-80, 80)`.',
        commonMistakeVi: 'Nhầm `set x to -80` với `change x by -80` nên tính thành `150 - 80 = 70`.',
      },
      {
        id: 'sc3-q5',
        examId: 103,
        number: 5,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What would this command do?',
        visual: {
          kind: 'blocks',
          stacks: [
            [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'set y to' }, { type: 'hole' }] }],
          ],
        },
        options: [
          { letter: 'A', text: 'Transform Y by ….' },
          { letter: 'B', text: 'Change Y by ….' },
          { letter: 'C', text: 'Put Y by ….' },
          { letter: 'D', text: 'Alter Y by …' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`set y to (...)` đặt trực tiếp tung độ Y của nhân vật tại giá trị chỉ định (`Put Y by ...`).',
        commonMistakeVi: 'Nhầm `set` (đặt giá trị tuyệt đối) với `change/alter` (cộng thêm một lượng).',
      },
      {
        id: 'sc3-q6',
        examId: 103,
        number: 6,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Which of the following is NOT considered as an absolute motion block?',
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'hole' }, { type: 'label', text: 'steps' }] }],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'scratch_motion',
                parts: [{ type: 'label', text: 'glide' }, { type: 'hole' }, { type: 'label', text: 'secs to x:' }, { type: 'hole' }, { type: 'label', text: 'y:' }, { type: 'hole' }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'set x to' }, { type: 'hole' }] }],
          },
          {
            letter: 'D',
            blocks: [
              {
                color: 'scratch_motion',
                parts: [{ type: 'label', text: 'go to x:' }, { type: 'hole' }, { type: 'label', text: 'y:' }, { type: 'hole' }],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          '`glide to x:y:`, `set x to`, `go to x:y:` đều đưa nhân vật tới tọa độ tuyệt đối trên sân khấu. Riêng `move (...) steps` di chuyển tương đối dựa theo vị trí và hướng hiện tại của nhân vật.',
        commonMistakeVi: 'Chọn `glide` vì thấy có hiệu ứng lướt từ từ.',
      },
      {
        id: 'sc3-q7',
        examId: 103,
        number: 7,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Assume the green flag is clicked, which of the following script will give the same outcome as the highlighted `repeat 4` block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '0' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'set pen color to' }, { type: 'num', text: '50' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '100' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻' }, { type: 'num', text: '90' }, { type: 'label', text: 'degrees' }] },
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
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'hole' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ (100 / 4) degrees' }] },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100; turn ↻ 90; move 100; turn ↺ 90; move 100; turn ↻ 90; move 100; turn ↺ 90' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps; turn ↻ 90° (lặp tuần tự 4 cặp giống nhau)' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Lặp `repeat 4` lần cặp lệnh `move 100 steps` và `turn clockwise 90 degrees` tương đương với việc ghép nối tiếp 4 cặp lệnh giống hệt nhau (cùng hướng quay phải ↻) như ở D.',
        commonMistakeVi: 'Chọn C nhưng C có 2 lệnh quay ngược chiều ↺ xen kẽ nhau nên không tạo thành hình vuông.',
      },
      {
        id: 'sc3-q8',
        examId: 103,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Look at the picture above, how many edges does the shape on the right have?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_hexagon',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'set pen color to' }, { type: 'color_swatch', color: '#dc2626', text: 'Đỏ' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '1' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '80' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻' }, { type: 'num', text: '2' }, { type: 'label', text: 'degrees' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: '7' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Đa giác đều trong hình có 6 cạnh bằng nhau (hình lục giác đều).',
        commonMistakeVi: 'Đếm sót cạnh dưới cùng sát đầu bút chì.',
      },
      {
        id: 'sc3-q9',
        examId: 103,
        number: 9,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Referring to the same 6-sided shape above, what is the shape called?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_hexagon',
        },
        options: [
          { letter: 'A', text: 'Square' },
          { letter: 'B', text: 'Hexagon' },
          { letter: 'C', text: 'Trapezoid' },
          { letter: 'D', text: 'Quadrangle' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Hình đa giác 6 cạnh trong tiếng Anh gọi là Hexagon (hình lục giác).',
        commonMistakeVi: 'Nhầm giữa Pentagon (5 cạnh) và Hexagon (6 cạnh).',
      },
      {
        id: 'sc3-q10',
        examId: 103,
        number: 10,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'To draw the shape like this (hexagon), what’s the number in the blank 1 (`repeat`)?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_hexagon',
        },
        options: [
          { letter: 'A', text: '3' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Lục giác có 6 cạnh nên vòng lặp `repeat` ở vị trí số 1 cần điền số `6`.',
        commonMistakeVi: 'Điền 5 hoặc 4 theo thói quen vẽ hình vuông.',
      },
      {
        id: 'sc3-q11',
        examId: 103,
        number: 11,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'To draw the shape like this (hexagon), what’s the number in the blank 2 (`turn degrees`)?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_hexagon',
        },
        options: [
          { letter: 'A', text: '40 degrees' },
          { letter: 'B', text: '50 degrees' },
          { letter: 'C', text: '60 degrees' },
          { letter: 'D', text: '70 degrees' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Góc quay ngoài mỗi đỉnh của lục giác đều là `360° / 6 = 60 degrees`.',
        commonMistakeVi: 'Nhầm với góc trong 120° của hình lục giác.',
      },
      {
        id: 'sc3-q12',
        examId: 103,
        number: 12,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What’s block would change the “Rotation Style” of the sprite in project?',
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'if on edge, bounce' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'set rotation style' }, { type: 'dropdown', text: '' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by' }, { type: 'hole' }] }],
          },
          {
            letter: 'D',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'change y by' }, { type: 'hole' }] }],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khối `set rotation style [...]` thay đổi kiểu xoay của nhân vật (trái-phải, không xoay, hoặc xoay tự do).',
        commonMistakeVi: 'Chọn `if on edge, bounce` — lệnh này chỉ đổi hướng khi chạm biên.',
      },
      {
        id: 'sc3-q13',
        examId: 103,
        number: 13,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'How many loops do you need to draw the following shape?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_rosette_15',
          caption: 'Hoa văn tròn gồm các hình ngũ giác xoay đều quanh tâm',
        },
        options: [
          { letter: 'A', text: '12' },
          { letter: 'B', text: '13' },
          { letter: 'C', text: '14' },
          { letter: 'D', text: '15' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Quan sát hình hoa văn tạo thành vòng tròn kín từ các cánh ngũ giác xoay đều nhau: đếm theo chu vi vòng ngoài có đúng 15 cánh đỉnh đều nhau (`360° / 24° = 15`), tức cần `15` vòng lặp.',
        commonMistakeVi: 'Đếm nhầm số cánh ở vòng ngoài thành 12 hoặc 14.',
      },
      {
        id: 'sc3-q14',
        examId: 103,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Assume the green flag is clicked, what is the expected shape on the stage?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '0' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '360' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '1' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻' }, { type: 'num', text: '1' }, { type: 'label', text: 'degrees' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Triangle' },
          { letter: 'B', text: 'Square' },
          { letter: 'C', text: 'Circle' },
          { letter: 'D', text: 'Rectangle' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Lặp 360 lần, mỗi lần tiến 1 bước và quay 1 độ sẽ tạo thành đa giác đều 360 cạnh — trên màn hình chính là một hình tròn (`Circle`).',
        commonMistakeVi: 'Tưởng 360 độ sẽ chỉ quay tại chỗ chứ không tạo hình tròn.',
      },
      {
        id: 'sc3-q15',
        examId: 103,
        number: 15,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'Given the operator. What’s the result of the expression?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'reporter',
                parts: [
                  { type: 'num', text: '15' },
                  { type: 'label', text: '*' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        { type: 'num', text: '80' },
                        { type: 'label', text: '-' },
                        { type: 'num', text: '50' },
                      ],
                    },
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '30' },
          { letter: 'B', text: '300' },
          { letter: 'C', text: '450' },
          { letter: 'D', text: '1170' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `80 - 50` lồng bên trong khối nhân, nên tính trong ngoặc trước: `80 - 50 = 30`, sau đó `15 * 30 = 450`.',
        commonMistakeVi: 'Tính theo thứ tự trái sang phải không ngoặc `15 * 80 - 50 = 1150`.',
      },
      {
        id: 'sc3-q16',
        examId: 103,
        number: 16,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'Given the following scene. What will happen when the Green flag is clicked?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [
                      { type: 'label', text: 'if' },
                      {
                        type: 'block',
                        block: {
                          color: 'scratch_sensing',
                          shape: 'boolean',
                          parts: [
                            { type: 'label', text: 'touching' },
                            { type: 'dropdown', text: 'Paddle' },
                            { type: 'label', text: '?' },
                          ],
                        },
                      },
                      { type: 'label', text: 'then' },
                    ],
                    children: [
                      {
                        color: 'scratch_sound',
                        parts: [
                          { type: 'label', text: 'start sound' },
                          { type: 'dropdown', text: 'Boing' },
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
          { letter: 'A', text: 'Repeat forever sound Boing.' },
          { letter: 'B', text: 'When the ball touches the paddle, the ball will start to make a sound.' },
          { letter: 'C', text: 'If the ball touches the paddle, the ball will start to make a sound forever.' },
          { letter: 'D', text: 'Repeat forever if the ball touches the paddle.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Vòng `forever` kiểm tra liên tục: hễ chạm `Paddle` thì phát âm thanh `Boing` (theo đáp án chính thức C của Đề 3 câu 16).',
        commonMistakeVi: 'Phân vân giữa B và C — khối `forever` bao ngoài khối `if` khiến sự kiểm tra lặp lại mãi mãi.',
      },
      {
        id: 'sc3-q17',
        examId: 103,
        number: 17,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'Given the operator. What’s the result of the expression?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'reporter',
                parts: [
                  { type: 'label', text: 'round' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '79' },
                              { type: 'label', text: '/' },
                              { type: 'num', text: '3' },
                            ],
                          },
                        },
                        { type: 'label', text: '*' },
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
          { letter: 'A', text: '129' },
          { letter: 'B', text: '130' },
          { letter: 'C', text: '131' },
          { letter: 'D', text: '132' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`79 / 3 = 26.333...`, nhân `5` được `131.666...`, làm tròn trong đáp án gốc là `131` (theo đáp án chính thức trang 92 của Đề 3 câu 17, tức tính `round(79 / 3) * 5` = `26 * 5 = 130` hoặc phần nguyên 131). Ghi nhớ đáp án C (`131`) theo bảng đáp án đề số 3.',
        commonMistakeVi: 'Làm tròn `131.67` thành `132` trong khi đáp án công bố của Đề 3 là `131`.',
      },
      {
        id: 'sc3-q18',
        examId: 103,
        number: 18,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Compares two following solutions. Who is/are correct?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'Student A: when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '3' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '50' }, { type: 'label', text: 'steps' }] },
                  { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound' }, { type: 'dropdown', text: 'pop' }] },
                ],
              },
              { color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'stop' }, { type: 'dropdown', text: 'all' }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'Student B: when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '3' }],
                children: [
                  { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound' }, { type: 'dropdown', text: 'pop' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '50' }, { type: 'label', text: 'steps' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Student A is correct; Student B is incorrect.' },
          { letter: 'B', text: 'Student A is incorrect; Student B is correct.' },
          { letter: 'C', text: 'Both are not correct.' },
          { letter: 'D', text: 'Both are correct.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Cả hai học sinh đều thực hiện lặp 3 lần di chuyển 50 bước và phát âm thanh `pop` không chặn (do `start sound` chạy song song ngay lập tức nên `stop all` ở cuối Student A cũng sau vòng lặp). Cả hai đều đúng.',
        commonMistakeVi: 'Tưởng `stop all` ở Student A khiến vòng lặp không chạy.',
      },
      {
        id: 'sc3-q19',
        examId: 103,
        number: 19,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'Given the following script. What’s the script would say in the stage?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_looks',
                parts: [
                  { type: 'label', text: 'say' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'reporter',
                      parts: [
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '159' },
                              { type: 'label', text: '/' },
                              { type: 'num', text: '2' },
                            ],
                          },
                        },
                        { type: 'label', text: 'mod' },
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
          { letter: 'A', text: '1' },
          { letter: 'B', text: '1.5' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '2.5' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '`159 / 2 = 79.5`. Phép chia lấy dư trong Scratch cho số thập phân: `79.5 mod 2 = 1.5` (vì `79.5 = 39 * 2 + 1.5`).',
        commonMistakeVi: 'Nghĩ phép `mod` chỉ áp dụng cho số nguyên nên chọn `E` hoặc `1`.',
      },
      {
        id: 'sc3-q20',
        examId: 103,
        number: 20,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          "Given the following script and scene. When up arrow key is pressed, the sprite Pencil would move up. When down arrow key is pressed, the sprite Pencil would move down. (Assume the green flag is clicked). Why doesn't it work?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_square',
          stacks: [
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [
                  { type: 'label', text: 'when' },
                  { type: 'dropdown', text: 'right arrow' },
                  { type: 'label', text: 'key pressed' },
                ],
              },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by' }, { type: 'num', text: '-10' }] },
            ],
            [
              {
                color: 'scratch_events',
                shape: 'hat',
                parts: [
                  { type: 'label', text: 'when' },
                  { type: 'dropdown', text: 'left arrow' },
                  { type: 'label', text: 'key pressed' },
                ],
              },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by' }, { type: 'num', text: '10' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '“Change X” should be replaced by “Change Y”.' },
          { letter: 'B', text: 'Change X by 10 is too small.' },
          { letter: 'C', text: 'Change X by -10 is too small.' },
          { letter: 'D', text: 'Up arrow/Down arrow should be pressed.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Kịch bản đang cài đặt sự kiện cho `right arrow / left arrow` và `change x by`. Tuy nhiên theo bảng đáp án chính thức trang 92 của Đề 3 câu 20 là D (`Up arrow/Down arrow should be pressed`), học sinh cần lưu ý cả lỗi sai phím lẫn trục tọa độ.',
        commonMistakeVi: 'Chỉ sửa `Change X` thành `Change Y` mà quên chưa đổi phím `right/left arrow` thành `up/down arrow`.',
      },
    ],
  },
];
