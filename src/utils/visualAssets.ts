import heroHkicoArenaImg from '../assets/images/hero_hkico_arena_1796053778775.jpg';
import courseScratchBannerImg from '../assets/images/course_scratch_banner_1796053779774.jpg';
import courseBlocklyBannerImg from '../assets/images/course_blockly_banner_1796053779657.jpg';
import coursePythonBannerImg from '../assets/images/course_python_banner_1796053781959.jpg';
import classroomHubBannerImg from '../assets/images/classroom_hub_banner_1796053783313.jpg';
import olympiadAwardsBannerImg from '../assets/images/olympiad_awards_banner_1796053782530.jpg';
import type { CourseSubject } from '../types/exam';

export const APP_VISUALS = {
  brandLogo: {
    src: '/assets/aistudio/image_d11e2313.png',
    alt: 'Logo SteamLab TL — Nguyễn Thành Luân',
  },
  heroArena: {
    src: heroHkicoArenaImg,
    alt: 'Phòng luyện thi Olympic Tin học Quốc tế HKICO hiện đại với học sinh đang giải thuật toán trên máy tính',
  },
  classroomHub: {
    src: classroomHubBannerImg,
    alt: 'Giáo viên hướng dẫn học sinh thảo luận và luyện thi tin học theo lớp học',
  },
  olympiadAwards: {
    src: olympiadAwardsBannerImg,
    alt: 'Huy chương Vàng, Bạc, Đồng kỳ thi Olympic Tin học Quốc tế HKICO',
  },
  courses: {
    scratch: {
      src: courseScratchBannerImg,
      alt: 'Minh họa khóa học lập trình khối lệnh trực quan HKICO Scratch dành cho học sinh lớp 2 đến 4',
    },
    blockly: {
      src: courseBlocklyBannerImg,
      alt: 'Minh họa khóa học lập trình tư duy thuật toán HKICO Blockly dành cho học sinh lớp 5 đến 7',
    },
    python: {
      src: coursePythonBannerImg,
      alt: 'Minh họa khóa học lập trình thuật toán và cấu trúc dữ liệu HKICO Python dành cho học sinh lớp 8 đến 12',
    },
  } satisfies Record<CourseSubject, { src: string; alt: string }>,
} as const;
