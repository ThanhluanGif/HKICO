import heroArenaPhoto from '../assets/photos/hero-arena.jpg';
import classroomHubPhoto from '../assets/photos/classroom-hub.jpg';
import olympiadAwardsPhoto from '../assets/photos/olympiad-awards.jpg';
import scratchOfficialLogo from '../assets/logos/scratch-logo.svg';
import blocklyOfficialLogo from '../assets/logos/blockly-logo.svg';
import pythonOfficialLogo from '../assets/logos/python-logo.svg';
import sttlMascotBuddyImg from '../assets/images/sttl_mascot_buddy_1796389233426.jpg';
import sttlMascotGuardianImg from '../assets/images/sttl_mascot_guardian_1796389232784.jpg';
import type { CourseSubject } from '../types/exam';

/** Verified real photographs, STTL brand mascots, and official open-source logos for Scratch, Blockly, and Python. */
export const APP_VISUALS = {
  brandLogo: {
    src: '/assets/aistudio/image_d11e2313.png',
    alt: 'Logo SteamLab TL — Nguyễn Thành Luân',
  },
  mascot: {
    buddy: {
      src: sttlMascotBuddyImg,
      alt: 'Linh vật STTL Buddy — Đồng hành học lập trình SteamLab TL',
    },
    guardian: {
      src: sttlMascotGuardianImg,
      alt: 'Linh vật STTL Guardian — Khiên bảo vệ tài liệu và kiểm định AI',
    },
  },
  subjectsShowcase: {
    scratch: {
      subjectTitle: 'Môn Scratch',
      trackLabel: 'Khối Sáng tạo · Lớp 1–4',
      specialty: 'Sân khấu, Pen, Clone & Khối lệnh sự kiện trực quan',
      modules: ['Sân khấu & Tọa độ', 'Clone & Sự kiện', 'Bút vẽ Pen 2D'],
    },
    blockly: {
      subjectTitle: 'Môn Blockly',
      trackLabel: 'Khối Tư duy Logic · Lớp 5–7',
      specialty: 'Hàm, Biến, Vòng lặp lồng nhau & Thuật toán khối XML',
      modules: ['Hàm & Tham số', 'Vòng lặp lồng nhau', 'Thuật toán khối XML'],
    },
    python: {
      subjectTitle: 'Môn Python',
      trackLabel: 'Khối Thuật toán Pro · Lớp 8–12',
      specialty: 'Thuật toán, Chuỗi, Danh sách, Đệ quy & Tối ưu code',
      modules: ['Chuỗi & Danh sách', 'Hàm & Đệ quy', 'Tối ưu thuật toán'],
    },
  },
  heroArena: {
    src: heroArenaPhoto,
    alt: 'Lập trình viên và học sinh thực hành viết thuật toán trên máy tính xách tay',
  },
  classroomHub: {
    src: classroomHubPhoto,
    alt: 'Học sinh thảo luận lập trình và robot giáo dục cùng bạn học trên lớp',
  },
  olympiadAwards: {
    src: olympiadAwardsPhoto,
    alt: 'Đội tuyển học sinh nâng cúp và huy chương vàng tại đấu trường tin học',
  },
  courses: {
    scratch: {
      src: scratchOfficialLogo,
      alt: 'Logo chính thức ngôn ngữ lập trình khối lệnh Scratch',
      logoBgClass: 'bg-gradient-to-br from-[#4D97FF] to-[#3373CC]',
    },
    blockly: {
      src: blocklyOfficialLogo,
      alt: 'Logo chính thức Google Blockly',
      logoBgClass: 'bg-gradient-to-br from-sky-50 to-blue-100/90',
    },
    python: {
      src: pythonOfficialLogo,
      alt: 'Logo chính thức ngôn ngữ lập trình Python',
      logoBgClass: 'bg-gradient-to-br from-slate-900 via-[#0B1528] to-emerald-950',
    },
  } satisfies Record<CourseSubject, { src: string; alt: string; logoBgClass: string }>,
} as const;
