import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'nluan5517@gmail.com';

interface IncomingChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface StudentChatContext {
  name?: string;
  studentCode?: string;
  school?: string;
  grade?: string;
  isSignedIn?: boolean;
}

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý Hỗ trợ Học tập & Liên hệ chính thức của nền tảng luyện thi HKICO Blockly Arena (kết nối trực tiếp với Quản trị viên / Giáo viên qua email ${ADMIN_EMAIL}).

Thông tin chính xác về hệ thống:
1. Đăng nhập học sinh:
   - Học sinh đăng nhập bằng Mã học sinh do giáo viên cấp (định dạng ví dụ: TE-013575) và Mật khẩu.
   - Mật khẩu mặc định khi tạo mới hoặc khi thầy cô reset thường là: Teky@123 (nếu học sinh không đổi riêng).
   - Đăng nhập Google trên màn hình chỉ dành riêng cho Quản trị viên (${ADMIN_EMAIL}).
   - Nếu học sinh quên mật khẩu, bị tạm khóa hoặc chưa có mã học sinh, hãy hướng dẫn bấm nút "Gửi tin nhắn tới Admin" ngay trong cửa sổ chat này (nếu đã đăng nhập) hoặc bấm "Gửi qua Email (${ADMIN_EMAIL})" để được hỗ trợ mở lại nhanh.

2. Cấu trúc đề thi & chấm điểm HKICO Blockly:
   - Gồm 9 đề thi chuẩn (176 câu hỏi) theo tài liệu HKICO Blockly chính thức (Vòng Sơ loại & Vòng Chung kết Quốc gia).
   - Có 2 chế độ: "Ôn tập" (kiểm tra đáp án & giải thích chi tiết từng câu ngay lập tức) và "Thi thử tính giờ" (áp lực thời gian thực, tự động nộp bài khi hết giờ).
   - Công thức chấm điểm HKICO: Mỗi câu đúng +4 điểm, bỏ trống 0 điểm, sai -1 điểm; các đề có điểm nền (base points) theo từng vòng để không bị âm điểm.
   - Sau khi nộp bài, hệ thống tự động phân tích lỗi sai theo 9 chuyên đề (Vòng lặp, Danh sách, Xử lý chuỗi, Logic & Điều kiện, Toán học, Biến, Hàm, Màu sắc & Hình vẽ, Kiến trúc Blockly/XML) và tạo bộ câu hỏi "Luyện điểm yếu thông minh".

3. Hồ sơ số & Lộ trình khóa học:
   - Mỗi tài khoản có Hồ sơ số riêng với 8 Avatar cá nhân hóa, chuỗi ngày học tập, nhắc nhở học tập theo mục tiêu hàng ngày, và bảng xếp hạng lọc riêng thí sinh làm bài trên ứng dụng.
   - Khóa học Blockly đang mở đầy đủ. Các khóa học tiếp theo gồm Scratch và Python đang được thầy cô chuẩn bị tài liệu và sẽ mở dần trên chính hồ sơ số của học sinh.

Phong cách trả lời:
- Trả lời bằng tiếng Việt rõ ràng, thân thiện với cả học sinh tiểu học/THCS và phụ huynh, ngắn gọn đi thẳng vào ý chính (dùng gạch đầu dòng gọn gàng khi cần).
- Nếu người dùng cần Admin xử lý trực tiếp (xin cấp mã mới, reset mật khẩu, góp ý đề thi, trao đổi lịch học với phụ huynh), nhắc họ có thể nhắn trực tiếp ở mục "Nhắn Admin" hoặc gửi email tới ${ADMIN_EMAIL} ngay trong hộp thoại này.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/support-chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: `Trợ lý tự động tạm thời chưa sẵn sàng. Bạn vui lòng nhắn trực tiếp trong mục Liên hệ Admin hoặc gửi email về ${ADMIN_EMAIL}.`,
      });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages)
      ? (req.body.messages as IncomingChatTurn[])
      : [];
    const cleanedMessages = rawMessages
      .filter(
        (m): m is IncomingChatTurn =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-14)
      .map((m) => ({
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: m.text.trim().slice(0, 1500) }],
      }));

    if (cleanedMessages.length === 0) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
      return;
    }

    const ctx = (req.body?.studentContext ?? {}) as StudentChatContext;
    const contextSummary = ctx.isSignedIn
      ? `\n\nNgữ cảnh người đang chat: Học sinh "${String(ctx.name ?? '').slice(0, 80)}" (Mã: ${String(ctx.studentCode ?? 'N/A').slice(0, 32)}, Khối: ${String(ctx.grade ?? '').slice(0, 32)}, Trường: ${String(ctx.school ?? '').slice(0, 100)}).`
      : '\n\nNgữ cảnh người đang chat: Người dùng ở màn hình đăng nhập (chưa đăng nhập vào tài khoản).';

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: cleanedMessages,
        config: {
          systemInstruction: `${SYSTEM_INSTRUCTION}${contextSummary}\n\nHãy trả lời súc tích dưới 180 từ.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: `Trợ lý chưa tạo được phản hồi. Bạn có thể gửi tin nhắn trực tiếp hoặc email về ${ADMIN_EMAIL}.`,
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (error) {
      console.error('Support chat Gemini API error:', error);
      res.status(502).json({
        error: `Không thể kết nối Trợ lý AI ngay lúc này. Bạn hãy chuyển sang gửi tin nhắn trực tiếp hoặc email tới ${ADMIN_EMAIL}.`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HKICO Blockly Arena server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
