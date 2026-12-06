import { CourseSubject, TopicCategory } from '../types/exam';

export const KUDO_EMOJI_OPTIONS = ['🌟', '👏', '❤️', '🚀', '🏆'] as const;

export const KUDO_PRESET_MESSAGES = [
  'Con cố gắng rất tốt tuần này, bố/mẹ rất tự hào!',
  'Hoan hô tinh thần kiên trì làm lại đến khi hiểu bài!',
  'Tiếp tục giữ vững thói quen học mỗi ngày con nhé!',
];

export function sanitizeKudoInput(
  rawMessage: string,
  rawEmoji: string
): { ok: true; message: string; emoji: string } | { ok: false; errorVi: string } {
  const cleanMsg = rawMessage.replace(/\s+/g, ' ').trim();
  if (cleanMsg.length < 2) {
    return { ok: false, errorVi: 'Lời khích lệ cần ít nhất 2 ký tự.' };
  }
  const message = cleanMsg.slice(0, 200);
  const emoji = KUDO_EMOJI_OPTIONS.includes(
    rawEmoji as (typeof KUDO_EMOJI_OPTIONS)[number]
  )
    ? rawEmoji
    : '🌟';
  return { ok: true, message, emoji };
}

export function generateHomeConversationPrompts(params: {
  weakTopic?: TopicCategory | null;
  subject?: CourseSubject;
}): string[] {
  const topicPrompts: Partial<Record<TopicCategory, string>> = {
    loops:
      'Tuần này con học về "Vòng lặp" — con có thể kể cho bố/mẹ một việc hằng ngày lặp đi lặp lại giống vòng lặp trong máy tính không?',
    lists:
      'Với chủ đề "Danh sách", con hãy thử đóng vai người sắp xếp hộp đồ chơi và giải thích cách tìm món thứ 3 cho bố/mẹ nghe nhé.',
    text:
      'Khi xử lý chuỗi chữ cái, con thấy bước nào dễ nhầm nhất? Bố/mẹ cùng thử đếm ký tự một từ vui với con nhé!',
    logic:
      'Trong trò chơi "Nếu ... thì ..." (Điều kiện), nếu trời mưa thì nhà mình mang ô — con đặt thử 1 quy tắc logic cho buổi tối nay nhé!',
    math:
      'Bài toán logic tuần này có câu nào khiến con phải thử lại nhiều lần không? Bố/mẹ rất thích nghe cách con suy luận!',
    functions:
      'Nếu coi mỗi việc buổi sáng (đánh răng, thay đồ) là một "Hàm", con sẽ đặt tên các hàm đó là gì cho dễ nhớ?',
  };

  const specific = params.weakTopic ? topicPrompts[params.weakTopic] : undefined;
  const subjectLabel =
    params.subject === 'scratch'
      ? 'Scratch'
      : params.subject === 'python'
      ? 'Python'
      : 'Blockly';

  return [
    specific ||
      `Tuần này trên ${subjectLabel}, có bài nào khiến con nghĩ lâu nhưng giải xong thấy rất vui không?`,
    'Hôm nay con thích chi tiết nào nhất lúc tự sửa được một lỗi sai trong bài?',
    'Bố/mẹ không cần biết lập trình nhưng rất muốn nghe con dạy lại 1 khái niệm con vừa học hôm nay trong 1 phút!',
  ];
}
