import { BusinessLegalProfile, LegalDocumentId } from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './accountValidation';

export const DEFAULT_BUSINESS_LEGAL_PROFILE: BusinessLegalProfile = {
  businessName: 'HỘ KINH DOANH STEAMLAB TL — HKICO ARENA',
  businessType: 'Hộ kinh doanh cá thể',
  ownerFullName: 'Nguyễn Thành Luân',
  registrationNumber: '',
  taxCode: '',
  issuedDate: '',
  issuedBy: 'Phòng Tài chính - Kế hoạch / Cơ quan ĐKKD cấp huyện',
  businessAddress: 'Hà Nội, Việt Nam (Cập nhật số nhà/phường chính xác theo CCCD/ĐKKD)',
  hotline: '',
  contactEmail: BOOTSTRAPPED_ADMIN_EMAIL,
  supportHours: '08:00 – 21:30 (Thứ 2 – Chủ nhật)',
  websiteDomain: 'steamlabtl.online',
  serviceDescription:
    'Nền tảng giáo dục trực tuyến, ôn luyện kiến thức và thi thử Olympic Tin học Quốc tế HKICO (Scratch, Blockly, Python) dành cho học sinh và giáo viên.',
  moitNoticeNumber: '',
  updatedAt: '',
};

export interface LegalChecklistItem {
  id: string;
  title: string;
  description: string;
  passed: boolean;
  requiredForPortal: boolean;
}

export interface LegalChecklistReport {
  items: LegalChecklistItem[];
  passedCount: number;
  totalCount: number;
  readinessPercent: number;
  readyForRegistration: boolean;
}

export function sanitizeBusinessLegalProfile(raw: unknown): BusinessLegalProfile {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<BusinessLegalProfile>;
  const cleanStr = (v: unknown, fallback: string, maxLen = 200) => {
    if (typeof v !== 'string') return fallback;
    return v.trim().slice(0, maxLen);
  };

  return {
    businessName:
      cleanStr(input.businessName, DEFAULT_BUSINESS_LEGAL_PROFILE.businessName, 160) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.businessName,
    businessType:
      cleanStr(input.businessType, DEFAULT_BUSINESS_LEGAL_PROFILE.businessType, 80) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.businessType,
    ownerFullName:
      cleanStr(input.ownerFullName, DEFAULT_BUSINESS_LEGAL_PROFILE.ownerFullName, 120) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.ownerFullName,
    registrationNumber: cleanStr(input.registrationNumber, '', 64),
    taxCode: cleanStr(input.taxCode, '', 64),
    issuedDate: cleanStr(input.issuedDate, '', 40),
    issuedBy:
      cleanStr(input.issuedBy, DEFAULT_BUSINESS_LEGAL_PROFILE.issuedBy, 160) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.issuedBy,
    businessAddress:
      cleanStr(input.businessAddress, DEFAULT_BUSINESS_LEGAL_PROFILE.businessAddress, 240) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.businessAddress,
    hotline: cleanStr(input.hotline, '', 32),
    contactEmail:
      cleanStr(input.contactEmail, DEFAULT_BUSINESS_LEGAL_PROFILE.contactEmail, 160) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.contactEmail,
    supportHours:
      cleanStr(input.supportHours, DEFAULT_BUSINESS_LEGAL_PROFILE.supportHours, 100) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.supportHours,
    websiteDomain:
      cleanStr(input.websiteDomain, DEFAULT_BUSINESS_LEGAL_PROFILE.websiteDomain, 120) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.websiteDomain,
    serviceDescription:
      cleanStr(input.serviceDescription, DEFAULT_BUSINESS_LEGAL_PROFILE.serviceDescription, 400) ||
      DEFAULT_BUSINESS_LEGAL_PROFILE.serviceDescription,
    moitNoticeNumber: cleanStr(input.moitNoticeNumber, '', 64),
    updatedAt: cleanStr(input.updatedAt, '', 64),
  };
}

export function evaluateLegalComplianceChecklist(
  profile: BusinessLegalProfile
): LegalChecklistReport {
  const hasRealAddress =
    profile.businessAddress.trim().length >= 12 &&
    !profile.businessAddress.includes('Cập nhật số nhà');
  const hasValidPhone = profile.hotline.replace(/\D/g, '').length >= 9;
  const hasEmail = profile.contactEmail.includes('@') && profile.contactEmail.includes('.');
  const hasRegOrTax =
    profile.registrationNumber.trim().length >= 4 || profile.taxCode.trim().length >= 8;

  const items: LegalChecklistItem[] = [
    {
      id: 'owner_name',
      title: 'Tên Hộ kinh doanh & Chủ hộ đại diện',
      description: 'Công khai đầy đủ tên đơn vị và họ tên chủ hộ kinh doanh trên Footer.',
      passed: profile.businessName.trim().length >= 4 && profile.ownerFullName.trim().length >= 3,
      requiredForPortal: true,
    },
    {
      id: 'address',
      title: 'Địa chỉ trụ sở kinh doanh cụ thể',
      description: 'Ghi rõ số nhà/đường/phường/tỉnh khớp với hồ sơ đăng ký kinh doanh.',
      passed: hasRealAddress,
      requiredForPortal: true,
    },
    {
      id: 'contact',
      title: 'Số điện thoại Hotline & Email tiếp nhận chính thức',
      description: 'Bắt buộc để cơ quan quản lý và khách hàng liên hệ xác minh.',
      passed: hasValidPhone && hasEmail,
      requiredForPortal: true,
    },
    {
      id: 'terms_privacy',
      title: 'Điều khoản sử dụng & Chính sách bảo mật dữ liệu (NĐ 13/2023)',
      description: 'Hiển thị công khai tại Footer trước và sau khi đăng nhập.',
      passed: true,
      requiredForPortal: true,
    },
    {
      id: 'payment_policy',
      title: 'Minh bạch Giá gói dịch vụ & Chính sách Thanh toán VietQR',
      description: 'Công khai đơn vị tiền tệ VNĐ, quy trình chuyển khoản và kích hoạt.',
      passed: true,
      requiredForPortal: true,
    },
    {
      id: 'refund_complaint',
      title: 'Chính sách Hoàn tiền, Bảo hành & Giải quyết Khiếu nại',
      description: 'Quy định rõ thời hạn xử lý khiếu nại và điều kiện hoàn tiền.',
      passed: true,
      requiredForPortal: true,
    },
    {
      id: 'reg_tax_code',
      title: 'Số Giấy chứng nhận ĐKKD / Mã số thuế cá nhân',
      description: 'Điền ngay sau khi nhận Giấy chứng nhận ĐKKD từ Cổng dịch vụ công.',
      passed: hasRegOrTax,
      requiredForPortal: false,
    },
    {
      id: 'moit_notice',
      title: 'Số xác nhận Thông báo Website TMĐT (Bộ Công Thương)',
      description: 'Khai báo tại online.gov.vn sau khi có số ĐKKD & MST (nếu có bán gói trả phí trực tuyến).',
      passed: profile.moitNoticeNumber.trim().length >= 4,
      requiredForPortal: false,
    },
  ];

  const passedCount = items.filter((i) => i.passed).length;
  const totalCount = items.length;
  const requiredAllPassed = items.filter((i) => i.requiredForPortal).every((i) => i.passed);

  return {
    items,
    passedCount,
    totalCount,
    readinessPercent: Math.round((passedCount / totalCount) * 100),
    readyForRegistration: requiredAllPassed,
  };
}

export const LEGAL_DOCUMENT_TABS: ReadonlyArray<{
  id: LegalDocumentId;
  shortLabel: string;
  title: string;
}> = [
  {
    id: 'owner_info',
    shortLabel: 'Chủ sở hữu & ĐKKD',
    title: 'Thông tin Chủ sở hữu & Ngành nghề Kinh doanh',
  },
  {
    id: 'terms',
    shortLabel: 'Điều khoản sử dụng',
    title: 'Điều khoản Sử dụng & Quy chế Hoạt động Website',
  },
  {
    id: 'privacy',
    shortLabel: 'Bảo mật dữ liệu',
    title: 'Chính sách Bảo mật & Bảo vệ Dữ liệu Cá nhân',
  },
  {
    id: 'payment_policy',
    shortLabel: 'Thanh toán & Giao dịch',
    title: 'Chính sách Giá dịch vụ, Thanh toán & Kích hoạt',
  },
  {
    id: 'refund_complaint',
    shortLabel: 'Hoàn tiền & Khiếu nại',
    title: 'Chính sách Bảo hành dịch vụ, Hoàn tiền & Giải quyết Khiếu nại',
  },
];

export interface LegalDocumentSection {
  heading: string;
  paragraphs: string[];
}

export function buildLegalDocumentSections(
  docId: LegalDocumentId,
  profile: BusinessLegalProfile
): {
  title: string;
  subtitle: string;
  sections: LegalDocumentSection[];
} {
  const regLine = profile.registrationNumber
    ? `Số Giấy chứng nhận ĐKKD: ${profile.registrationNumber}${
        profile.issuedDate ? ` · Cấp ngày: ${profile.issuedDate}` : ''
      }${profile.issuedBy ? ` · Nơi cấp: ${profile.issuedBy}` : ''}`
    : 'Trạng thái ĐKKD: Đang thực hiện thủ tục đăng ký Hộ kinh doanh cá thể tại cơ quan đăng ký kinh doanh có thẩm quyền.';
  const taxLine = profile.taxCode
    ? `Mã số thuế: ${profile.taxCode}`
    : 'Mã số thuế: Sẽ được cập nhật công khai ngay khi cơ quan Thuế cấp mã số hộ kinh doanh.';
  const contactLine = `Hotline hỗ trợ: ${
    profile.hotline || 'Đang cập nhật số điện thoại trực tiếp'
  } · Email: ${profile.contactEmail} · Giờ làm việc: ${profile.supportHours}.`;

  switch (docId) {
    case 'owner_info':
      return {
        title: 'Thông tin Chủ sở hữu & Đơn vị Vận hành Website',
        subtitle: `Công bố minh bạch theo quy định tại Điều 27 Nghị định 52/2013/NĐ-CP (sửa đổi bởi Nghị định 85/2021/NĐ-CP).`,
        sections: [
          {
            heading: '1. Đơn vị sở hữu & vận hành',
            paragraphs: [
              `Tên đơn vị: ${profile.businessName}`,
              `Loại hình: ${profile.businessType}`,
              `Người đại diện / Chủ hộ kinh doanh: ${profile.ownerFullName}`,
              regLine,
              taxLine,
              `Địa chỉ trụ sở: ${profile.businessAddress}`,
              `Tên miền hoạt động: ${profile.websiteDomain}`,
            ],
          },
          {
            heading: '2. Ngành nghề & Phạm vi cung cấp dịch vụ',
            paragraphs: [
              profile.serviceDescription,
              'Nền tảng cung cấp hệ thống bài giảng, kho đề thi chuẩn HKICO (Scratch, Blockly, Python), công cụ chấm điểm tự động, trợ lý học tập AI và quản lý lớp học dành cho giáo viên & học sinh.',
            ],
          },
          {
            heading: '3. Đầu mối liên hệ xác minh',
            paragraphs: [
              contactLine,
              profile.moitNoticeNumber
                ? `Số xác nhận Thông báo Website với Bộ Công Thương: ${profile.moitNoticeNumber}`
                : 'Hồ sơ thông báo Website cung cấp dịch vụ trực tuyến đang được chuẩn hóa để nộp trên Cổng thông tin Quản lý hoạt động Thương mại điện tử (online.gov.vn) ngay sau khi hoàn tất ĐKKD.',
            ],
          },
        ],
      };

    case 'terms':
      return {
        title: 'Điều khoản Sử dụng & Quy chế Hoạt động Website',
        subtitle: `Áp dụng cho toàn bộ học sinh, phụ huynh, giáo viên và khách truy cập nền tảng ${profile.businessName}.`,
        sections: [
          {
            heading: '1. Phạm vi áp dụng & Đối tượng tham gia',
            paragraphs: [
              'Khi truy cập hoặc sử dụng các dịch vụ ôn luyện, thi thử, tài liệu số và cửa hàng Xu trên website, người dùng (hoặc phụ huynh/người giám hộ đối với học sinh dưới 16 tuổi) đồng ý tuân thủ các điều khoản dưới đây.',
              'Chế độ Khách dùng thử cho phép trải nghiệm giới hạn số bài thi, chuyên đề mẫu và lượt hỏi AI trước khi quyết định đăng ký tài khoản hoặc nạp Xu.',
            ],
          },
          {
            heading: '2. Quyền và nghĩa vụ của Người sử dụng',
            paragraphs: [
              'Học sinh và giáo viên cam kết bảo mật Mã học sinh, mật khẩu, tài khoản Google được phân quyền và không chia sẻ tài khoản cho bên thứ ba sử dụng sai mục đích.',
              'Nghiêm cấm sao chép, trích xuất hàng loạt, phát tán trái phép đề thi, tài liệu PDF có bản quyền hoặc tìm cách can thiệp vào hệ thống tính điểm, ví Xu và bảo mật máy chủ.',
            ],
          },
          {
            heading: '3. Quyền và trách nhiệm của Đơn vị vận hành',
            paragraphs: [
              `${profile.businessName} có trách nhiệm duy trì hệ thống ổn định, bảo mật dữ liệu học tập, cung cấp đúng quyền lợi các gói ôn tập đã kích hoạt và hỗ trợ kỹ thuật kịp thời trong khung giờ ${profile.supportHours}.`,
              'Đơn vị có quyền tạm khóa tài khoản nếu phát hiện hành vi gian lận giao dịch, spam hệ thống hoặc xâm phạm bản quyền tài liệu.',
            ],
          },
        ],
      };

    case 'privacy':
      return {
        title: 'Chính sách Bảo mật & Bảo vệ Dữ liệu Cá nhân',
        subtitle: 'Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân và bảo vệ người học trực tuyến.',
        sections: [
          {
            heading: '1. Mục đích và phạm vi thu thập thông tin',
            paragraphs: [
              'Hệ thống chỉ thu thập các thông tin cần thiết để tổ chức lớp học và lưu kết quả ôn luyện: Họ tên, tên trường, khối lớp, Mã học sinh/Mã giáo viên, email liên hệ (nếu có), lịch sử làm bài và lịch sử giao dịch gói học.',
              'Đối với khách truy cập ẩn danh, website chỉ ghi nhận định danh phiên tạm và bộ đếm lượt truy cập theo khung giờ để cải thiện chất lượng phục vụ.',
            ],
          },
          {
            heading: '2. Bảo vệ dữ liệu học sinh dưới 16 tuổi',
            paragraphs: [
              'Tài khoản học sinh được tạo và quản lý bởi giáo viên phụ trách lớp hoặc quản trị viên dưới sự đồng ý của phụ huynh/nhà trường. Dữ liệu học tập không được bán, chia sẻ hay chuyển giao cho bên thứ ba vì mục đích quảng cáo.',
            ],
          },
          {
            heading: '3. Lưu trữ, bảo mật & quyền của chủ thể dữ liệu',
            paragraphs: [
              'Mật khẩu học sinh được băm một chiều (SHA-256) trước khi lưu trữ; kết nối sử dụng giao thức mã hóa HTTPS và phân quyền nghiêm ngặt theo vai trò trên máy chủ.',
              `Người dùng có quyền yêu cầu xem, chỉnh sửa hoặc xóa dữ liệu cá nhân bất kỳ lúc nào qua email ${profile.contactEmail} hoặc Hotline ${profile.hotline || '(liên hệ qua Chatbot/Email)'}.`,
            ],
          },
        ],
      };

    case 'payment_policy':
      return {
        title: 'Chính sách Giá dịch vụ, Thanh toán & Kích hoạt',
        subtitle: 'Minh bạch thông tin giao dịch điện tử bằng đồng Việt Nam (VNĐ).',
        sections: [
          {
            heading: '1. Bảng giá niêm yết & Đơn vị tiền tệ',
            paragraphs: [
              'Tất cả các gói nạp Xu HKICO và gói mở khóa khóa học/tài liệu được niêm yết công khai bằng đồng Việt Nam (VNĐ) ngay tại Cửa hàng Xu trên website trước khi người dùng tạo lệnh thanh toán.',
              'Người dùng có thể nạp Xu để quy đổi sang Vé luyện tập (24 giờ, 7 ngày, 30 ngày), lượt AI Gia sư Pro, hoặc mở khóa tài liệu chuyên đề.',
            ],
          },
          {
            heading: '2. Phương thức thanh toán hợp lệ',
            paragraphs: [
              'Thanh toán qua chuyển khoản ngân hàng quét mã VietQR / SePay đúng số tiền và nội dung chuyển khoản (mã đơn hàng) hiển thị trên màn hình.',
              'Khi hệ thống nhận được xác nhận biến động số dư từ ngân hàng đối tác, Xu hoặc gói học tương ứng sẽ được cộng tự động trong 5–30 giây. Trường hợp cần đối soát thủ công, Superadmin xử lý trong tối đa 15–60 phút giờ làm việc.',
            ],
          },
          {
            heading: '3. Xác nhận giao dịch & Lưu trữ chứng từ',
            paragraphs: [
              'Mọi đơn hàng đều lưu trạng thái rõ ràng ("Chờ thanh toán", "Đã thanh toán", "Đã hủy"), mã tham chiếu giao dịch ngân hàng và thời gian kích hoạt ngay trong mục Lịch sử giao dịch của người dùng.',
            ],
          },
        ],
      };

    case 'refund_complaint':
      return {
        title: 'Chính sách Bảo hành dịch vụ, Hoàn tiền & Giải quyết Khiếu nại',
        subtitle: 'Cam kết bảo vệ quyền lợi chính đáng của học sinh, phụ huynh và giáo viên.',
        sections: [
          {
            heading: '1. Chính sách bảo hành & hoàn tiền 100%',
            paragraphs: [
              'Người dùng được hoàn tiền 100% hoặc cấp bù đầy đủ giá trị gói học trong các trường hợp: (a) Chuyển khoản thành công nhưng hệ thống lỗi kỹ thuật không kích hoạt được dịch vụ sau 24 giờ; (b) Thanh toán trùng lặp nhiều lần cho cùng một đơn hàng; (c) Chuyển sai số tiền/dư tiền cần hoàn trả phần chênh lệch.',
              'Thời gian xử lý hoàn tiền qua chuyển khoản ngân hàng: trong vòng 1–3 ngày làm việc kể từ khi xác minh giao dịch hợp lệ.',
            ],
          },
          {
            heading: '2. Quy trình tiếp nhận & giải quyết khiếu nại',
            paragraphs: [
              `Bước 1 — Tiếp nhận: Người dùng gửi phản ánh qua Kênh Đánh giá 1–5★ (các đánh giá dưới 3★ được hệ thống tự động hỏi thăm ngay), Hộp thư Chatbot, Email ${profile.contactEmail} hoặc Hotline ${profile.hotline || 'hỗ trợ trực tuyến'}.`,
              'Bước 2 — Phản hồi & Xác minh: Bộ phận chăm sóc khách hàng phản hồi trong vòng 2–12 giờ (tối đa 24 giờ làm việc) để kiểm tra mã đơn hàng, ảnh chụp giao dịch hoặc lỗi tài khoản.',
              'Bước 3 — Khắc phục & Bồi hoàn: Cấp lại quyền truy cập, cộng bù Xu/thời hạn sử dụng hoặc hoàn tiền theo thỏa thuận minh bạch với khách hàng.',
            ],
          },
        ],
      };
  }
}
