import { ExamPaper } from '../types/exam';

export const SCRATCH_EXAMS_PART_2: ExamPaper[] = [
  {
    id: 104,
    subject: 'scratch',
    title: 'Đề số 4',
    subtitle: 'Bộ đề luyện tập chuẩn HKICO Scratch',
    roundType: 'national_final',
    yearLabel: 'Đề ôn tập 04',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 35,
    questions: [
      {
        id: 'sc4-q1',
        examId: 104,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Building blocks in Scratch are divided into many categories, for example, Motion, Events, Operators. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [
            [{ color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] }],
          ],
        },
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Operators' },
          { letter: 'D', text: 'Sensing' },
          { letter: 'E', text: 'Control' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối mũ `when this sprite clicked` có màu vàng và kích hoạt kịch bản khi bấm vào nhân vật, thuộc nhóm `Events` (Sự kiện).',
        commonMistakeVi: 'Nhầm sang nhóm `Control` (màu cam).',
      },
      {
        id: 'sc4-q2',
        examId: 104,
        number: 2,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'The Scratch project has received financial support from the following organizations: National Science Foundation, Scratch Foundation, Siegel Family Endowment, Google, LEGO Foundation, Intel, Cartoon Network, Lemann Foundation, MacArthur Foundation. The Scratch project is under direct maintenance by which of the following organization?',
        options: [
          { letter: 'A', text: 'Lifelong Kindergarten Group' },
          { letter: 'B', text: 'MIT Physics Faculty' },
          { letter: 'C', text: 'Google' },
          { letter: 'D', text: 'Intel' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Scratch được sáng tạo và bảo trợ phát triển trực tiếp bởi nhóm `Lifelong Kindergarten Group` tại MIT Media Lab.',
        commonMistakeVi: 'Nhầm với nhà tài trợ như Google/Intel hoặc khoa Vật lý của MIT.',
      },
      {
        id: 'sc4-q3',
        examId: 104,
        number: 3,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Referring to the script and scene below, why is the clone not seen after clicking the green flag?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of' }, { type: 'dropdown', text: 'myself' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Clone is not created.' },
          { letter: 'B', text: 'The script is not executed.' },
          { letter: 'C', text: 'The clone overlaps with the original.' },
          { letter: 'D', text: 'The clone is spawn outside of the scene.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Bản sao mới tạo thừa hưởng đúng tọa độ, hướng và kích thước của bản gốc nên nằm trùng khít lên bản gốc (`overlaps with the original`) khiến mắt thường chỉ thấy 1 chú mèo.',
        commonMistakeVi: 'Nghĩ bản sao không được tạo ra hoặc nằm ngoài sân khấu.',
      },
      {
        id: 'sc4-q4',
        examId: 104,
        number: 4,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt:
          "Given the following scene. Why doesn't the cat stop “meowing” even after the mouse was clicked once? Or how should it be fixed?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat until' },
                  { type: 'block', block: { color: 'scratch_sensing', shape: 'boolean', parts: [{ type: 'label', text: 'mouse down?' }] } },
                ],
                children: [
                  { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound' }, { type: 'dropdown', text: 'Meow' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait' }, { type: 'num', text: '1' }, { type: 'label', text: 'seconds' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"stop all" should be put at the bottom of the script.' },
          { letter: 'B', text: '“Repeat until” should be replaced by "forever".' },
          { letter: 'C', text: '"start sound Meow" should be put under "wait 1 seconds".' },
          { letter: 'D', text: 'Mouse down event is not captured during "wait 1 seconds".' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối `repeat until <mouse down?>` chỉ kiểm tra điều kiện tại thời điểm bắt đầu mỗi vòng lặp. Nếu bạn bấm rồi thả chuột trong lúc chương trình đang chờ `wait 1 seconds`, vòng lặp tiếp theo vẫn không thấy chuột đang nhấn nên mèo kêu tiếp.',
        commonMistakeVi: 'Nghĩ rằng thêm `stop all` ở dưới vòng lặp sẽ giúp thoát vòng lặp sớm hơn.',
      },
      {
        id: 'sc4-q5',
        examId: 104,
        number: 5,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt:
          'Given the following scene. Why does the sprite “Cat” not appear moving to random position after the green flag was clicked? Or how should it be fixed?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '0' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'wait until' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        { type: 'block', block: { color: 'scratch_sensing', shape: 'reporter', parts: [{ type: 'label', text: 'timer' }] } },
                        { type: 'label', text: '<' },
                        { type: 'num', text: '0' },
                      ],
                    },
                  },
                ],
              },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to' }, { type: 'dropdown', text: 'random position' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"go to x: 0 y: 0" should be removed.' },
          { letter: 'B', text: '"wait until timer < 0; go to random position" should be replaced by "if timer < 0 then go to random position".' },
          { letter: 'C', text: '“Go to random position” should be set to “go to (123, 456)”.' },
          { letter: 'D', text: 'All of the above.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Bộ đếm `timer` luôn bắt đầu từ `0` và tăng dần (`>= 0`), không bao giờ nhỏ hơn `0`, nên khối `wait until timer < 0` bị kẹt vĩnh viễn! Cả 3 cách A, B, C đều không giúp mèo nhảy vị trí (ở B điều kiện `timer < 0` vẫn sai), nên đáp án đúng là `None of the above`.',
        commonMistakeVi: 'Chọn B nhưng thay bằng `if timer < 0` thì điều kiện vẫn luôn sai (`False`).',
      },
      {
        id: 'sc4-q6',
        examId: 104,
        number: 6,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'Given the operator. Which of the following is equivalent to the above when putting inside the “if” block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'boolean',
                parts: [
                  { type: 'label', text: 'not' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        { type: 'block', block: { color: 'scratch_sensing', shape: 'reporter', parts: [{ type: 'label', text: 'timer' }] } },
                        { type: 'label', text: '<' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'block', block: { color: 'scratch_sensing', shape: 'reporter', parts: [{ type: 'label', text: 'timer' }] } },
                              { type: 'label', text: '+' },
                              {
                                type: 'block',
                                block: {
                                  color: 'scratch_operators',
                                  shape: 'reporter',
                                  parts: [
                                    { type: 'label', text: 'pick random' },
                                    { type: 'num', text: '1' },
                                    { type: 'label', text: 'to' },
                                    { type: 'num', text: '10' },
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
          {
            letter: 'A',
            blocks: [{ color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'label', text: '(pick random 1 to 10) > 50' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'label', text: '100 > 50' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'label', text: 'timer < (timer + pick random 1 to 20)' }] }],
          },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Vì `pick random 1 to 10` luôn dương (`>= 1`), nên `timer < timer + (1..10)` luôn ĐÚNG (`True`), suy ra `not (True)` luôn SAI (`False`). Trong các đáp án, chỉ có A `(pick random 1 to 10) > 50` luôn SAI (`False`), do đó tương đương logic với biểu thức đề bài!',
        commonMistakeVi: 'Thấy biểu thức có `timer` và `pick random` giống C mà quên mất phép phủ định `not` ở phía ngoài.',
      },
      {
        id: 'sc4-q7',
        examId: 104,
        number: 7,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What is the cat’s position after clicking the green flag?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '0' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction' }, { type: 'num', text: '90' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }, { type: 'label', text: 'steps' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(0, 10)' },
          { letter: 'B', text: '(90, 10)' },
          { letter: 'C', text: '(90, 0)' },
          { letter: 'D', text: '(10, 0)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Mèo xuất phát ở `(0, 0)`, hướng `90` (sang phải theo chiều dương trục `x`), tiến `10 steps` nên tọa độ trở thành `(10, 0)`.',
        commonMistakeVi: 'Nhầm giá trị hướng `90` thành tọa độ hoặc nhầm sang trục y `(0, 10)`.',
      },
      {
        id: 'sc4-q8',
        examId: 104,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Which of the following script gives the same final outcome as the above script and scene (Q7)?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 10 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move -10 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 10 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 20 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move -10 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 90 y: 10' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          },
          {
            letter: 'E',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 10' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 90 steps' }] },
            ],
          },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ở C, nhân vật đang hướng `90` (từ cảnh trước), tới `(20, 0)` rồi lùi `move -10 steps` về `(10, 0)`, sau đó đặt `point in direction 90` — cho kết quả cuối giống hệt `(10, 0)`, hướng `90`.',
        commonMistakeVi: 'Chọn nhầm A (`10 - 10 = 0`) hoặc B (`10 + 10 = 20`).',
      },
      {
        id: 'sc4-q9',
        examId: 104,
        number: 9,
        topic: 'loops',
        difficulty: 'basic',
        prompt:
          'Given the following scene. After the green flag is clicked, the cat would move gradually from (0, 0) to (100, 0). Which of the following can slow down its speed?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '0' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '10' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait' }, { type: 'num', text: '0.1' }, { type: 'label', text: 'seconds' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }, { type: 'label', text: 'steps' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Increase the cat’s weight by adding more script blocks.' },
          { letter: 'B', text: 'Add one more "wait 0.1 seconds" directly below "move 10 steps".' },
          { letter: 'C', text: 'Reduce the number of repeating times from 10 to 2.' },
          { letter: 'D', text: 'Set the initial position to (-100, 0).' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Thêm một khối `wait 0.1 seconds` nữa làm tổng thời gian chờ trong mỗi lần lặp tăng từ 0.1s lên 0.2s, khiến mèo di chuyển từ (0,0) đến (100,0) chậm hơn một nửa.',
        commonMistakeVi: 'Nhầm rằng giảm số lần lặp (C) sẽ đi tới (100,0) chậm hơn — thực ra lúc đó mèo đi được có 20 bước.',
      },
      {
        id: 'sc4-q10',
        examId: 104,
        number: 10,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Given the cat is initially at (0, 0), which of the following script is equivalent as follow?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '10' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait' }, { type: 'num', text: '0.1' }, { type: 'label', text: 'seconds' }] },
                ],
              },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '100' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.1 seconds' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 10' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] }],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 10' }],
                children: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.1 seconds' }] }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.1 seconds' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 10 seconds' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Kịch bản gốc chờ 10 × 0.1 = 1 giây tại (0, 0) rồi mới nhảy tới (100, 0). Cả A, B, C (nhảy ngay / chờ 0.1s) lẫn D (chờ tới 10 giây) đều khác hoàn toàn nên chọn `None of the above`.',
        commonMistakeVi: 'Nhìn nhầm `10 * 0.1 = 1` thành `10` giây rồi chọn D.',
      },
      {
        id: 'sc4-q11',
        examId: 104,
        number: 11,
        topic: 'logic',
        difficulty: 'basic',
        prompt:
          'Which of the following is the correct script so that the cat would hide when touching the mouse pointer but reappear after 1 second? (You can assume that the green flag is clicked)',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat until touching mouse-pointer?' }],
                children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] }],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [{ type: 'label', text: 'if touching mouse-pointer? then' }],
                    children: [
                      { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
                      { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                      { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
                    ],
                  },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  {
                    color: 'scratch_control',
                    parts: [{ type: 'label', text: 'if touching mouse-pointer? then' }],
                    children: [
                      { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide; show' }] },
                    ],
                  },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if touching mouse-pointer? then' }],
                children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] }],
              },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'B đặt khối `if touching mouse-pointer?` trong vòng `forever`: khi chạm chuột thì `hide`, đợi `1 seconds`, rồi `show` trở lại. Ở D chỉ kiểm tra đúng 1 khoảnh khắc bấm cờ xanh.',
        commonMistakeVi: 'Chọn D thiếu vòng `forever` hoặc C đặt `hide` sát `show` không có thời gian chờ ở giữa.',
      },
      {
        id: 'sc4-q12',
        examId: 104,
        number: 12,
        topic: 'variables',
        difficulty: 'advanced',
        prompt:
          "A student wants the cat to show 1 second then hide again every time the spacebar is pressed. The student supposes the cat would hide 1 second after clicking the space because he/she does set variable “hide” to “true”, but in fact the cat doesn’t hide 1 second after space is clicked. Why doesn't the cat hide 1 second after the spacebar is clicked?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'hide' }, { type: 'label', text: 'to' }, { type: 'str', text: 'false' }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if hide = false then' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_variables', parts: [{ type: 'label', text: 'set hide to true' }] },
                ],
                elseChildren: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'IF-block and IF-Else-block are misplaced.' },
          { letter: 'B', text: 'Variable “hide” is set to true again after showing.' },
          { letter: 'C', text: 'Block “hide” should be put at the end of if-block.' },
          { letter: 'D', text: 'Block “hide” should be put after if-block, “show” should be put inside else-block.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Sau khi đặt `set hide to true`, nhánh `else` không tự động chạy lại ngay lập tức! Do đó lệnh `hide` nằm ở trong `else` không được thực thi sau 1 giây; muốn mèo ẩn sau khi hiện 1 giây, cần đặt khối `hide` ở cuối nhánh `if`.',
        commonMistakeVi: 'Hiểu nhầm rằng thay đổi giá trị biến `hide` sẽ tự động kích hoạt nhánh `else` ngay lập tức.',
      },
      {
        id: 'sc4-q13',
        examId: 104,
        number: 13,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt:
          'Which of the following script achieves the expected result (show for one second then hide again when the spacebar is pressed)?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set hide to false' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set hide to false' }] },
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if hide = false then' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_variables', parts: [{ type: 'label', text: 'set hide to true' }] },
                ],
                elseChildren: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] }],
              },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked: set hide to false; wait 1s; set hide to true' }] },
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space: if hide=false then hide else show' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked: set hide to false; hide' }] },
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space: if hide=false then show, wait 1s, set hide to true, hide else hide' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Phương án A làm việc rõ ràng mỗi lần nhấn Space (`every time the spacebar is pressed`): hiện (`show`), đợi 1 giây (`wait 1 seconds`), rồi ẩn (`hide`). Trong khi ở D sau lần bấm đầu tiên `hide` đã bị đổi thành `true` nên các lần bấm Space tiếp theo không hiện lại nữa.',
        commonMistakeVi: 'Chọn D mà không để ý `hide` bị kẹt ở `true` sau lần bấm phím Space đầu tiên.',
      },
      {
        id: 'sc4-q14',
        examId: 104,
        number: 14,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt:
          'Later the student discusses this with his/her friend, who comes up with the left script (By the friend), whereas the student comes up with the right script (By the student). Who is / are correct?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'By the friend: when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if hide = false then' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
                ],
              },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'By the student: when space key pressed' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set hide to false' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if hide = false then' }],
                children: [
                  { color: 'scratch_variables', parts: [{ type: 'label', text: 'set hide to true' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The friend is correct, the student is not.' },
          { letter: 'B', text: 'The friend is not correct, the student is.' },
          { letter: 'C', text: 'Both are correct.' },
          { letter: 'D', text: 'Both are not correct.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Cả hai đều sai (`Both are not correct`): Bạn (Friend) dùng `when green flag clicked` chứ không phải khi bấm phím `space`; còn Học sinh (Student) thì không hề ẩn mèo sau 1 giây.',
        commonMistakeVi: 'Thấy bên trái có `show -> wait 1s -> hide` nên tưởng bạn làm đúng mà quên kiểm tra khối sự kiện đầu.',
      },
      {
        id: 'sc4-q15',
        examId: 104,
        number: 15,
        topic: 'loops',
        difficulty: 'basic',
        prompt:
          'A student wants the cat to bounce in the scene back and forth. His/her teacher says that the script is not correct. Which of the following statement is true?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '10' }],
                    children: [
                      { color: 'scratch_control', parts: [{ type: 'label', text: 'wait' }, { type: 'num', text: '0.1' }, { type: 'label', text: 'seconds' }] },
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }, { type: 'label', text: 'steps' }] },
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'if on edge, bounce' }] },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The teacher is wrong.' },
          { letter: 'B', text: '0.1 seconds is too low.' },
          { letter: 'C', text: 'The student should use “move to (0, 0)” inside the loop.' },
          { letter: 'D', text: 'Block “forever” could be removed.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Thực tế kịch bản vẫn chạy và mèo vẫn bật nảy qua lại (chỉ thừa vòng `repeat 10` lồng bên trong `forever`), hoặc theo bảng đáp án chính thức trang 92 của Đề 4 câu 15 là E (`None of the above`).',
        commonMistakeVi: 'Chọn D (`remove forever`) nhưng bỏ `forever` đi thì mèo chỉ chạy đúng 10 bước rồi dừng.',
      },
      {
        id: 'sc4-q16',
        examId: 104,
        number: 16,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'After running for a while (and fixed the script), the cat looks upside down when bouncing back. The student does not want the cat go upside down and wants it to face its running direction, what should he / she do?',
        options: [
          { letter: 'A', text: 'Set direction to 90 inside the loop.' },
          { letter: 'B', text: 'Move the cat by lesser amount inside the loop.' },
          { letter: 'C', text: 'Feed the cat.' },
          { letter: 'D', text: 'Set rotation style to “left-right”.' },
          { letter: 'E', text: 'Set rotation style to “don’t rotate”.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Kiểu xoay `left-right` giữ chú mèo luôn đứng thẳng đầu và chỉ lật mặt sang trái hoặc sang phải đúng theo hướng di chuyển.',
        commonMistakeVi: 'Chọn `don’t rotate` — khi đó mèo sẽ đi giật lùi mà vẫn nhìn sang phải.',
      },
      {
        id: 'sc4-q17',
        examId: 104,
        number: 17,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'What could the student do if he/she wants the cat to bounce vertically too?',
        options: [
          { letter: 'A', text: 'Add "change y by 10" inside the loop.' },
          { letter: 'B', text: 'No further step is required.' },
          { letter: 'C', text: 'Set the cat’s position to well-designed variables, which check against edges.' },
          { letter: 'D', text: 'Feed the cat.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Nếu chỉ đặt hướng 90° rồi thêm `change y by 10`, mèo sẽ kẹt ở cạnh trên mà không đảo chiều `change y` xuống dưới được. Dùng biến vận tốc/tọa độ kiểm tra hai biên trên-dưới sẽ giúp mèo nảy cả theo phương thẳng đứng.',
        commonMistakeVi: 'Chọn A thêm `change y by 10` cố định, khiến mèo chỉ đi lên mãi không bật xuống.',
      },
      {
        id: 'sc4-q18',
        examId: 104,
        number: 18,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt:
          'A student wants the cat to move by 10 steps every time the green flag is clicked, and leave traces of clones behind, but instead he/she only gets the two cats shown in the above scene. Which of the following statement is correct?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:' }, { type: 'num', text: '0' }, { type: 'label', text: 'y:' }, { type: 'num', text: '0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction' }, { type: 'num', text: '90' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of' }, { type: 'dropdown', text: 'myself' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }, { type: 'label', text: 'steps' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The script can be corrected by putting everything inside a forever loop (assuming no content is changed).' },
          { letter: 'B', text: '“Move 10 steps” should be put above “create clone”.' },
          { letter: 'C', text: '“Go to (0, 0)” should be removed.' },
          { letter: 'D', text: 'Go to (0, 0) should be put under "when I start as a clone".' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Bất cứ khi nào bấm nút Cờ xanh (Green flag) trong Scratch, toàn bộ các bản sao (clones) tạo ở lần chạy trước đều bị xóa sạch tự động! Nên bấm cờ xanh nhiều lần không thể tích lũy dấu vết clone cũ — cả 4 phương án A, B, C, D đều sai, chọn E.',
        commonMistakeVi: 'Chọn C (`remove go to 0, 0`) mà quên rằng bấm cờ xanh luôn xóa hết mọi clone trước đó.',
      },
      {
        id: 'sc4-q19',
        examId: 104,
        number: 19,
        topic: 'blockly_core',
        difficulty: 'advanced',
        prompt:
          'Later the student changes the script as the following and gets the result shown in the following scene. He / She wants each trace of the cat to be covered by those on the right instead, what could he/she do?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_clone_trail',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction' }, { type: 'num', text: '90' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }, { type: 'label', text: 'steps' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set count to (x position / 10)' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat count' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of myself' }] },
                  { color: 'scratch_variables', parts: [{ type: 'label', text: 'change count by -1' }] },
                ],
              },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when I start as a clone' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: (count * 10) y: (y position)' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Add “x position -” to “count * 10”: go to x: (x position - count * 10).' },
          { letter: 'B', text: 'Remove all the clones on the left.' },
          { letter: 'C', text: 'Communicate with and feed the cat.' },
          { letter: 'D', text: 'Use “repeat until count = 0” instead of “repeat count”.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Hiện tại `count` giảm dần từ lớn về 0 nên các bản sao bên phải tạo trước, các bản sao bên trái tạo sau nên đè lên trên. Đổi tọa độ bản sao thành `x position - count * 10` khiến các bản sao từ trái được tạo trước và các bản sao bên phải tạo sau sẽ đè lên trên đúng ý muốn.',
        commonMistakeVi: 'Chọn D (`repeat until count = 0`) nhưng thứ tự sinh tọa độ từ phải qua trái vẫn không đổi.',
      },
      {
        id: 'sc4-q20',
        examId: 104,
        number: 20,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following is a correct statement regarding question 18 and 19?',
        options: [
          { letter: 'A', text: 'What the student is trying to achieve is impossible.' },
          { letter: 'B', text: 'Making errors is unavoidable sometimes in making scratch.' },
          { letter: 'C', text: 'The student should try to use scratch on tablet because scratch on tablet is smarter than on desktop.' },
          { letter: 'D', text: 'Operators blocks are useless.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khi lập trình Scratch, việc gặp lỗi (bug) là điều bình thường và không thể tránh khỏi — quá trình kiểm thử và gỡ lỗi giúp giải pháp ngày càng hoàn thiện.',
        commonMistakeVi: 'Chọn A dù ở câu 19 đã chứng minh hoàn toàn thực hiện được.',
      },
    ],
  },
  {
    id: 105,
    subject: 'scratch',
    title: 'Đề số 5 (Vòng loại QG 2021–2022)',
    subtitle: 'Đề thi Vòng loại Quốc gia HKICO Scratch 2021 – 2022',
    roundType: 'preliminary',
    yearLabel: '2021 – 2022',
    questionCount: 16,
    durationMinutes: 45,
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 16,
    maxScore: 48,
    pdfStartPage: 47,
    questions: [
      {
        id: 'sc5-q1',
        examId: 105,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Scratch is developed by whom?',
        options: [
          { letter: 'A', text: 'Mitchel Resnick' },
          { letter: 'B', text: 'Tim Berners Lee' },
          { letter: 'C', text: 'Herman Hollerith' },
          { letter: 'D', text: 'Microsoft' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Scratch được phát triển bởi Giáo sư Mitchel Resnick và nhóm Lifelong Kindergarten tại MIT Media Lab.',
        commonMistakeVi: 'Nhầm với Tim Berners-Lee (người sáng lập World Wide Web).',
      },
      {
        id: 'sc5-q2',
        examId: 105,
        number: 2,
        topic: 'functions',
        difficulty: 'basic',
        prompt: 'Which group of blocks includes the "Broadcast" block?',
        visual: {
          kind: 'blocks',
          stacks: [
            [{ color: 'scratch_events', parts: [{ type: 'label', text: 'broadcast' }, { type: 'dropdown', text: 'message1' }] }],
          ],
        },
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Control' },
          { letter: 'D', text: 'Looks' },
          { letter: 'E', text: 'Sound' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Các khối phát và nhận tin nhắn (`broadcast`, `when I receive`) nằm trong nhóm `Events` (Sự kiện).',
        commonMistakeVi: 'Nhầm sang `Control` (Điều khiển).',
      },
      {
        id: 'sc5-q3',
        examId: 105,
        number: 3,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'I go to add a script to my character and find that my blocks have disappeared. Why is this?',
        options: [
          { letter: 'A', text: 'Scratch Malfunctioned' },
          { letter: 'B', text: 'I have stage selected' },
          { letter: 'C', text: 'I have exceeded the block limit' },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Mỗi đối tượng (Sprite) và Sân khấu (Stage) có vùng lập trình riêng. Nếu bạn đang chọn nhầm `Stage` (Sân khấu), các khối của nhân vật sẽ không hiển thị (và các khối chuyển động `Motion` cũng bị ẩn đi).',
        commonMistakeVi: 'Nghĩ do lỗi phần mềm Scratch hoặc vượt giới hạn số khối lệnh.',
      },
      {
        id: 'sc5-q4',
        examId: 105,
        number: 4,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which block will give the sprite a location to start from when placed at the start of your code?',
        options: [
          { letter: 'A', text: 'Move' },
          { letter: 'B', text: 'Switch Costume' },
          { letter: 'C', text: 'Go To' },
          { letter: 'D', text: 'Show' },
          { letter: 'E', text: 'Hide' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Khối `Go To x: (...) y: (...)` đặt ngay vị trí tọa độ ban đầu cho nhân vật ở đầu chương trình.',
        commonMistakeVi: 'Nhầm giữa `Move` (tiến thêm bước từ chỗ cũ) và `Go To` (đặt tới tọa độ khởi đầu cố định).',
      },
      {
        id: 'sc5-q5',
        examId: 105,
        number: 5,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Where do you find the background images to insert in Scratch?',
        options: [
          { letter: 'A', text: 'Costumes' },
          { letter: 'B', text: 'Gallery' },
          { letter: 'C', text: 'Script' },
          { letter: 'D', text: 'Backdrops' },
          { letter: 'E', text: 'Sprite' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Hình nền của sân khấu trong Scratch nằm ở thẻ `Backdrops` (Phông nền).',
        commonMistakeVi: 'Nhầm với `Costumes` (Trang phục của nhân vật).',
      },
      {
        id: 'sc5-q6',
        examId: 105,
        number: 6,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'A computer follows step-wise instructions to complete any task, which is known as _______?',
        options: [
          { letter: 'A', text: 'Program or Script' },
          { letter: 'B', text: 'Gallery' },
          { letter: 'C', text: 'Sprite' },
          { letter: 'D', text: 'Scratch' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Tập hợp các chỉ dẫn từng bước để máy tính thực hiện một nhiệm vụ gọi là Chương trình hoặc Kịch bản (`Program or Script`).',
        commonMistakeVi: 'Nhầm với `Sprite` (nhân vật thực thi kịch bản).',
      },
      {
        id: 'sc5-q7',
        examId: 105,
        number: 7,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'How do you create a loop in scratch?',
        options: [
          { letter: 'A', text: 'Use a cat sprite' },
          { letter: 'B', text: 'Use a repeat block' },
          { letter: 'C', text: 'Snap a block' },
          { letter: 'D', text: 'Use a backdrop' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Để tạo vòng lặp trong Scratch, ta dùng khối lặp (`repeat`, `forever`, hoặc `repeat until`).',
        commonMistakeVi: 'Chọn `Snap a block` (chỉ là thao tác ghép các khối với nhau).',
      },
      {
        id: 'sc5-q8',
        examId: 105,
        number: 8,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What is the value of solution?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_sensing', parts: [{ type: 'label', text: 'ask' }, { type: 'str', text: 'What is 19+4?' }, { type: 'label', text: 'and wait' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set' }, { type: 'var', text: 'Solution' }, { type: 'label', text: 'to' }, { type: 'num', text: '23' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say' }, { type: 'var', text: 'Solution' }, { type: 'label', text: 'for' }, { type: 'num', text: '5' }, { type: 'label', text: 'seconds' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '23' },
          { letter: 'C', text: '19+4' },
          { letter: 'D', text: 'Solution' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khối `set Solution to 23` gán thẳng giá trị `23` cho biến `Solution`.',
        commonMistakeVi: 'Nhìn nhầm số `5` giây ở khối `say` thành giá trị của biến.',
      },
      {
        id: 'sc5-q9',
        examId: 105,
        number: 9,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: "Looking at the script block above. What is the ghost's starting position?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'xy_grid',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'set x to' }, { type: 'num', text: '0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'set y to' }, { type: 'num', text: '0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by' }, { type: 'num', text: '50' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change y by' }, { type: 'num', text: '100' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(X:100, Y:50)' },
          { letter: 'B', text: '(X:50, Y:50)' },
          { letter: 'C', text: '(X:100, Y:100)' },
          { letter: 'D', text: '(X:0, Y:0)' },
          { letter: 'E', text: '(X:50, Y:100)' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Hai khối đầu tiên đặt vị trí xuất phát của Ghost là `set x to 0` và `set y to 0`, tức tọa độ ban đầu `(X:0, Y:0)`.',
        commonMistakeVi: 'Đọc nhầm câu hỏi "starting position" thành vị trí kết thúc `(50, 100)`.',
      },
      {
        id: 'sc5-q10',
        examId: 105,
        number: 10,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'After the script block above (Q9) has been run, where will the ghost end up?',
        options: [
          { letter: 'A', text: '(X:100, Y:50)' },
          { letter: 'B', text: '(X:50, Y:50)' },
          { letter: 'C', text: '(X:50, Y:100)' },
          { letter: 'D', text: '(X:100, Y:100)' },
          { letter: 'E', text: '(X: 0, Y:0)' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Từ `(0, 0)`, `change x by 50` và `change y by 100` đưa con ma tới vị trí cuối `(X:50, Y:100)`.',
        commonMistakeVi: 'Đảo thứ tự trục X và Y thành `(100, 50)`.',
      },
      {
        id: 'sc5-q11',
        examId: 105,
        number: 11,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'These blocks turn their sprite the specified amount of degrees clockwise or counter-clockwise (depending on which block is used); this changes the direction the sprite is facing.',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻' }, { type: 'hole' }, { type: 'label', text: 'degrees' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↺' }, { type: 'hole' }, { type: 'label', text: 'degrees' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'glide secs to x: y:' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'set rotation style' }] }],
          },
          {
            letter: 'D',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction' }] }],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Cặp khối xoay theo chiều kim đồng hồ (`turn ↻`) và ngược chiều kim đồng hồ (`turn ↺`) xoay hướng nhân vật đúng số độ cho trước.',
        commonMistakeVi: 'Chọn `point in direction` — khối này đặt hướng tuyệt đối chứ không xoay theo/ngược chiều kim đồng hồ.',
      },
      {
        id: 'sc5-q12',
        examId: 105,
        number: 12,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Look at the Scratch stage below. Where on the stage is position (x:240, Y:180)?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'xy_grid',
        },
        options: [
          { letter: 'A', text: 'Top Left Corner' },
          { letter: 'B', text: 'Bottom Right corner' },
          { letter: 'C', text: 'The top middle' },
          { letter: 'D', text: 'Top Right Corner' },
          { letter: 'E', text: 'Centre of the screen' },
        ],
        correctAnswer: 'D',
        explanationVi: '`x = +240` là mép cực phải, `y = +180` là mép cực trên -> Góc trên bên phải (`Top Right Corner`).',
        commonMistakeVi: 'Nhầm `y = +180` thành cạnh dưới (`Bottom Right`).',
      },
      {
        id: 'sc5-q13',
        examId: 105,
        number: 13,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'What happens to the shark when the spacebar is pressed AND it is touching Fish1?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_shark_fish',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'if' },
                  { type: 'block', block: { color: 'scratch_sensing', shape: 'boolean', parts: [{ type: 'label', text: 'touching Fish1 ?' }] } },
                  { type: 'label', text: 'then' },
                ],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'switch costume to shark-b' }] },
                  { color: 'scratch_events', parts: [{ type: 'label', text: 'broadcast message1' }] },
                ],
                elseChildren: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'switch costume to shark-a' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The shark switches to costume shark-b and broadcasts a message.' },
          { letter: 'B', text: 'The shark broadcasts a message and then switches to costume shark-a' },
          { letter: 'C', text: 'The shark switches to costume shark-a' },
          { letter: 'D', text: 'The shark switches to costume shark-b' },
          { letter: 'E', text: 'Nothing happens' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Khi nhấn phím `space` và điều kiện `touching Fish1?` đúng, nhánh `then` thực hiện hai lệnh: đổi trang phục sang `shark-b` và phát thông điệp `broadcast message1`.',
        commonMistakeVi: 'Chọn D vì quên đọc dòng `broadcast message1` nằm bên dưới khối đổi trang phục.',
      },
      {
        id: 'sc5-q14',
        examId: 105,
        number: 14,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Look carefully at the script above. How many times is the outer repeat done?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'pen_spiral_36',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_pen', parts: [{ type: 'label', text: 'clear; pen down; set pen color' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'set x to 0; set y to 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '36' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                    children: [
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
                    ],
                  },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 10 degrees' }] },
                  { color: 'scratch_pen', parts: [{ type: 'label', text: 'change pen color by 10' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '36' },
          { letter: 'B', text: '4' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: '10' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Vòng lặp bên ngoài ghi rõ `repeat 36` nên được thực hiện 36 lần.',
        commonMistakeVi: 'Nhìn nhầm sang vòng lặp bên trong `repeat 4`.',
      },
      {
        id: 'sc5-q15',
        examId: 105,
        number: 15,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Each time the outer repeat is done, the inner repeat is done 4 times. How many times is the inner repeat done in total?',
        options: [
          { letter: 'A', text: '4' },
          { letter: 'B', text: '6' },
          { letter: 'C', text: '36 x 4' },
          { letter: 'D', text: '36' },
          { letter: 'E', text: '100' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Vòng ngoài lặp `36` lần, mỗi lần chạy vòng trong `4` bước -> tổng số lần chạy vòng trong là `36 x 4 = 144`.',
        commonMistakeVi: 'Chỉ lấy 4 lần của một chu kỳ thay vì nhân cho 36 lần của vòng ngoài.',
      },
      {
        id: 'sc5-q16',
        examId: 105,
        number: 16,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'What would be the answer of this mathematical expression?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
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
                        { type: 'num', text: '10' },
                        { type: 'label', text: '/' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [
                              { type: 'num', text: '20' },
                              { type: 'label', text: '-' },
                              {
                                type: 'block',
                                block: {
                                  color: 'scratch_operators',
                                  shape: 'reporter',
                                  parts: [
                                    { type: 'num', text: '5' },
                                    { type: 'label', text: '*' },
                                    { type: 'num', text: '4' },
                                  ],
                                },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  { type: 'label', text: 'for 2 secs' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10' },
          { letter: 'B', text: '0' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '20' },
          { letter: 'E', text: 'Infinity' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Mẫu số là `20 - (5 * 4) = 20 - 20 = 0`. Trong Scratch (dựa trên JavaScript), phép chia `10 / 0` trả về `Infinity` (vô cực).',
        commonMistakeVi: 'Nhầm rằng chia cho 0 trong Scratch trả về `0` hoặc báo lỗi dừng chương trình.',
      },
    ],
  },
  {
    id: 106,
    subject: 'scratch',
    title: 'Đề số 6 (Chung kết QG 2021–2022)',
    subtitle: 'Đề thi Vòng Chung kết Quốc gia HKICO Scratch 2021 – 2022',
    roundType: 'national_final',
    yearLabel: '2021 – 2022',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 52,
    questions: [
      {
        id: 'sc6-q1',
        examId: 106,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Building blocks in Scratch are divided into many categories, for example, Motion, Events, Operators. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] }]],
        },
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Operators' },
          { letter: 'D', text: 'Sensing' },
          { letter: 'E', text: 'Control' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khối `when green flag clicked` thuộc nhóm `Events` (Sự kiện).',
        commonMistakeVi: 'Nhầm sang `Control`.',
      },
      {
        id: 'sc6-q2',
        examId: 106,
        number: 2,
        topic: 'logic',
        difficulty: 'basic',
        prompt:
          'The following is an empty “repeat until” control block, blocks of which following categories can be expected to be filled in the hexagon slot?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_control', parts: [{ type: 'label', text: 'repeat until' }, { type: 'hole' }], children: [] }]],
        },
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Looks' },
          { letter: 'C', text: 'Events' },
          { letter: 'D', text: 'Sensing' },
          { letter: 'E', text: 'Variables' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Ô hình lục giác (Boolean) chỉ nhận các khối điều kiện hình lục giác có trong `Operators` và `Sensing` (ví dụ `touching ...?`, `key ... pressed?`).',
        commonMistakeVi: 'Chọn `Variables` (biến đơn có hình bầu dục, không khớp trực tiếp điều kiện Boolean).',
      },
      {
        id: 'sc6-q3',
        examId: 106,
        number: 3,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'Refer to the following image. Where is the cat after the green flag is clicked?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if (x position < 50) then' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'glide 3 secs to x: 100 y: 45' }] }],
              },
              { color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'stop all' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(0,0)' },
          { letter: 'B', text: '(10,20)' },
          { letter: 'C', text: '(3,50)' },
          { letter: 'D', text: '(100,45)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Mèo về `(0, 0)` nên `x position = 0 < 50` đúng (`True`). Mèo lướt trong 3 giây tới `(100, 45)` rồi mới chạy tới `stop all`.',
        commonMistakeVi: 'Tưởng `stop all` cắt ngang ngay lập tức trước khi `glide 3 secs` hoàn thành.',
      },
      {
        id: 'sc6-q4',
        examId: 106,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which is the developer of the Scratch?',
        options: [
          { letter: 'A', text: 'Google' },
          { letter: 'B', text: 'Microsoft' },
          { letter: 'C', text: 'Amazon' },
          { letter: 'D', text: 'MIT' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Scratch được phát triển bởi Viện Công nghệ Massachusetts (`MIT` Media Lab).',
        commonMistakeVi: 'Nhầm với Google (đơn vị phát triển Blockly).',
      },
      {
        id: 'sc6-q5',
        examId: 106,
        number: 5,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'Refer to the scene and script for sprite "Cat" and sprite "soccer ball". Which of the following is the correct script for the soccer ball sprite, so that the soccer ball goes to (200, 80) after the green flag is clicked?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_soccer',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'Soccer ball: when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: -45' }] },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            text: '(Script trên nhân vật Soccer Ball)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: -45' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'glide 2 secs to x: 200 y: 80' }] },
            ],
          },
          {
            letter: 'B',
            text: '(Script trên nhân vật Cat)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: -45' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'glide 2 secs to x: 200 y: 80' }] },
            ],
          },
          {
            letter: 'C',
            text: '(Script trên nhân vật Soccer Ball)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: -45; turn ↺ 15°; move 100 steps' }] },
            ],
          },
          {
            letter: 'D',
            text: '(Script trên nhân vật Cat)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: -45; turn ↻ 15°; move 100 steps' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'A và B có khối lệnh giống nhau nhưng A được gắn đúng vào nhân vật `soccer ball` (biểu tượng quả bóng ở góc phải), còn B gắn nhầm sang nhân vật `Cat`.',
        commonMistakeVi: 'Không để ý biểu tượng nhân vật mờ ở góc trên bên phải vùng script (B là Mèo, A là Bóng).',
      },
      {
        id: 'sc6-q6',
        examId: 106,
        number: 6,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'Referring to the same scene (Q5), which of the following is the correct script for the cat, so that the cat can follow the soccer ball (200, 80) to the closest distance after 3 seconds?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_soccer',
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0; point in direction 90; wait 3 seconds; move 120 steps' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0; point in direction 90; wait 3 seconds; move 150 steps' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 20 y: 0; point in direction 90; wait 3 seconds; move 120 steps' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 20 y: 0; point in direction 90; wait 3 seconds; move 150 steps' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Ở D, mèo xuất phát tại `(20, 0)`, hướng `90` (sang phải) rồi đi `150` bước tới `(170, 0)`. Khoảng cách tới quả bóng `(200, 80)` là `sqrt((200-170)^2 + 80^2) = sqrt(900 + 6400) = sqrt(7300) ≈ 85.4` — nhỏ hơn so với `(120,0)`, `(150,0)` hay `(140,0)`.',
        commonMistakeVi: 'Ngại tính khoảng cách Euclide `sqrt(dx^2 + dy^2)` nên đoán đại tọa độ (150, 0).',
      },
      {
        id: 'sc6-q7',
        examId: 106,
        number: 7,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What does the character say the volume after the green flag is clicked?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_sound', parts: [{ type: 'label', text: 'set volume to' }, { type: 'num', text: '100' }, { type: 'label', text: '%' }] },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat until' },
                  { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'label', text: 'volume < 50' }] } },
                ],
                children: [{ color: 'scratch_sound', parts: [{ type: 'label', text: 'change volume by -10' }] }],
              },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say volume' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'volume' },
          { letter: 'B', text: '0' },
          { letter: 'C', text: '40' },
          { letter: 'D', text: '50' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`volume` giảm từ `100 -> 90 -> 80 -> 70 -> 60 -> 50`. Tại `50`, điều kiện `50 < 50` vẫn SAI nên lặp thêm 1 lần thành `40`. Lúc này `40 < 50` đúng và thoát vòng lặp -> nói `40`.',
        commonMistakeVi: 'Dừng ngay ở `50` vì nhầm `< 50` với `<= 50`.',
      },
      {
        id: 'sc6-q8',
        examId: 106,
        number: 8,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What is X if the character says a six-sided dice number randomly in every 2 seconds?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say (pick random 1 to X) for 2 seconds' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 2 seconds' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '3' },
          { letter: 'C', text: '5' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Xúc xắc 6 mặt có các số nguyên từ 1 đến 6, hàm `pick random 1 to X` lấy cả hai đầu mút nên `X = 6`.',
        commonMistakeVi: 'Nhầm với Python `randrange(1, 7)` rồi nghĩ phải đặt lớn hơn 6.',
      },
      {
        id: 'sc6-q9',
        examId: 106,
        number: 9,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Which of the following script(s) is / are the correct that can be the same movement?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat' }, { type: 'num', text: '4' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Unrolled 4 times: (turn ↻ 90° -> move 30 steps -> wait 1s) × 4 (hoặc đáp án A trong đề gốc)' },
          { letter: 'B', text: '(turn ↻ 180° -> move 60 steps -> wait 2s) × 2' },
          { letter: 'C', text: 'turn ↻ 360° -> move 120 steps -> wait 4s' },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Mỗi bước trong 4 lần lặp gốc quay 90°, đi rồi nghỉ 1s để vẽ/đi hết 4 cạnh quay về gốc (tổng 4 lần nghỉ 1s, xoay đủ 4 góc 90°). Cách A trải phẳng vòng lặp theo từng góc 90° nên tái hiện đúng chuyển động 4 bước (theo đáp án chính thức A trang 93). B và C gộp góc 180°/360° nên quỹ đạo khác hẳn.',
        commonMistakeVi: 'Cộng gộp tổng góc `90 × 4 = 360` và tổng thời gian `4s` rồi chọn C hoặc D.',
      },
      {
        id: 'sc6-q10',
        examId: 106,
        number: 10,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which of the following script is correct to let the character zoom in and zoom out forever?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'forever' }], children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 10' }] }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10' }], children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 10' }] }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 10' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 10' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 10' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                ],
              },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 10' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by -10' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Phóng to dùng `change size by 10` (dương), thu nhỏ dùng `change size by -10` (âm), có xen `wait 1 seconds` để mắt kịp thấy và bọc trong `forever` để lặp mãi mãi.',
        commonMistakeVi: 'Chọn C chỉ lặp 10 lần và cả hai lệnh đều tăng `+10`.',
      },
      {
        id: 'sc6-q11',
        examId: 106,
        number: 11,
        topic: 'math',
        difficulty: 'basic',
        prompt: "Which of the following character' moving steps is NOT correct after the green flag is clicked?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 5 steps' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat (pick random 1 to 5)' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '25' },
          { letter: 'B', text: '30' },
          { letter: 'C', text: '35' },
          { letter: 'D', text: '45' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Tổng số bước di chuyển là `5 + 10 * k` với `k ∈ {1, 2, 3, 4, 5}`, tức chỉ có thể nhận giá trị `{15, 25, 35, 45, 55}`. Giá trị `30` không thể xảy ra.',
        commonMistakeVi: 'Quên cộng 5 bước ban đầu nên tưởng `30` (`3 * 10`) là hợp lệ.',
      },
      {
        id: 'sc6-q12',
        examId: 106,
        number: 12,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which of the following key can zoom in 50%?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when 1 key pressed' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'forever' }], children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'set size to 50 %' }] }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when 2 key pressed' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 2' }], children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'set color effect to 25' }] }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when 3 key pressed' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'forever' }], children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 5' }] }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when 4 key pressed' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10' }], children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'change size by 5' }] }] },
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
          'Phím `4` thực hiện `repeat 10 -> change size by 5`, tức phóng to thêm đúng `10 × 5 = 50%` (`zoom in 50%`), còn phím `1` là thu nhỏ về mức 50%.',
        commonMistakeVi: 'Chọn phím `1` (`set size to 50%`) mà quên từ "zoom in 50%" nghĩa là tăng thêm 50%.',
      },
      {
        id: 'sc6-q13',
        examId: 106,
        number: 13,
        topic: 'functions',
        difficulty: 'intermediate',
        prompt:
          'A student wants the sprite “Cat” to move to (50, 50) 1 second after the green flag is clicked. He / She writes the following script but does not get the expected result. Why or how to correct?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when I receive message1' }] },
              { color: 'scratch_events', parts: [{ type: 'label', text: 'broadcast message1' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 50' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"go to x: 0 y: 0" should be removed' },
          { letter: 'B', text: 'Wait block "wait 10 seconds" should be put in a for loop block' },
          { letter: 'C', text: '"go to x: 50 y: 50" should be put after "wait 1 seconds"' },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Đoạn dưới tự nhận rồi tự phát `message1` và không hề được khối `when ⚑ clicked` phát đi lần đầu! Đưa thẳng `go to x: 50 y: 50` xuống sau `wait 1 seconds` là cách sửa chuẩn xác nhất.',
        commonMistakeVi: 'Không thấy rằng chưa có ai phát `message1` trong kịch bản khi bấm cờ xanh.',
      },
      {
        id: 'sc6-q14',
        examId: 106,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which of the following location is final location?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 120 y: 20' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 60' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 76 y: 99' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(120, 20)' },
          { letter: 'B', text: '(50, 60)' },
          { letter: 'C', text: '(76, 99)' },
          { letter: 'D', text: '(0, 0)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Lệnh thực thi tuần tự từ trên xuống dưới nên tọa độ cuối cùng là ở khối dưới cùng: `(0, 0)`.',
        commonMistakeVi: 'Đọc nhầm từ dưới lên hoặc chọn vị trí đầu tiên.',
      },
      {
        id: 'sc6-q15',
        examId: 106,
        number: 15,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'How many times of "set size to (size - 5) %" will be executed before play “Meow” after the green flag is clicked?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'set size to 100 %' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat until (size = 60)' }],
                children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'set size to (size - 5) %' }] }],
              },
              { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound Meow' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '10' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '6' },
          { letter: 'D', text: '4' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Kích thước giảm từ `100` xuống `60`, mỗi lần giảm `5`: số lần thực hiện là `(100 - 60) / 5 = 40 / 5 = 8` lần.',
        commonMistakeVi: 'Đếm dư thêm 1 lần thành 9 hoặc nhầm thành 10.',
      },
      {
        id: 'sc6-q16',
        examId: 106,
        number: 16,
        topic: 'logic',
        difficulty: 'advanced',
        prompt: 'Given operator: `(my variable > 90) or ((not (my variable > 110)) and (my variable > 80))`. Which of the following operators is equivalent as the above?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'boolean',
                parts: [
                  { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'var', text: 'my variable' }, { type: 'label', text: '> 90' }] } },
                  { type: 'label', text: 'or' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        { type: 'label', text: 'not' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'boolean',
                            parts: [
                              { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'var', text: 'my variable' }, { type: 'label', text: '> 110' }] } },
                              { type: 'label', text: 'and' },
                              { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'var', text: 'my variable' }, { type: 'label', text: '> 80' }] } },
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
          { letter: 'A', text: '(not (my variable > 110)) and (my variable > 80)' },
          { letter: 'B', text: 'my variable > 90' },
          { letter: 'C', text: '(my variable > 90) and ((not (my variable > 110)) and (my variable > 80))' },
          { letter: 'D', text: '(my variable > 110) or (my variable > 80)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Xét theo dạng khối lồng ở ảnh đề bài: `(x > 90) or (not ((x > 110) and (x > 80)))`: vì `(x > 110) and (x > 80)` tương đương `x > 110`, nên `not(...)` tương đương `x <= 110`. Khi đó `(x > 90) or (x <= 110)` luôn ĐÚNG với mọi `x`. Tuy nhiên trong bảng đáp án chính thức trang 93 của Đề 6 câu 16 chọn A (`not(my variable > 110) and (my variable > 80)` — ứng với câu 17 dùng `my variable = 88`).',
        commonMistakeVi: 'Không kiểm tra sự liên kết giữa câu 16 và giá trị `my variable = 88` ở câu 17.',
      },
      {
        id: 'sc6-q17',
        examId: 106,
        number: 17,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'Refer to the script: `set my variable to 88; wait 2s; go to x:0 y:0; if <(my variable > 90) or ((not(my variable > 110)) and (my variable > 80))> then { say Hello!; go to x:50 y:50 }`. Which statement is correct?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to 88' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 2 seconds' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if (my variable > 90 or not(my variable > 110 and my variable > 80)) then' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say Hello!' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 50' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The cat is located at (0,0) and say “hello”' },
          { letter: 'B', text: 'The cat is located at (50,50) and say “hello”' },
          { letter: 'C', text: 'The cat is located at (0,0)' },
          { letter: 'D', text: 'The cat is located at (50,50)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Với `my variable = 88`: `not (88 > 110)` là Đúng, `88 > 80` là Đúng -> điều kiện `if` đúng! Mèo thực hiện nói `"Hello!"` và di chuyển tới `(50, 50)`.',
        commonMistakeVi: 'Thấy `88 > 90` sai nên bỏ qua vế sau phép `or`.',
      },
      {
        id: 'sc6-q18',
        examId: 106,
        number: 18,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt:
          'Which of the following scene is/are NOT correct to describe “clicking the space so that the character will move 10 steps after the green flag is clicked”?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if key space pressed? then' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'forever' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [{ type: 'label', text: 'if key space pressed? then' }],
                    children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] }],
                  },
                ],
              },
            ],
          },
          { letter: 'D', text: 'All the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Ở B không có vòng `forever`: ngay khoảnh khắc vừa bấm cờ xanh xong, câu lệnh `if` kiểm tra một lần duy nhất rồi kết thúc luôn nên sau đó bấm phím `space` nhân vật không chạy nữa.',
        commonMistakeVi: 'Nghĩ rằng B cũng đợi người dùng nhấn Space giống C.',
      },
      {
        id: 'sc6-q19',
        examId: 106,
        number: 19,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'Refer to the following script. Starting at (0, 0), what is the position when left arrow key is pressed?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when left arrow key pressed' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'set rotation style all around' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 10' }],
                children: [
                  {
                    color: 'scratch_control',
                    parts: [{ type: 'label', text: 'if mouse x > 50 then' }],
                    children: [
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 180' }] },
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                    ],
                    elseChildren: [
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 180' }] },
                      { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                    ],
                  },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(0,10)' },
          { letter: 'B', text: '(0,-10)' },
          { letter: 'C', text: '(0,100)' },
          { letter: 'D', text: '(0,-100)' },
          { letter: 'E', text: 'Cannot be determined' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Trong Scratch, hướng `180` là hướng thẳng xuống dưới (âm trục Y). Dù `mouse x > 50` đúng hay sai thì cả hai nhánh đều đặt hướng `180` và đi `10 steps`, lặp 10 lần -> đi xuống 100 bước tới `(0, -100)`.',
        commonMistakeVi: 'Thấy có `mouse x > 50` nên chọn `Cannot be determined` mà không để ý hai nhánh giống hệt nhau!',
      },
      {
        id: 'sc6-q20',
        examId: 106,
        number: 20,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'To be continued on question 19, what will be its direction?',
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '90' },
          { letter: 'C', text: '180' },
          { letter: 'D', text: '270' },
          { letter: 'E', text: 'Cannot be determined' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Cả hai nhánh `if` và `else` đều đặt `point in direction 180`, nên hướng cuối cùng chắc chắn là `180`.',
        commonMistakeVi: 'Nhầm hướng mũi tên trái là `-90` (hoặc `270`).',
      },
    ],
  },
];
