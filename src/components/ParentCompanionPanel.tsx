import React, { useMemo, useState } from 'react';
import { Heart, MessageCircleHeart, Send, Sparkles } from 'lucide-react';
import {
  CourseSubject,
  StudentKudoDoc,
  TopicCategory,
  UserAccountDoc,
  UserRole,
} from '../types/exam';
import { sendStudentKudo } from '../services/kudosService';
import {
  generateHomeConversationPrompts,
  KUDO_EMOJI_OPTIONS,
  KUDO_PRESET_MESSAGES,
} from '../utils/parentCompanionUtils';

interface ParentCompanionPanelProps {
  linkedStudent: UserAccountDoc;
  parentUid: string;
  parentName: string;
  senderRole?: UserRole;
  weakTopic?: TopicCategory | null;
  subject?: CourseSubject;
  kudos: StudentKudoDoc[];
  onKudoSent: (created: StudentKudoDoc) => void;
}

export const ParentCompanionPanel: React.FC<ParentCompanionPanelProps> = ({
  linkedStudent,
  parentUid,
  parentName,
  senderRole = 'parent',
  weakTopic,
  subject = 'blockly',
  kudos,
  onKudoSent,
}) => {
  const [emoji, setEmoji] = useState<string>('🌟');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const prompts = useMemo(
    () => generateHomeConversationPrompts({ weakTopic, subject }),
    [weakTopic, subject]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setNotice(null);
    const res = await sendStudentKudo({
      studentUid: linkedStudent.uid,
      senderUid: parentUid,
      senderName: parentName,
      senderRole,
      message,
      emoji,
    });
    setSending(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.errorVi });
      return;
    }
    onKudoSent(res.kudo);
    setMessage('');
    setNotice({
      type: 'ok',
      text: `Đã gửi lời khích lệ tới ${linkedStudent.displayName}!`,
    });
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Code-free Home Prompts */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-bold text-slate-900">
            Gợi ý trò chuyện cùng con tại nhà
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Không cần biết lập trình — phụ huynh có thể hỏi con một trong 3 câu gợi mở sau:
        </p>
        <ul className="space-y-2 text-xs text-slate-700">
          {prompts.map((p, idx) => (
            <li
              key={idx}
              className="rounded-xl border border-amber-100 bg-amber-50/40 px-3 py-2 leading-relaxed"
            >
              “{p}”
            </li>
          ))}
        </ul>
      </section>

      {/* Send Short Encouragement Note */}
      <section className="rounded-2xl border border-rose-200 bg-rose-50/30 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-rose-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Gửi khoảnh khắc ghi nhận cho {linkedStudent.displayName}
          </h2>
        </div>

        <form onSubmit={(e) => void handleSend(e)} className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {KUDO_EMOJI_OPTIONS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`rounded-lg px-2.5 py-1 text-base border cursor-pointer ${
                  emoji === em
                    ? 'border-rose-500 bg-rose-100'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {KUDO_PRESET_MESSAGES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setMessage(preset)}
                className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-rose-50 cursor-pointer text-left"
              >
                + {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Viết lời động viên ngắn (tối đa 200 ký tự)..."
              maxLength={200}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || message.trim().length < 2}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {sending ? 'Đang gửi' : 'Gửi'}
            </button>
          </div>
          {notice && (
            <p
              className={`text-xs font-medium ${
                notice.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {notice.text}
            </p>
          )}
        </form>

        {kudos.length > 0 && (
          <div className="pt-2 border-t border-rose-100 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <MessageCircleHeart className="h-3.5 w-3.5 text-rose-500" />
              Lời khích lệ gần đây:
            </div>
            {kudos.slice(0, 3).map((k) => (
              <div
                key={k.id}
                className="rounded-lg bg-white border border-rose-100 px-2.5 py-1.5 text-xs text-slate-700"
              >
                <span className="mr-1.5">{k.emoji}</span>
                <span>{k.message}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
