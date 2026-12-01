import heroArenaPhoto from '../assets/photos/hero-arena.jpg';
import classroomHubPhoto from '../assets/photos/classroom-hub.jpg';
import olympiadAwardsPhoto from '../assets/photos/olympiad-awards.jpg';
import scratchOfficialLogo from '../assets/logos/scratch-logo.svg';
import blocklyOfficialLogo from '../assets/logos/blockly-logo.svg';
import pythonOfficialLogo from '../assets/logos/python-logo.svg';
import type { CourseSubject } from '../types/exam';

/** Verified real photographs and official open-source logos for Scratch, Blockly, and Python. */
export const APP_VISUALS = {
  brandLogo: {
    src: '/assets/aistudio/image_d11e2313.png',
    alt: 'Logo SteamLab TL — Nguyễn Thành Luân',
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
