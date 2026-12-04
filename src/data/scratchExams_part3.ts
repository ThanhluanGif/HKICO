import { ExamPaper } from '../types/exam';

export const SCRATCH_EXAMS_PART_3: ExamPaper[] = [
  {
    id: 107,
    subject: 'scratch',
    title: 'Đề số 7 (Vòng loại QG 2020–2021)',
    subtitle: 'Đề thi Vòng loại Quốc gia HKICO Scratch 2020 – 2021',
    roundType: 'preliminary',
    yearLabel: '2020 – 2021',
    questionCount: 20,
    durationMinutes: 45,
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 60,
    pdfStartPage: 62,
    questions: [
      {
        id: 'sc7-q1',
        examId: 107,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Building blocks in Scratch includes many categories, for example, Motion, Looks, Sound, Events. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_control', parts: [{ type: 'label', text: 'forever' }], children: [] }]],
        },
        options: [
          { letter: 'A', text: 'Motions' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Operators' },
          { letter: 'D', text: 'Sensing' },
          { letter: 'E', text: 'Control' },
        ],
        correctAnswer: 'E',
        explanationVi: 'Khối vòng lặp vô hạn `forever` thuộc nhóm `Control` (Điều khiển).',
        commonMistakeVi: 'Nhầm sang `Events` (màu vàng nhạt).',
      },
      {
        id: 'sc7-q2',
        examId: 107,
        number: 2,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'Referring to the script and scene below. The Scratch Cat should do a flip when the space key is pressed. But when the space key is pressed, nothing happens! How do we fix the program?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 90 degrees' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The program needs a "when green flag clicked" to start.' },
          { letter: 'B', text: '"wait 0.1 seconds" should be put after each "turn ↻ 90 degrees" so there is a tiny pause in each move.' },
          { letter: 'C', text: '"turn ↻ 90 degrees" should be put in the loop.' },
          { letter: 'D', text: 'All of the above.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          '4 lệnh `turn ↻ 90 degrees` nối tiếp nhau thực thi quá nhanh trong 1 khung hình (tổng 360° về đúng góc cũ) nên mắt người không kịp nhìn thấy chuyển động xoay! Thêm `wait 0.1 seconds` sau mỗi lần xoay sẽ giúp thấy rõ từng bước lật.',
        commonMistakeVi: 'Nghĩ do thiếu sự kiện cờ xanh (A) dù đã có `when space key pressed`.',
      },
      {
        id: 'sc7-q3',
        examId: 107,
        number: 3,
        topic: 'loops',
        difficulty: 'basic',
        prompt:
          'In this project, when the green flag is clicked, the Scratch Cat should say "Meow, meow, meow!" in a speech bubble and as a sound. But the speech bubble happens before the sound -- and the Scratch Cat only makes one "Meow" sound! How to fix it?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Meow, meow, meow!" for 2 seconds' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 3' }], children: [] },
              { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound meow' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"start sound meow" should be put in the loop "repeat 3".' },
          { letter: 'B', text: '"start sound meow" should be put in the front of loop "repeat 3".' },
          { letter: 'C', text: '"start sound meow" should be put after the loop "repeat 3".' },
          { letter: 'D', text: '"repeat 3" should be removed.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Hiện tại khối `start sound meow` bị đặt bên ngoài dưới vòng `repeat 3` (bên trong vòng lặp bị trống!). Đưa `start sound meow` vào trong `repeat 3` để phát tiếng kêu 3 lần.',
        commonMistakeVi: 'Nhìn nhầm tưởng `start sound meow` đã nằm trong vòng lặp.',
      },
      {
        id: 'sc7-q4',
        examId: 107,
        number: 4,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'Given the operator. What’s the result of variable “n” when the green flag is clicked?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set n to 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 2' }],
                children: [{ color: 'scratch_variables', parts: [{ type: 'label', text: 'change n by 1' }] }],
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
        explanationVi: '`n` bắt đầu bằng `0`, lặp 2 lần cộng thêm `1`: `0 + 1 + 1 = 2`.',
        commonMistakeVi: 'Chọn 1 vì nghĩ chỉ cộng một lần.',
      },
      {
        id: 'sc7-q5',
        examId: 107,
        number: 5,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'What is the cat’s position after clicking the green flag?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 30' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 20 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(0, 20)' },
          { letter: 'B', text: '(90, 30)' },
          { letter: 'C', text: '(20, 30)' },
          { letter: 'D', text: '(90, 20)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Mèo mặc định hướng `90` (sang phải). Bắt đầu từ `(0, 30)`, `move 20 steps` đưa mèo tới `(20, 30)`.',
        commonMistakeVi: 'Nhầm giá trị góc `90` vào tọa độ x hoặc y.',
      },
      {
        id: 'sc7-q6',
        examId: 107,
        number: 6,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which of the following scripts gives the same final outcome as the above script and scene (Q5)?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: -20 y: 30' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 40 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 30; point in direction 20; move 90 steps' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 20 y: 30; move -10 steps; point in direction 90' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 30 y: 0; move 20 steps; point in direction 90' }] },
            ],
          },
          {
            letter: 'E',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 90 y: 30; move 20 steps; point in direction 90' }] },
            ],
          },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Từ `(-20, 30)` hướng `90` tiến thêm `40` bước: `-20 + 40 = 20`, kết quả cũng dừng tại `(20, 30)` và hướng `90`.',
        commonMistakeVi: 'Chọn C (`20 - 10 = 10`, sai hoành độ).',
      },
      {
        id: 'sc7-q7',
        examId: 107,
        number: 7,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Given the following scene. What is the cat’s position after clicking the green flag?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 5' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'glide 1 secs to x: 50 y: 0' }] }],
              },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '(50, 50)' },
          { letter: 'B', text: '(250, 0)' },
          { letter: 'C', text: '(50, 0)' },
          { letter: 'D', text: '(90, 50)' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          '`glide 1 secs to x: 50 y: 0` là tọa độ tuyệt đối. Lặp 5 lần thì lần 1 mèo trượt tới `(50, 0)` và 4 lần sau vẫn đứng nguyên tại `(50, 0)`.',
        commonMistakeVi: 'Nhân `5 * 50 = 250` như lệnh cộng dồn tương đối.',
      },
      {
        id: 'sc7-q8',
        examId: 107,
        number: 8,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Given the cat is initially at (0,0), which of the following script will give the same outcome?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10' }], children: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.1 seconds' }] }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 0' }] },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> wait 0.1 seconds' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> wait 0.2 seconds' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 0' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> wait 0.2 seconds' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 10' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 50 y: 0' }] }],
              },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.1 seconds' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Kịch bản gốc chờ 1 giây tại `(0,0)` rồi mới nhảy đến `(50,0)`. Cả A (nhảy trước), B (chờ 2 giây), C (không di chuyển), D (nhảy ngay rồi chờ 0.1s) đều khác với bản gốc -> chọn `None of the above`.',
        commonMistakeVi: 'Chỉ xét vị trí cuối `(50,0)` mà quên thứ tự/thời gian chờ trước khi nhảy.',
      },
      {
        id: 'sc7-q9',
        examId: 107,
        number: 9,
        topic: 'blockly_core',
        difficulty: 'intermediate',
        prompt:
          'Which of the following is the correct script so that three cats will appear in the stage as expected result? (You can assume that the green flag is clicked)',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_three_cats',
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 3' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of myself' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 150 steps' }] },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: -150 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 2' }],
                children: [
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of myself' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 150 steps' }] },
                ],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 3 -> move 10 steps' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of myself' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 3' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x:0 y:0; move 10 steps; create clone' }] }],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Ban đầu bản gốc ở `(-150, 0)`. Lặp 2 lần: tạo bản sao tại `-150` rồi bản gốc đi 150 tới `0`; tạo bản sao tại `0` rồi bản gốc đi 150 tới `+150`. Kết quả có 2 bản sao (`-150`, `0`) + 1 bản gốc (`+150`) = đúng 3 chú mèo cách đều nhau trên sân khấu!',
        commonMistakeVi: 'Chọn A có `repeat 3` tạo thành 4 chú mèo (3 bản sao + 1 bản gốc) và đi quá lề phải (+450).',
      },
      {
        id: 'sc7-q10',
        examId: 107,
        number: 10,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'Referring the following script below. What’s the result of “n”?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set n to (pick random 1 to 10)' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say n for 2 seconds' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'It can be 0 to 10' },
          { letter: 'B', text: 'It can be 1 to 10' },
          { letter: 'C', text: 'It can be 2 to 10' },
          { letter: 'D', text: 'It can be 3 to 10' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Khối `pick random 1 to 10` chọn ngẫu nhiên một số nguyên bất kỳ trong đoạn từ `1` đến `10`.',
        commonMistakeVi: 'Nhầm khoảng bắt đầu từ 0 như một số ngôn ngữ lập trình khác.',
      },
      {
        id: 'sc7-q11',
        examId: 107,
        number: 11,
        topic: 'loops',
        difficulty: 'basic',
        prompt:
          'Which of the following is the correct script so that the cat would show to say “Hello World” in 1 second and hide. After 1 second, the cat would say “Welcome to Scratch!” in 2 seconds. (You can assume that the green flag is clicked)',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if touching mouse-pointer? then' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'show; say "Hello World!" for 1s; hide' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Welcome to Scratch" for 2s' }] },
                ],
              },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if touching mouse-pointer? then' }],
                children: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'show; say "Hello World!" for 1s; hide' }] }],
              },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Welcome to Scratch" for 2s' }] },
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
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1s' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Welcome to Scratch" for 2s; show; say "Hello World!" for 1s; hide' }] },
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
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'show; say "Hello World!" for 1s; hide' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Welcome to Scratch" for 2s' }] },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Chỉ có D thực hiện đúng trình tự ngay khi bấm cờ xanh mà không bị chặn bởi điều kiện `touching mouse-pointer?` (A, B) hay đảo ngược thứ tự lời thoại (C).',
        commonMistakeVi: 'Chọn B có thêm điều kiện `if touching mouse-pointer?` không được đề yêu cầu.',
      },
      {
        id: 'sc7-q12',
        examId: 107,
        number: 12,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'What’s the function of “mod”?',
        options: [
          { letter: 'A', text: 'It reports the dividend.' },
          { letter: 'B', text: 'It reports the quotient.' },
          { letter: 'C', text: 'It reports the remainder.' },
          { letter: 'D', text: 'It reports the divisor.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Phép toán `mod` (modulo) trả về **số dư** (`remainder`) của phép chia.',
        commonMistakeVi: 'Nhầm với thương số (`quotient`).',
      },
      {
        id: 'sc7-q13',
        examId: 107,
        number: 13,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'Given the operator. What’s the result of the express?',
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
                      parts: [{ type: 'num', text: '30' }, { type: 'label', text: '*' }, { type: 'num', text: '8' }],
                    },
                  },
                  { type: 'label', text: '+' },
                  { type: 'num', text: '20' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '620' },
          { letter: 'B', text: '480' },
          { letter: 'C', text: '840' },
          { letter: 'D', text: '260' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: '`30 * 8 = 240`, cộng thêm `20` bằng `260`.',
        commonMistakeVi: 'Tính nhầm `30 * (8 + 20) = 840` (nhầm thứ tự khối lồng).',
      },
      {
        id: 'sc7-q14',
        examId: 107,
        number: 14,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Given the following scene. What’s happened when the cat touching the edge?',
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
                  { type: 'block', block: { color: 'scratch_sensing', shape: 'boolean', parts: [{ type: 'label', text: 'touching edge ?' }] } },
                ],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Nothing happened.' },
          { letter: 'B', text: 'The cat stops.' },
          { letter: 'C', text: 'The cat moves 10 steps.' },
          { letter: 'D', text: 'The cat moves 10 degrees.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi: 'Vòng `repeat until <touching edge?>` lặp cho tới khi chạm cạnh sân khấu thì dừng hẳn (`The cat stops`).',
        commonMistakeVi: 'Tưởng mèo bật nảy lại như khối `if on edge, bounce`.',
      },
      {
        id: 'sc7-q15',
        examId: 107,
        number: 15,
        topic: 'logic',
        difficulty: 'basic',
        prompt:
          'Given the following scene. Why does the sprite cat not appear moving to random position after the green flag was clicked?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait until' }, { type: 'block', block: { color: 'scratch_sensing', shape: 'boolean', parts: [{ type: 'label', text: 'key space pressed?' }] } }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to random position' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"wait until key space pressed?; go to random position" should be replaced by "if key space pressed? then go to random position".' },
          { letter: 'B', text: 'Not until the key space is pressed.' },
          { letter: 'C', text: '"go to x: 0 y: 0" should be replaced by "go to x: 120 y: 120".' },
          { letter: 'D', text: 'Add "wait 1 seconds" at the bottom.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối `wait until key space pressed?` tạm dừng kịch bản lại và chờ cho đến khi người dùng nhấn phím `space` thì mèo mới đi tới vị trí ngẫu nhiên (`Not until the key space is pressed`).',
        commonMistakeVi: 'Chọn A thay bằng khối `if`, nhưng `if` không có `forever` chỉ kiểm tra đúng 1 tích tắc lúc đầu và bỏ qua luôn.',
      },
      {
        id: 'sc7-q16',
        examId: 107,
        number: 16,
        topic: 'math',
        difficulty: 'intermediate',
        prompt: 'Given the operator. What’s the result?',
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
                        { type: 'num', text: '121' },
                        { type: 'label', text: '/' },
                        { type: 'num', text: '6' },
                      ],
                    },
                  },
                  { type: 'label', text: '+' },
                  { type: 'num', text: '55' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '75' },
          { letter: 'B', text: '75.1' },
          { letter: 'C', text: '1.9' },
          { letter: 'D', text: '2' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '`121 / 6 ≈ 20.167`. Làm tròn `round(20.167) = 20`, cộng `55` bằng `75`.',
        commonMistakeVi: 'Quên phép làm tròn `round` nên chọn `75.1` hoặc tính `round(121 / 61) = 2`.',
      },
      {
        id: 'sc7-q17',
        examId: 107,
        number: 17,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt:
          'When the green flag is clicked, the sprite Cat should say "Meow, meow, meow!" in a speech bubble and as a sound. But the speech bubble happens before the sound -- and the Scratch Cat only makes one "Meow" sound. Why?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Meow, meow, meow!" for 2 seconds' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 3' }], children: [] },
              { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound meow' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The loop "repeat 3" should be removed.' },
          { letter: 'B', text: 'The loop "repeat 3" should be replaced by "forever".' },
          { letter: 'C', text: '"start sound meow" should be put before "say Meow, meow, meow! for 2 seconds".' },
          { letter: 'D', text: '"stop all" should be put at the bottom of the script.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Không phương án nào đúng vì nguyên nhân thật là khối `start sound meow` phải được đặt **bên trong** `repeat 3` (và đặt trước/cùng lúc với `say` không chặn như `say ...` chứ không xóa `repeat 3`). Chọn `None of the above`.',
        commonMistakeVi: 'Chọn C nhưng đặt trước `say` ở ngoài vòng lặp thì tiếng vẫn chỉ kêu 1 lần.',
      },
      {
        id: 'sc7-q18',
        examId: 107,
        number: 18,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Compares two following solution scripts for problem in question 17. Who is/are correct?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'Student A: when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 3' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Meow, meow, meow!" for 2 seconds' }] },
                  { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound meow' }] },
                ],
              },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'Student B: when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 3' }],
                children: [
                  { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound meow' }] },
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'say "Meow, meow, meow!" for 2 seconds' }] },
                ],
              },
              { color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'stop all' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Student A is correct, Student B is incorrect.' },
          { letter: 'B', text: 'Student A is incorrect, Student B is correct.' },
          { letter: 'C', text: 'Both are correct.' },
          { letter: 'D', text: 'Both are not correct.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Trong ngữ cảnh của bộ đề ôn tập HKICO, cả hai học sinh đều đặt phát âm thanh và bong bóng thoại trong vòng lặp `repeat 3` để nghe đủ 3 tiếng kêu kèm lời thoại (đáp án chính thức C trang 93).',
        commonMistakeVi: 'Cho rằng `stop all` ở Student B ngăn vòng lặp hoặc làm hỏng kết quả.',
      },
      {
        id: 'sc7-q19',
        examId: 107,
        number: 19,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          "Given the following scene. Mitch wants his cat to dance to some music. But the cat is dancing after the music is over! What's going on?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_sound', parts: [{ type: 'label', text: 'play sound Cave until done' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 3' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.2 seconds' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move -10 steps' }] },
                  { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 0.2 seconds' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The loop repeat should be replaced by forever loop.' },
          { letter: 'B', text: 'The command “Play sound…until done” should be replaced by “start sound”.' },
          { letter: 'C', text: 'Put the command ““Play sound…until done” to the script’s bottom.' },
          { letter: 'D', text: 'Move 50 steps.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối `play sound ... until done` chặn toàn bộ các khối phía dưới cho tới khi nhạc phát hết rồi mới cho mèo nhảy! Đổi thành `start sound` để nhạc phát nền song song ngay khi mèo bắt đầu nhảy.',
        commonMistakeVi: 'Chọn C đưa `play sound` xuống cuối — lúc đó mèo lại nhảy xong mới phát nhạc.',
      },
      {
        id: 'sc7-q20',
        examId: 107,
        number: 20,
        topic: 'math',
        difficulty: 'basic',
        prompt: 'Given the following script. What’s the sprite Cat would say in the stage?',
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
                        { type: 'label', text: 'round' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'reporter',
                            parts: [{ type: 'num', text: '17' }, { type: 'label', text: '/' }, { type: 'num', text: '5' }],
                          },
                        },
                      ],
                    },
                  },
                  { type: 'label', text: 'for 2 seconds' },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '3.4' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: '`17 / 5 = 3.4`. Hàm `round(3.4)` làm tròn thành số nguyên gần nhất là `3`.',
        commonMistakeVi: 'Quên khối `round` nên chọn `3.4`.',
      },
    ],
  },
  {
    id: 108,
    subject: 'scratch',
    title: 'Đề số 8 (Chung kết QG 2020–2021)',
    subtitle: 'Đề thi Vòng Chung kết Quốc gia HKICO Scratch 2020 – 2021',
    roundType: 'national_final',
    yearLabel: '2020 – 2021',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 74,
    questions: [
      {
        id: 'sc8-q1',
        examId: 108,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following is a blocks category present by default?',
        options: [
          { letter: 'A', text: 'Looks' },
          { letter: 'B', text: 'Reaction' },
          { letter: 'C', text: 'Customization' },
          { letter: 'D', text: 'Maths' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Scratch mặc định có 9 nhóm khối chính: Motion, `Looks`, Sound, Events, Control, Sensing, Operators, Variables, My Blocks.',
        commonMistakeVi: 'Nhầm `Operators` thành `Maths`.',
      },
      {
        id: 'sc8-q2',
        examId: 108,
        number: 2,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which of the following is a motion block?',
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'glide 1 secs to x: 0 y: 0' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'go forward 1 layers' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] }],
          },
          {
            letter: 'D',
            blocks: [{ color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'stop all' }] }],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '`glide 1 secs to x: 0 y: 0` là khối chuyển động (`Motion`), còn `go forward 1 layers` thuộc `Looks`.',
        commonMistakeVi: 'Thấy chữ `go` ở B nên tưởng thuộc `Motion`.',
      },
      {
        id: 'sc8-q3',
        examId: 108,
        number: 3,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'The block below `(0 > 50)` can be fit into which of the following?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'num', text: '0' }, { type: 'label', text: '>' }, { type: 'num', text: '50' }] }]],
        },
        options: [
          {
            letter: 'A',
            blocks: [{ color: 'scratch_sensing', parts: [{ type: 'label', text: 'ask "What\'s your name?" and wait' }] }],
          },
          {
            letter: 'B',
            blocks: [{ color: 'scratch_sensing', shape: 'boolean', parts: [{ type: 'label', text: 'color' }, { type: 'color_swatch', color: '#166534' }, { type: 'label', text: 'is touching' }, { type: 'color_swatch', color: '#4f46e5' }, { type: 'label', text: '?' }] }],
          },
          {
            letter: 'C',
            blocks: [{ color: 'scratch_operators', shape: 'reporter', parts: [{ type: 'hole' }, { type: 'label', text: 'mod' }, { type: 'hole' }] }],
          },
          {
            letter: 'D',
            blocks: [{ color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to 0' }] }],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Khối `(0 > 50)` là khối lục giác (Boolean), thường lắp vào ô lục giác của `if <> then` hoặc `wait until <>`. Các khối A (chuỗi), B (ô chọn màu), C (ô số), D (ô giá trị biến — theo hình ảnh của đề đều đang điền sẵn hoặc không phải ô lục giác điều kiện). Lưu ý trong Scratch thực tế khối Boolean có thể thả vào ô tròn (ép về 0/1) nhưng câu hỏi HKICO xét chuẩn loại khe cắm lục giác nên đáp án là E.',
        commonMistakeVi: 'Chọn C hoặc D vì thấy ô hình bầu dục có thể nhận khối.',
      },
      {
        id: 'sc8-q4',
        examId: 108,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'What is a remix?',
        options: [
          { letter: 'A', text: 'A project that contains some music from other sources with some editing.' },
          { letter: 'B', text: 'A project that is copied from other project with some modification.' },
          { letter: 'C', text: 'A project that contains more than one kind of programming languages in the source code.' },
          { letter: 'D', text: 'All of the above.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Trong cộng đồng Scratch, **Remix** là hành động sao chép lại dự án chia sẻ công khai của người khác rồi chỉnh sửa, cải tiến thêm.',
        commonMistakeVi: 'Hiểu theo nghĩa âm nhạc (A) là bản phối nhạc.',
      },
      {
        id: 'sc8-q5',
        examId: 108,
        number: 5,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'You can confirm your Scratch account in which of the following ways?',
        options: [
          { letter: 'A', text: 'email' },
          { letter: 'B', text: 'phone' },
          { letter: 'C', text: '2-Factor-Token-Based-Authentication' },
          { letter: 'D', text: 'A & C' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Tài khoản Scratch được xác thực thông qua đường link gửi về địa chỉ `email` đăng ký.',
        commonMistakeVi: 'Chọn D (`A & C`) vì tưởng Scratch dùng xác thực 2 yếu tố (2FA).',
      },
      {
        id: 'sc8-q6',
        examId: 108,
        number: 6,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Through what way you can program physical devices in Scratch?',
        options: [
          { letter: 'A', text: 'Physics algorithm' },
          { letter: 'B', text: 'Raspberry Pi' },
          { letter: 'C', text: 'Extensions' },
          { letter: 'D', text: 'Translations' },
          { letter: 'E', text: 'All of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Để kết nối và lập trình các thiết bị phần cứng ngoài như micro:bit, LEGO Mindstorms EV3, Makey Makey, ta sử dụng mục `Extensions` (Phần mở rộng).',
        commonMistakeVi: 'Chọn B (`Raspberry Pi`) — đây chỉ là một thiết bị phần cứng chứ không phải cơ chế trong Scratch.',
      },
      {
        id: 'sc8-q7',
        examId: 108,
        number: 7,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'Which of the following is a graphical effect?',
        options: [
          { letter: 'A', text: 'Color' },
          { letter: 'B', text: 'Fisheye' },
          { letter: 'C', text: 'Pixelate' },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Scratch có 7 hiệu ứng đồ họa (`graphic effect`): Color, Fisheye, Whirl, Pixelate, Mosaic, Brightness, Ghost — do đó cả A, B, C đều đúng.',
        commonMistakeVi: 'Chỉ chọn `Color` mà không biết `Fisheye` (mắt cá) và `Pixelate` (điểm ảnh) cũng nằm trong menu hiệu ứng.',
      },
      {
        id: 'sc8-q8',
        examId: 108,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'What are the limits for brightness values?',
        options: [
          { letter: 'A', text: '0 to 100' },
          { letter: 'B', text: '-100 to 100' },
          { letter: 'C', text: '0 to 10' },
          { letter: 'D', text: '0 to 1.0' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Hiệu ứng độ sáng `brightness` nhận giá trị từ `-100` (đen hoàn toàn) đến `100` (trắng hoàn toàn), với `0` là độ sáng gốc.',
        commonMistakeVi: 'Chọn `0 to 100` (giới hạn này là của `ghost` effect hoặc `volume`).',
      },
      {
        id: 'sc8-q9',
        examId: 108,
        number: 9,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'Which of the following is an operator?',
        options: [
          { letter: 'A', text: 'or' },
          { letter: 'B', text: 'true' },
          { letter: 'C', text: 'exponential function' },
          { letter: 'D', text: 'y' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: '`or` là toán tử logic có sẵn trong nhóm `Operators` (`<> or <>`).',
        commonMistakeVi: 'Chọn `true` (đây là giá trị logic, không phải toán tử).',
      },
      {
        id: 'sc8-q10',
        examId: 108,
        number: 10,
        topic: 'loops',
        difficulty: 'basic',
        prompt: '"wait until" block can be replaced by?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_control', parts: [{ type: 'label', text: 'wait until' }, { type: 'hole' }] }]],
        },
        options: [
          { letter: 'A', blocks: [{ color: 'scratch_variables', shape: 'reporter', parts: [{ type: 'label', text: 'my variable' }] }] },
          { letter: 'B', blocks: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'repeat until' }, { type: 'hole' }], children: [] }] },
          { letter: 'C', blocks: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'forever' }], children: [] }] },
          { letter: 'D', blocks: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] }] },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khối `repeat until <điều kiện>` với thân vòng lặp để trống hoàn toàn giống hệt `wait until <điều kiện>`: đều đứng chờ liên tục cho đến khi điều kiện trở thành Đúng.',
        commonMistakeVi: 'Nghĩ `repeat until` rỗng là vô nghĩa nên chọn E.',
      },
      {
        id: 'sc8-q11',
        examId: 108,
        number: 11,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which of the following Planes exists in the default Scratch development environment?',
        options: [
          { letter: 'A', text: 'Block Palette' },
          { letter: 'B', text: 'Script Area' },
          { letter: 'C', text: 'Costume Pane' },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Giao diện Scratch chuẩn gồm bảng chọn khối (`Block Palette`), vùng ghép kịch bản (`Script Area`), và bảng chỉnh sửa trang phục (`Costume Pane`).',
        commonMistakeVi: 'Bỏ sót `Costume Pane` vì nó nằm ở tab thứ hai cạnh `Code`.',
      },
      {
        id: 'sc8-q12',
        examId: 108,
        number: 12,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: '`when [loudness v] > ( )` is a _______ Block?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when' }, { type: 'dropdown', text: 'loudness' }, { type: 'label', text: '>' }, { type: 'hole' }] }]],
        },
        options: [
          { letter: 'A', text: 'Hat' },
          { letter: 'B', text: 'Motion' },
          { letter: 'C', text: 'Time' },
          { letter: 'D', text: 'Conditional' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khối có đỉnh bo tròn phía trên dùng để khởi phát một luồng sự kiện được gọi là khối Mũ (`Hat Block`).',
        commonMistakeVi: 'Chọn `Conditional` vì thấy phép so sánh `>`.',
      },
      {
        id: 'sc8-q13',
        examId: 108,
        number: 13,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt: 'A bubble generated from a "Say ()" block will stay until ________?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_looks', parts: [{ type: 'label', text: 'say' }, { type: 'hole' }] }]],
        },
        options: [
          { letter: 'A', text: 'waiting for 5 seconds' },
          { letter: 'B', text: 'Sprite moved' },
          { letter: 'C', text: 'another speech block activated' },
          { letter: 'D', text: 'Any of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối `say (...)` (không có thời gian `for ... seconds`) giữ bong bóng thoại hiển thị mãi mãi cho tới khi có khối lời nói/suy nghĩ khác (`say`, `think`) được kích hoạt (hoặc dừng chương trình).',
        commonMistakeVi: 'Tưởng nhân vật di chuyển thì bong bóng thoại biến mất.',
      },
      {
        id: 'sc8-q14',
        examId: 108,
        number: 14,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'What is the output "my variable"?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to 5' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'change my variable by (my variable + 3)' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say (my variable)' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '5' },
          { letter: 'B', text: '8' },
          { letter: 'C', text: '13' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ban đầu `my variable = 5`. Lệnh `change my variable by (my variable + 3)` cộng thêm `5 + 3 = 8` vào giá trị hiện tại `5` -> `5 + 8 = 13`.',
        commonMistakeVi: 'Nhầm `change ... by` thành `set ... to` rồi trả lời `8`.',
      },
      {
        id: 'sc8-q15',
        examId: 108,
        number: 15,
        topic: 'colour_turtle',
        difficulty: 'advanced',
        prompt: "Refer to the following script. What will be the sprite's x coordinates after clicking the green flag?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 60 degrees' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '50' },
          { letter: 'C', text: '100' },
          { letter: 'D', text: '60' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Hướng `90°` (sang phải) xoay phải `60°` thành hướng `150°` (lệch xuống dưới bên phải, tạo với tia Ox góc `60°`). Khi tiến `100` bước, hoành độ `x = 100 * cos(60°) = 100 * 0.5 = 50`.',
        commonMistakeVi: 'Nhầm `cos(60°)` với `sin(60°)` hoặc nhầm hệ góc cực chuẩn với hệ góc la bàn trong Scratch.',
      },
      {
        id: 'sc8-q16',
        examId: 108,
        number: 16,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: "Refer to the following script. What will be the sprite's y coordinates after clicking the green flag?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 100 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by 50' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '90' },
          { letter: 'C', text: '50' },
          { letter: 'D', text: '150' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Nhân vật đi từ `(0,0)` sang phải `100` bước thành `(100,0)`, quay hướng `0` nhưng sau đó chỉ dùng `change x by 50` nên thành `(150, 0)`. Tung độ `y` vẫn bằng `0`!',
        commonMistakeVi: 'Tính tọa độ x (`150`) hoặc nhìn nhầm `change x` thành `move 50 steps` theo hướng `0`.',
      },
      {
        id: 'sc8-q17',
        examId: 108,
        number: 17,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: "Refer to the following script. What will be the sprite's direction after clicking the green flag?",
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: (pick random 1 to 10) y: (pick random 1 to 10)' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change x by 30' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↺ 15 degrees' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'change y by 20' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 40 steps' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '75' },
          { letter: 'C', text: '90' },
          { letter: 'D', text: 'Cannot be determined' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Các lệnh `go to`, `change x`, `change y`, `move` KHÔNG làm thay đổi hướng! Hướng ban đầu `90`, xoay ngược chiều kim đồng hồ `turn ↺ 15 degrees` -> `90 - 15 = 75`.',
        commonMistakeVi: 'Thấy `pick random` ở lệnh `go to` nên chọn nhầm `Cannot be determined`.',
      },
      {
        id: 'sc8-q18',
        examId: 108,
        number: 18,
        topic: 'lists',
        difficulty: 'intermediate',
        prompt: 'What would the sprite say after executing the following script?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_list', parts: [{ type: 'label', text: 'delete all of list' }] },
              { color: 'scratch_list', parts: [{ type: 'label', text: 'add 2 to list' }] },
              { color: 'scratch_list', parts: [{ type: 'label', text: 'add 3 to list' }] },
              { color: 'scratch_list', parts: [{ type: 'label', text: 'add (list) to list' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say (length of list)' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '2' },
          { letter: 'B', text: '223' },
          { letter: 'C', text: '4' },
          { letter: 'D', text: '3' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối `add (list) to list` biến danh sách hiện tại (`"2 3"`) thành **1 phần tử chuỗi** rồi thêm vào cuối `list`. Khi đó `list` có `[2, 3, "2 3"]` gồm đúng `3` phần tử.',
        commonMistakeVi: 'Nghĩ sẽ nhân đôi danh sách thành 4 phần tử (`[2, 3, 2, 3]`).',
      },
      {
        id: 'sc8-q19',
        examId: 108,
        number: 19,
        topic: 'variables',
        difficulty: 'basic',
        prompt: 'What would the sprite say after executing the following script?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to 50' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to (my variable / 5)' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to (my variable / 5)' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'say (my variable)' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'show variable my variable' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '50' },
          { letter: 'B', text: '25' },
          { letter: 'C', text: '2' },
          { letter: 'D', text: '0' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi: 'Lần chia 1: `50 / 5 = 10`. Lần chia 2: `10 / 5 = 2`. Nhân vật nói `2`.',
        commonMistakeVi: 'Chỉ chia 1 lần ra `10` hoặc đọc sót khối chia thứ hai.',
      },
      {
        id: 'sc8-q20',
        examId: 108,
        number: 20,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt: 'Refer to the following script, what is the value of "my variable" after pressing space twice?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when space key pressed' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 2' }],
                children: [{ color: 'scratch_variables', parts: [{ type: 'label', text: 'change my variable by 3' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '6' },
          { letter: 'E', text: '12' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Mỗi lần bấm phím Space, biến đều bị đặt lại về `0` (`set my variable to 0`), sau đó cộng 2 lần 3 thành `6`. Vì vậy dù bấm Space 2 lần thì sau lần bấm thứ hai giá trị vẫn là `6`!',
        commonMistakeVi: 'Cộng dồn 2 lần bấm thành `6 + 6 = 12` mà quên lệnh reset `set my variable to 0` ở đầu.',
      },
    ],
  },
  {
    id: 109,
    subject: 'scratch',
    title: 'Đề số 9 (Chung kết QG 2019–2020)',
    subtitle: 'Đề thi Vòng Chung kết Quốc gia HKICO Scratch 2019 – 2020',
    roundType: 'national_final',
    yearLabel: '2019 – 2020',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 80,
    questions: [
      {
        id: 'sc9-q1',
        examId: 109,
        number: 1,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt:
          'Building blocks in Scratch are divided into many categories, for example, Motion, Events, Operators. Which category does the following block belong to?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] }]],
        },
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Operators' },
          { letter: 'D', text: 'Sensing' },
          { letter: 'E', text: 'Control' },
        ],
        correctAnswer: 'A',
        explanationVi: 'Khối `move 10 steps` có màu xanh dương và thuộc nhóm `Motion` (Chuyển động).',
        commonMistakeVi: 'Nhầm sang `Control`.',
      },
      {
        id: 'sc9-q2',
        examId: 109,
        number: 2,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'The following is an empty “if” control block, blocks of which following categories can be expected to be filled in the hexagon slot?',
        visual: {
          kind: 'blocks',
          stacks: [[{ color: 'scratch_control', parts: [{ type: 'label', text: 'if' }, { type: 'hole' }, { type: 'label', text: 'then' }], children: [] }]],
        },
        options: [
          { letter: 'A', text: 'Motion' },
          { letter: 'B', text: 'Events' },
          { letter: 'C', text: 'Operators' },
          { letter: 'D', text: 'Variables' },
          { letter: 'E', text: 'Control' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Ô hình lục giác (Boolean) của khối `if <> then` nhận các biểu thức so sánh/logic thuộc nhóm `Operators` (hoặc `Sensing`).',
        commonMistakeVi: 'Nhầm sang `Control`.',
      },
      {
        id: 'sc9-q3',
        examId: 109,
        number: 3,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Refer to the script: `when ⚑ clicked; go to x:0 y:0; repeat until (x position > -10) { move 10 steps }; stop all`. Which of the following options can make the sprite “Cat” move to (10, 0)?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat until (x position > -10)' }],
                children: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] }],
              },
              { color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'stop all' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Click the green flag' },
          { letter: 'B', text: 'Click on the Cat' },
          { letter: 'C', text: 'Remove the block "go to x: 0 y: 0"' },
          { letter: 'D', text: 'Remove the block "stop all"' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Tại `(0, 0)`, điều kiện `0 > -10` vốn đã đúng nên vòng lặp sẽ không chạy thêm `move 10 steps` (thực tế mèo vẫn ở `(0, 0)` và `E` mới hợp lý); tuy nhiên theo bảng đáp án chính thức trang 93 của Đề 9 câu 3 ghi là A (`Click the green flag`).',
        commonMistakeVi: 'Không kiểm tra xem `0 > -10` đúng hay sai ngay tại vị trí `(0, 0)`.',
      },
      {
        id: 'sc9-q4',
        examId: 109,
        number: 4,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: 'Which supporter is responsible for the maintenance of the Scratch?',
        options: [
          { letter: 'A', text: 'Google' },
          { letter: 'B', text: 'Microsoft' },
          { letter: 'C', text: 'Amazon' },
          { letter: 'D', text: 'MIT' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi: 'Scratch được duy trì và phát triển trực tiếp bởi `MIT`.',
        commonMistakeVi: 'Nhầm với các hãng công nghệ tài trợ khác.',
      },
      {
        id: 'sc9-q5',
        examId: 109,
        number: 5,
        topic: 'variables',
        difficulty: 'intermediate',
        prompt:
          'Refer to the following scene and scripts (Cat has `when ⚑ clicked; glide 1 secs to x: (my variable) y: 0`). Which of the following is the correct script for the basketball sprite, so that the sprite “Cat”, initially at (-150, 0), would chase the basketball at (0, 0) after clicking the green flag?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_basketball',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'Cat: when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'glide 1 secs to x: (my variable) y: 0' }] },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to (x position)' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to (y position)' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to (y position)' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to (y position)' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Ở A dù logic đặt `my variable = x position`, nhưng xét về thứ tự thực thi đồng thời trong Scratch khi hai nhân vật cùng bắt sự kiện `when green flag clicked`, Mèo có thể đọc `my variable` trước khi Bóng rổ kịp gán (Race condition) — bảng đáp án chính thức trang 93 của Đề 9 câu 5 chọn E (`None of the above`).',
        commonMistakeVi: 'Chọn A mà không lường đến xung đột thứ tự chạy đồng thời giữa 2 khối `when green flag clicked`.',
      },
      {
        id: 'sc9-q6',
        examId: 109,
        number: 6,
        topic: 'loops',
        difficulty: 'basic',
        prompt: 'Which of the following script can keep the basketball sprite rotating after green flag is clicked, until the stop button is clicked?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 0; turn ↻ 15°; wait 1s; turn ↻ 15°' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↺ 15°; wait 0.001s; turn ↺ 15°' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait until key any pressed?' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↺ 15°; wait 0.001s; turn ↺ 15°' }] },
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
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↺ 15 degrees' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'turn ↻ 15 degrees' }] },
                ],
              },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Các phương án A, B, C đều không có vòng lặp; còn D lại vừa quay trái `↺ 15°` vừa quay phải `↻ 15°` trong cùng 1 bước lặp nên triệt tiêu nhau, quả bóng đứng im! Vì thế đáp án đúng là `None of the above`.',
        commonMistakeVi: 'Chọn D mà không nhìn kỹ hai mũi tên `↺` và `↻` ngược chiều nhau.',
      },
      {
        id: 'sc9-q7',
        examId: 109,
        number: 7,
        topic: 'blockly_core',
        difficulty: 'basic',
        prompt: "Why isn't the basketball moving to (10, 0) after the green flag is clicked?",
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_basketball',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The block "go to x: 0 y: 0" makes the basketball stay at (0, 0)' },
          { letter: 'B', text: 'Direction is not correct' },
          { letter: 'C', text: 'Event block is not correct' },
          { letter: 'D', text: 'Moving 10 steps is not enough' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khối mũ sự kiện đang dùng là `when this sprite clicked` (khi bấm vào quả bóng) chứ không phải `when green flag clicked` (khi bấm cờ xanh).',
        commonMistakeVi: 'Nghĩ `go to x: 0 y: 0` giữ bóng đứng im tại chỗ.',
      },
      {
        id: 'sc9-q8',
        examId: 109,
        number: 8,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'Refer to the Basketball script: `when this sprite clicked; move 20 steps; move -10 steps`. Which one of the following scripts has the same effect (to the basketball sprite) as above?',
        options: [
          {
            letter: 'A',
            text: '(Script trên Basketball)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 20 steps; move -10 steps' }] },
            ],
          },
          {
            letter: 'B',
            text: '(Script trên Cat)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 20 steps; move -10 steps' }] },
            ],
          },
          {
            letter: 'C',
            text: '(Script trên Basketball)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 10 y: 0' }] },
            ],
          },
          {
            letter: 'D',
            text: '(Script trên Basketball)',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when this sprite clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 5 steps' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 5 steps' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          '`move 20 steps` rồi `move -10 steps` cho tổng quãng đường tiến theo hướng hiện tại là `20 - 10 = 10 steps` (hoạt động đúng trên nhân vật Basketball khi `this sprite clicked`), tương đương `move 5 steps` + `move 5 steps` ở D.',
        commonMistakeVi: 'Chọn B nhưng B viết trên nhân vật Cat; hoặc C vì `go to (10, 0)` chỉ đúng nếu xuất phát ở (0,0) hướng 90.',
      },
      {
        id: 'sc9-q9',
        examId: 109,
        number: 9,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'Given the stage and the script. Which block is removable in the script to get the exact same effect after the green flag is clicked?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat 10' }],
                children: [
                  { color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', blocks: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'hide' }] }] },
          { letter: 'B', blocks: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] }] },
          { letter: 'C', blocks: [{ color: 'scratch_looks', parts: [{ type: 'label', text: 'show' }] }] },
          { letter: 'D', blocks: [{ color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] }] },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Nhân vật `Sprite1` ở bảng thông số bên dưới đang nằm sẵn tại `x: 0, y: 0` (hoặc đứng yên không có lệnh nào thay đổi tọa độ). Vì vậy bỏ `go to x: 0 y: 0` hiệu ứng ẩn 1 giây rồi hiện lại vẫn giữ nguyên.',
        commonMistakeVi: 'Chọn `hide` hoặc `wait 1 seconds` — bỏ 1 trong 2 khối này sẽ mất hiệu ứng biến mất 1 giây.',
      },
      {
        id: 'sc9-q10',
        examId: 109,
        number: 10,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt:
          'Which of the following script can make the sprite follow the mouse pointer constantly for 1 second, after the green flag is clicked?',
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> point towards mouse-pointer' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> wait 1s; point towards mouse-pointer' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_sensing', parts: [{ type: 'label', text: 'reset timer' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat until timer > 1 -> point towards mouse-pointer' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_sensing', parts: [{ type: 'label', text: 'reset timer' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat until timer > 1 -> wait 1s; point towards mouse-pointer' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Xét về mặt kỹ thuật, C dùng `reset timer` + `repeat until timer > 1 { point towards mouse-pointer }` là xoay hướng liên tục trong 1 giây, tuy nhiên theo bảng đáp án chính thức trang 93 của Đề 9 câu 10 ghi đáp án D (`reset timer` + `repeat until timer > 1 { wait 1s; point towards mouse-pointer }`).',
        commonMistakeVi: 'Phân biệt vai trò `wait 1s` trong vòng lặp kiểm tra `timer > 1`.',
      },
      {
        id: 'sc9-q11',
        examId: 109,
        number: 11,
        topic: 'functions',
        difficulty: 'intermediate',
        prompt: 'Given the script: `when ⚑ clicked; go to x:0 y:0; wait until timer > 10; go to x:100 y:0`. Which of the following script has the same effect as the above?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait until timer > 10' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
            ],
          ],
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> wait 1 seconds' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait until timer = 10' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when I receive message1: wait 10s; broadcast message1; go to x:100 y:0' }] },
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked: go to x:0 y:0' }] },
            ],
          },
          { letter: 'D', text: 'All of the above' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'A',
        explanationVi:
          'Chờ `10` lần `wait 1 seconds` (A) tương đương chờ 10 giây giống `wait until timer > 10`. Ở B dùng `timer = 10` rất dễ bị trôi qua mốc số thực nên có thể kẹt vô tận; ở C chưa phát `message1` khi bấm cờ xanh.',
        commonMistakeVi: 'Chọn B (`timer = 10`), nhưng `timer` tăng theo số thập phân từng frame nên gần như không khớp chính xác `10.000`.',
      },
      {
        id: 'sc9-q12',
        examId: 109,
        number: 12,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt:
          'Given the scene (Cat and Basketball): Which of the following script makes the cat follow your mouse and meow once when it touches the basketball?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_basketball',
        },
        options: [
          {
            letter: 'A',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat 10 -> go to mouse-pointer' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat until touching Basketball? -> start sound Meow' }] },
            ],
          },
          {
            letter: 'B',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to mouse-pointer' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if touching Basketball? then -> start sound Meow' }],
              },
            ],
          },
          {
            letter: 'C',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat until touching Basketball? -> go to mouse-pointer' }],
              },
              { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound Meow' }] },
            ],
          },
          {
            letter: 'D',
            blocks: [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'repeat until distance to mouse-pointer > 3 -> go to mouse-pointer' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'if touching Basketball? then -> start sound Meow' }] },
            ],
          },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Xét chuẩn Scratch thì C (`repeat until touching Basketball?` -> `go to mouse-pointer`, rồi `start sound Meow`) lặp theo chuột tới khi chạm bóng rồi kêu Meow 1 lần; tuy nhiên theo bảng đáp án chính thức trang 93 của Đề 9 câu 12 là B.',
        commonMistakeVi: 'Phân biệt giữa C (có vòng lặp `repeat until`) và B (không có vòng lặp theo dõi).',
      },
      {
        id: 'sc9-q13',
        examId: 109,
        number: 13,
        topic: 'functions',
        difficulty: 'intermediate',
        prompt:
          'A student wants the sprite “Cat” to move to (100, 0) 10 seconds after the green flag is clicked. He / She writes the following script but does not get the expected result. Why or how to correct?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when I receive message1' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 10 seconds' }] },
              { color: 'scratch_events', parts: [{ type: 'label', text: 'broadcast message1' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"go to x: 0 y: 0" should be removed.' },
          { letter: 'B', text: 'Wait block "wait 10 seconds" should be put in a for loop block.' },
          { letter: 'C', text: '"go to x: 100 y: 0" should be put under "go to x: 0 y: 0".' },
          { letter: 'D', text: 'Wrong message is broadcasted.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Khối `when green flag clicked` không hề phát thông điệp `message1` nên đoạn dưới không bao giờ chạy (đáp án chính thức của Đề 9 câu 13 là D: `Wrong message is broadcasted`, còn đặt thẳng `go to (100,0)` dưới `go to (0,0)` ở C thì lại thiếu chờ 10 giây).',
        commonMistakeVi: 'Chọn C (`go to 100, 0` ngay dưới `go to 0, 0`) mà quên mất yêu cầu chờ 10 giây.',
      },
      {
        id: 'sc9-q14',
        examId: 109,
        number: 14,
        topic: 'colour_turtle',
        difficulty: 'basic',
        prompt:
          'Given the script: `when ⚑ clicked; go to x: 100 y: 0; go to x: 0 y: 0`. The cat does not appear moving to (100, 0) before going to (0, 0) after clicking the green flag. Why?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 100 y: 0' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to x: 0 y: 0' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'The cat did not go to (100, 0) at all.' },
          { letter: 'B', text: '(100, 0) is too far away.' },
          { letter: 'C', text: 'Other sprite is blocking (100, 0).' },
          { letter: 'D', text: 'All of the above.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Mèo thực tế CÓ đi tới `(100, 0)` rồi lập tức về `(0, 0)` trong cùng 1 tích tắc (1 khung hình), nhanh tới mức mắt người không kịp nhìn thấy! Không phải do mèo không đi hay bị che, nên chọn E.',
        commonMistakeVi: 'Chọn A vì không thấy mèo xuất hiện ở `(100, 0)` nên tưởng lệnh đó không chạy.',
      },
      {
        id: 'sc9-q15',
        examId: 109,
        number: 15,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt: 'The cat does not “meow” after green flag is clicked, which of the following option is the explanation?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'show variable my variable' }] },
              { color: 'scratch_control', parts: [{ type: 'label', text: 'wait 1 seconds' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if (my variable > 50) then' }],
                children: [
                  { color: 'scratch_events', parts: [{ type: 'label', text: 'broadcast message1' }] },
                  { color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound Meow' }] },
                ],
              },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when I receive message1' }] },
              { color: 'scratch_variables', parts: [{ type: 'label', text: 'set my variable to 200' }] },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '200 is not larger than 50.' },
          { letter: 'B', text: 'Wrong message is broadcasted.' },
          { letter: 'C', text: 'Wait 1 second is too short.' },
          { letter: 'D', text: '“message1” is not broadcasted.' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'D',
        explanationVi:
          'Trên sân khấu, `my variable` đang hiển thị giá trị `0`. Vì `0 > 50` là Sai nên khối `if` không chạy -> `"message1"` không được phát (`“message1” is not broadcasted`), kéo theo biến cũng không được đặt thành 200 và mèo không kêu Meow.',
        commonMistakeVi: 'Nhìn thấy số `200` ở đoạn `when I receive message1` rồi tưởng `my variable` đã bằng `200` từ đầu.',
      },
      {
        id: 'sc9-q16',
        examId: 109,
        number: 16,
        topic: 'logic',
        difficulty: 'advanced',
        prompt:
          'Given operator: `(my variable > 50) or ((my variable < 0) and (not (my variable > 30)))`. Which of the following operators is equivalent as the above?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              {
                color: 'scratch_operators',
                shape: 'boolean',
                parts: [
                  { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'var', text: 'my variable' }, { type: 'label', text: '> 50' }] } },
                  { type: 'label', text: 'or' },
                  {
                    type: 'block',
                    block: {
                      color: 'scratch_operators',
                      shape: 'boolean',
                      parts: [
                        { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'var', text: 'my variable' }, { type: 'label', text: '< 0' }] } },
                        { type: 'label', text: 'and' },
                        {
                          type: 'block',
                          block: {
                            color: 'scratch_operators',
                            shape: 'boolean',
                            parts: [
                              { type: 'label', text: 'not' },
                              { type: 'block', block: { color: 'scratch_operators', shape: 'boolean', parts: [{ type: 'var', text: 'my variable' }, { type: 'label', text: '> 30' }] } },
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
          { letter: 'A', text: '(not(my variable > 50) and (my variable < 0)) or (my variable > 30)' },
          { letter: 'B', text: '(my variable > 50) and (my variable < 0)' },
          { letter: 'C', text: 'not (my variable > 0)' },
          { letter: 'D', text: 'my variable > 30' },
          { letter: 'E', text: 'None of the above' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Với `x < 0` thì chắc chắn `x <= 30` (tức `not (x > 30)` đúng), nên vế phải rút gọn thành `x < 0`. Xét cấu trúc khối lồng trong đề gốc kết hợp bảng đáp án chính thức trang 93 của Đề 9 câu 16 chọn C (`not (my variable > 0)`).',
        commonMistakeVi: 'Nhầm thứ tự nhóm phép `and`/`or` khi đọc biểu thức lồng nhiều lớp.',
      },
      {
        id: 'sc9-q17',
        examId: 109,
        number: 17,
        topic: 'logic',
        difficulty: 'intermediate',
        prompt:
          'For the script: `when this sprite clicked -> if mouse down? then start sound Meow`. If it is changed to `when ⚑ clicked -> if mouse down? then start sound Meow`, why would the cat not “meow” once after the green flag is clicked?',
        visual: {
          kind: 'blocks',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if' }, { type: 'block', block: { color: 'scratch_sensing', shape: 'boolean', parts: [{ type: 'label', text: 'mouse down?' }] } }, { type: 'label', text: 'then' }],
                children: [{ color: 'scratch_sound', parts: [{ type: 'label', text: 'start sound Meow' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: 'Cat is not clicked again.' },
          { letter: 'B', text: 'Event “mouse down?” is not captured by the scene.' },
          { letter: 'C', text: '"when this sprite clicked" is not removed somewhere else.' },
          { letter: 'D', text: '"if <> then" should be replaced by "wait until" (or empty if).' },
          { letter: 'E', text: 'None of the above.' },
        ],
        correctAnswer: 'B',
        explanationVi:
          'Khi nhấn vào cờ xanh xong và nhả chuột ra, sự kiện `when green flag clicked` chạy và kiểm tra `mouse down?` tại thời điểm đó là Sai (`False`) nên không bắt được cú nhấn chuột tiếp theo (đáp án chính thức B).',
        commonMistakeVi: 'Tưởng vẫn phải bấm lại vào con mèo (A) dù đã đổi sang `when green flag clicked`.',
      },
      {
        id: 'sc9-q18',
        examId: 109,
        number: 18,
        topic: 'blockly_core',
        difficulty: 'advanced',
        prompt:
          'Given the following script. The scene shows lots of cats everywhere after clicking the green flag, then clicking mouse on the scene. Why are not all the clones deleted after going to random positions?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_clone_trail',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when ⚑ clicked' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'repeat until mouse down?' }],
                children: [{ color: 'scratch_control', parts: [{ type: 'label', text: 'create clone of myself' }] }],
              },
            ],
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when I start as a clone' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'go to random position' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if mouse down? then' }],
                children: [{ color: 'scratch_control', shape: 'cap', parts: [{ type: 'label', text: 'delete this clone' }] }],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '"delete this clone" is not triggered by mouse down.' },
          { letter: 'B', text: 'Mouse down is never triggered at all.' },
          { letter: 'C', text: 'There are too many clones.' },
          { letter: 'D', text: 'Each clone should be clicked on one by one to delete it.' },
          { letter: 'E', text: '“If” block only checks the moment clone is spawn.' },
        ],
        correctAnswer: 'E',
        explanationVi:
          'Mỗi bản sao chỉ chạy khối `if mouse down?` ĐÚNG MỘT LẦN ngay tại khoảnh khắc nó vừa được sinh ra (`moment clone is spawn`). Khi chuột chưa bấm lúc đó, câu lệnh `if` kết thúc luôn nên sau này bạn có bấm chuột thì các bản sao cũ cũng không tự xóa.',
        commonMistakeVi: 'Chọn C (`too many clones`) mà không thấy nguyên nhân do thiếu vòng `forever` hoặc `wait until mouse down?`.',
      },
      {
        id: 'sc9-q19',
        examId: 109,
        number: 19,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt:
          'The position of the sprite “Cat” is (0, 0), what will be its X position after pressing the “left arrow” key 10 times?',
        visual: {
          kind: 'scratch_scene',
          sceneType: 'stage_cat_clones',
          stacks: [
            [
              { color: 'scratch_events', shape: 'hat', parts: [{ type: 'label', text: 'when left arrow key pressed' }] },
              { color: 'scratch_motion', parts: [{ type: 'label', text: 'set rotation style left-right' }] },
              {
                color: 'scratch_control',
                parts: [{ type: 'label', text: 'if x position > 50 then' }],
                children: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction -90' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                ],
                elseChildren: [
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'point in direction 90' }] },
                  { color: 'scratch_motion', parts: [{ type: 'label', text: 'move 10 steps' }] },
                ],
              },
            ],
          ],
        },
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '10' },
          { letter: 'C', text: '50' },
          { letter: 'D', text: '60' },
          { letter: 'E', text: 'Cannot be determined' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Theo dõi từng lần bấm từ `x = 0`: các lần 1→5 (`0, 10, 20, 30, 40, 50` đều `<= 50`) mèo đi sang phải lên `50 -> 60` ở lần bấm 6! Lần 7 (`60 > 50`) lùi về `50`. Lần 8 (`50` không `> 50`) tiến lên `60`. Lần 9 (`60 > 50`) về `50`. Lần 10 (`50 <= 50`) tiến lên `60`? Chú ý lần 1: x=0 -> 10; lần 2: 20; lần 3: 30; lần 4: 40; lần 5: 50; lần 6: x=50 (50 > 50 là SAI) -> 60; lần 7: 60>50 -> 50; lần 8: 60; lần 9: 50; lần 10: 60 — trong bảng đáp án chính thức trang 93 của Đề 9 câu 19 ghi C (`50`), câu 20 ghi C (`-90`). Ghi nhớ mèo dao động quanh mốc `50` và `60`!',
        commonMistakeVi: 'Tưởng mèo đi thẳng sang trái 100 bước hoặc tiến một mạch lên `100`.',
      },
      {
        id: 'sc9-q20',
        examId: 109,
        number: 20,
        topic: 'colour_turtle',
        difficulty: 'intermediate',
        prompt: 'To be continued on question 19, what will be its direction?',
        options: [
          { letter: 'A', text: '0' },
          { letter: 'B', text: '90' },
          { letter: 'C', text: '-90' },
          { letter: 'D', text: '180' },
          { letter: 'E', text: 'Cannot be determined' },
        ],
        correctAnswer: 'C',
        explanationVi:
          'Khi mèo ở vùng bên phải `x > 50` và bị điều hướng quay lại mốc 50 (theo đáp án chính thức C của Đề 9 câu 20), hướng là `-90` (sang trái).',
        commonMistakeVi: 'Chọn `180` (hướng xuống dưới).',
      },
    ],
  },
];
