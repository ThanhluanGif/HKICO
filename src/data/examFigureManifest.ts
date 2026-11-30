import type { OptionLetter } from '../types/exam';

export interface QuestionPdfFigures {
  figures: string[];
  optionImages?: Partial<Record<OptionLetter, string>>;
}

export const EXAM_FIGURE_MANIFEST: Record<string, QuestionPdfFigures> = {
  "sc1-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_87.png"
    ]
  },
  "sc1-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_88.png"
    ]
  },
  "sc1-q4": {
    "figures": [
      "/assets/exam-figures/scratch/img_91.png"
    ]
  },
  "sc1-q5": {
    "figures": [
      "/assets/exam-figures/scratch/img_92.png"
    ]
  },
  "sc1-q6": {
    "figures": [
      "/assets/exam-figures/scratch/img_95.png"
    ]
  },
  "sc1-q7": {
    "figures": [
      "/assets/exam-figures/scratch/img_96.png"
    ]
  },
  "sc1-q8": {
    "figures": [
      "/assets/exam-figures/scratch/img_99.png"
    ]
  },
  "sc1-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_100.png"
    ]
  },
  "sc1-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_101.png"
    ]
  },
  "sc1-q11": {
    "figures": [
      "/assets/exam-figures/scratch/img_104.png"
    ]
  },
  "sc1-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_105.png"
    ]
  },
  "sc1-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_106.png",
      "/assets/exam-figures/scratch/img_110.png",
      "/assets/exam-figures/scratch/img_112.png",
      "/assets/exam-figures/scratch/img_115.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_109.png",
      "B": "/assets/exam-figures/scratch/img_111.png",
      "C": "/assets/exam-figures/scratch/img_113.png",
      "D": "/assets/exam-figures/scratch/img_114.png"
    }
  },
  "sc1-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_116.png"
    ]
  },
  "sc1-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_119.png"
    ]
  },
  "sc1-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_122.png"
    ]
  },
  "sc1-q19": {
    "figures": [
      "/assets/exam-figures/scratch/img_123.png"
    ],
    "optionImages": {
      "D": "/assets/exam-figures/scratch/img_124.png"
    }
  },
  "sc1-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_123.png",
      "/assets/exam-figures/scratch/img_128.png",
      "/assets/exam-figures/scratch/img_130.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_127.png",
      "C": "/assets/exam-figures/scratch/img_129.png"
    }
  },
  "sc2-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_133.png",
      "/assets/exam-figures/scratch/img_135.png",
      "/assets/exam-figures/scratch/img_137.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_134.png",
      "C": "/assets/exam-figures/scratch/img_136.png",
      "E": "/assets/exam-figures/scratch/img_138.png"
    }
  },
  "sc2-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_141.png"
    ]
  },
  "sc2-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_142.png"
    ]
  },
  "sc2-q4": {
    "figures": [
      "/assets/exam-figures/scratch/img_143.png"
    ]
  },
  "sc2-q5": {
    "figures": [
      "/assets/exam-figures/scratch/img_143.png"
    ]
  },
  "sc2-q6": {
    "figures": [
      "/assets/exam-figures/scratch/img_146.png"
    ]
  },
  "sc2-q7": {
    "figures": [
      "/assets/exam-figures/scratch/img_149.png"
    ]
  },
  "sc2-q8": {
    "figures": [
      "/assets/exam-figures/scratch/img_150.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_151.png",
      "B": "/assets/exam-figures/scratch/img_152.png",
      "C": "/assets/exam-figures/scratch/img_153.png",
      "D": "/assets/exam-figures/scratch/img_154.png"
    }
  },
  "sc2-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_157.png"
    ]
  },
  "sc2-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_158.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/scratch/img_161.png"
    }
  },
  "sc2-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_162.png"
    ]
  },
  "sc2-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_163.png"
    ]
  },
  "sc2-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_166.png"
    ]
  },
  "sc2-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_166.png"
    ]
  },
  "sc2-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_168.png",
      "/assets/exam-figures/scratch/img_161.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_167.png",
      "C": "/assets/exam-figures/scratch/img_169.png"
    }
  },
  "sc2-q18": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_172.png",
      "B": "/assets/exam-figures/scratch/img_173.png",
      "C": "/assets/exam-figures/scratch/img_174.png",
      "D": "/assets/exam-figures/scratch/img_175.png",
      "E": "/assets/exam-figures/scratch/img_176.png"
    }
  },
  "sc2-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_177.png"
    ]
  },
  "sc3-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_180.png"
    ]
  },
  "sc3-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_181.png"
    ]
  },
  "sc3-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_182.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_185.png",
      "B": "/assets/exam-figures/scratch/img_186.png",
      "C": "/assets/exam-figures/scratch/img_187.png",
      "D": "/assets/exam-figures/scratch/img_188.png"
    }
  },
  "sc3-q4": {
    "figures": [
      "/assets/exam-figures/scratch/img_189.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/scratch/img_190.png"
    }
  },
  "sc3-q6": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_193.png",
      "B": "/assets/exam-figures/scratch/img_194.png",
      "C": "/assets/exam-figures/scratch/img_195.png",
      "D": "/assets/exam-figures/scratch/img_196.png"
    }
  },
  "sc3-q7": {
    "figures": [
      "/assets/exam-figures/scratch/img_197.png",
      "/assets/exam-figures/scratch/img_199.png",
      "/assets/exam-figures/scratch/img_203.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_198.png",
      "C": "/assets/exam-figures/scratch/img_202.png"
    }
  },
  "sc3-q8": {
    "figures": [
      "/assets/exam-figures/scratch/img_204.png"
    ]
  },
  "sc3-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_204.png"
    ]
  },
  "sc3-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_204.png"
    ]
  },
  "sc3-q11": {
    "figures": [
      "/assets/exam-figures/scratch/img_204.png"
    ]
  },
  "sc3-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_208.png",
      "/assets/exam-figures/scratch/img_210.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_207.png",
      "C": "/assets/exam-figures/scratch/img_209.png"
    }
  },
  "sc3-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_211.png"
    ]
  },
  "sc3-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_214.png"
    ]
  },
  "sc3-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_215.png"
    ]
  },
  "sc3-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_218.png"
    ]
  },
  "sc3-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_219.png"
    ]
  },
  "sc3-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_220.png"
    ]
  },
  "sc3-q19": {
    "figures": [
      "/assets/exam-figures/scratch/img_223.png"
    ]
  },
  "sc3-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_224.png"
    ]
  },
  "sc4-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_227.png"
    ]
  },
  "sc4-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_228.png"
    ]
  },
  "sc4-q4": {
    "figures": [
      "/assets/exam-figures/scratch/img_231.png",
      "/assets/exam-figures/scratch/img_233.png",
      "/assets/exam-figures/scratch/img_235.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_232.png",
      "C": "/assets/exam-figures/scratch/img_234.png",
      "D": "/assets/exam-figures/scratch/img_235.png"
    }
  },
  "sc4-q5": {
    "figures": [
      "/assets/exam-figures/scratch/img_236.png",
      "/assets/exam-figures/scratch/img_241.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_239.png",
      "B": "/assets/exam-figures/scratch/img_240.png"
    }
  },
  "sc4-q6": {
    "figures": [
      "/assets/exam-figures/scratch/img_242.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_243.png",
      "B": "/assets/exam-figures/scratch/img_244.png",
      "C": "/assets/exam-figures/scratch/img_245.png"
    }
  },
  "sc4-q7": {
    "figures": [
      "/assets/exam-figures/scratch/img_248.png"
    ]
  },
  "sc4-q8": {
    "figures": [
      "/assets/exam-figures/scratch/img_248.png",
      "/assets/exam-figures/scratch/img_250.png",
      "/assets/exam-figures/scratch/img_254.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_249.png",
      "C": "/assets/exam-figures/scratch/img_253.png",
      "E": "/assets/exam-figures/scratch/img_255.png"
    }
  },
  "sc4-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_256.png",
      "/assets/exam-figures/scratch/img_260.png"
    ],
    "optionImages": {
      "B": "/assets/exam-figures/scratch/img_259.png"
    }
  },
  "sc4-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_261.png",
      "/assets/exam-figures/scratch/img_262.png",
      "/assets/exam-figures/scratch/img_265.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_263.png",
      "C": "/assets/exam-figures/scratch/img_264.png"
    }
  },
  "sc4-q11": {
    "figures": [
      "/assets/exam-figures/scratch/img_268.png",
      "/assets/exam-figures/scratch/img_271.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_269.png",
      "C": "/assets/exam-figures/scratch/img_270.png"
    }
  },
  "sc4-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_274.png"
    ]
  },
  "sc4-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_274.png",
      "/assets/exam-figures/scratch/img_276.png",
      "/assets/exam-figures/scratch/img_280.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_275.png",
      "C": "/assets/exam-figures/scratch/img_279.png"
    }
  },
  "sc4-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_274.png",
      "/assets/exam-figures/scratch/img_281.png",
      "/assets/exam-figures/scratch/img_282.png"
    ]
  },
  "sc4-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_285.png"
    ]
  },
  "sc4-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_285.png",
      "/assets/exam-figures/scratch/img_286.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_289.png",
      "C": "/assets/exam-figures/scratch/img_290.png",
      "D": "/assets/exam-figures/scratch/img_291.png"
    }
  },
  "sc4-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_285.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_292.png"
    }
  },
  "sc4-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_293.png"
    ],
    "optionImages": {
      "D": "/assets/exam-figures/scratch/img_294.png"
    }
  },
  "sc4-q19": {
    "figures": [
      "/assets/exam-figures/scratch/img_293.png",
      "/assets/exam-figures/scratch/img_297.png",
      "/assets/exam-figures/scratch/img_298.png"
    ],
    "optionImages": {
      "C": "/assets/exam-figures/scratch/img_299.png"
    }
  },
  "sc4-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_293.png"
    ]
  },
  "sc5-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_302.png"
    ]
  },
  "sc5-q7": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/scratch/img_306.png"
    }
  },
  "sc5-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_305.png"
    ]
  },
  "sc5-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_305.png"
    ]
  },
  "sc5-q11": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_309.png",
      "B": "/assets/exam-figures/scratch/img_310.png",
      "C": "/assets/exam-figures/scratch/img_311.png",
      "D": "/assets/exam-figures/scratch/img_312.png"
    }
  },
  "sc5-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_313.png"
    ]
  },
  "sc5-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_316.jpg"
    ]
  },
  "sc5-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_317.png"
    ]
  },
  "sc5-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_317.png"
    ]
  },
  "sc5-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_320.png"
    ]
  },
  "sc6-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_323.png"
    ]
  },
  "sc6-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_324.png",
      "/assets/exam-figures/scratch/img_325.png"
    ]
  },
  "sc6-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_326.png"
    ]
  },
  "sc6-q5": {
    "figures": [
      "/assets/exam-figures/scratch/img_329.jpg",
      "/assets/exam-figures/scratch/img_330.png",
      "/assets/exam-figures/scratch/img_332.png",
      "/assets/exam-figures/scratch/img_334.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_331.png",
      "C": "/assets/exam-figures/scratch/img_333.png"
    }
  },
  "sc6-q6": {
    "figures": [
      "/assets/exam-figures/scratch/img_329.jpg",
      "/assets/exam-figures/scratch/img_330.png",
      "/assets/exam-figures/scratch/img_338.png",
      "/assets/exam-figures/scratch/img_340.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_337.png",
      "C": "/assets/exam-figures/scratch/img_339.png"
    }
  },
  "sc6-q7": {
    "figures": [
      "/assets/exam-figures/scratch/img_343.png"
    ]
  },
  "sc6-q8": {
    "figures": [
      "/assets/exam-figures/scratch/img_344.png"
    ]
  },
  "sc6-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_345.png",
      "/assets/exam-figures/scratch/img_349.jpg",
      "/assets/exam-figures/scratch/img_350.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_348.jpg"
    }
  },
  "sc6-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_352.png",
      "/assets/exam-figures/scratch/img_354.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_351.png",
      "C": "/assets/exam-figures/scratch/img_353.png"
    }
  },
  "sc6-q11": {
    "figures": [
      "/assets/exam-figures/scratch/img_357.png"
    ]
  },
  "sc6-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_358.png"
    ]
  },
  "sc6-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_361.png",
      "/assets/exam-figures/scratch/img_365.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_362.png",
      "B": "/assets/exam-figures/scratch/img_363.png",
      "C": "/assets/exam-figures/scratch/img_364.png"
    }
  },
  "sc6-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_366.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_369.png"
    }
  },
  "sc6-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_370.png"
    ]
  },
  "sc6-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_371.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_372.png",
      "B": "/assets/exam-figures/scratch/img_373.png",
      "C": "/assets/exam-figures/scratch/img_374.png",
      "D": "/assets/exam-figures/scratch/img_375.png"
    }
  },
  "sc6-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_378.png"
    ]
  },
  "sc6-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_380.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_379.png",
      "C": "/assets/exam-figures/scratch/img_381.png"
    }
  },
  "sc6-q19": {
    "figures": [
      "/assets/exam-figures/scratch/img_384.png"
    ]
  },
  "sc6-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_384.png"
    ]
  },
  "sc7-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_387.png"
    ]
  },
  "sc7-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_388.png",
      "/assets/exam-figures/scratch/img_389.png",
      "/assets/exam-figures/scratch/img_391.png",
      "/assets/exam-figures/scratch/img_396.png",
      "/assets/exam-figures/scratch/img_395.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_390.png",
      "B": "/assets/exam-figures/scratch/img_391.png",
      "E": "/assets/exam-figures/scratch/img_394.png"
    }
  },
  "sc7-q4": {
    "figures": [
      "/assets/exam-figures/scratch/img_399.png"
    ]
  },
  "sc7-q5": {
    "figures": [
      "/assets/exam-figures/scratch/img_400.png"
    ]
  },
  "sc7-q6": {
    "figures": [
      "/assets/exam-figures/scratch/img_400.png",
      "/assets/exam-figures/scratch/img_404.png",
      "/assets/exam-figures/scratch/img_406.png",
      "/assets/exam-figures/scratch/img_410.png",
      "/assets/exam-figures/scratch/img_411.png",
      "/assets/exam-figures/scratch/img_412.png",
      "/assets/exam-figures/scratch/img_413.png",
      "/assets/exam-figures/scratch/img_414.png",
      "/assets/exam-figures/scratch/img_415.png",
      "/assets/exam-figures/scratch/img_418.png",
      "/assets/exam-figures/scratch/img_419.png",
      "/assets/exam-figures/scratch/img_420.png",
      "/assets/exam-figures/scratch/img_421.png",
      "/assets/exam-figures/scratch/img_422.png",
      "/assets/exam-figures/scratch/img_425.png",
      "/assets/exam-figures/scratch/img_427.png",
      "/assets/exam-figures/scratch/img_426.png",
      "/assets/exam-figures/scratch/img_428.png",
      "/assets/exam-figures/scratch/img_429.png",
      "/assets/exam-figures/scratch/img_432.png",
      "/assets/exam-figures/scratch/img_433.png",
      "/assets/exam-figures/scratch/img_436.png",
      "/assets/exam-figures/scratch/img_437.png",
      "/assets/exam-figures/scratch/img_438.png",
      "/assets/exam-figures/scratch/img_439.png",
      "/assets/exam-figures/scratch/img_440.png",
      "/assets/exam-figures/scratch/img_442.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_403.png",
      "C": "/assets/exam-figures/scratch/img_405.png",
      "E": "/assets/exam-figures/scratch/img_407.png",
      "D": "/assets/exam-figures/scratch/img_441.png"
    }
  },
  "sc7-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_445.png",
      "/assets/exam-figures/scratch/img_446.png",
      "/assets/exam-figures/scratch/img_447.png",
      "/assets/exam-figures/scratch/img_448.png",
      "/assets/exam-figures/scratch/img_449.png",
      "/assets/exam-figures/scratch/img_450.png",
      "/assets/exam-figures/scratch/img_453.png",
      "/assets/exam-figures/scratch/img_454.png",
      "/assets/exam-figures/scratch/img_455.png",
      "/assets/exam-figures/scratch/img_458.png"
    ]
  },
  "sc7-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_445.png",
      "/assets/exam-figures/scratch/img_446.png",
      "/assets/exam-figures/scratch/img_447.png",
      "/assets/exam-figures/scratch/img_448.png",
      "/assets/exam-figures/scratch/img_449.png",
      "/assets/exam-figures/scratch/img_450.png",
      "/assets/exam-figures/scratch/img_453.png",
      "/assets/exam-figures/scratch/img_454.png",
      "/assets/exam-figures/scratch/img_455.png",
      "/assets/exam-figures/scratch/img_458.png"
    ]
  },
  "sc8-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_461.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_462.png",
      "B": "/assets/exam-figures/scratch/img_463.png",
      "C": "/assets/exam-figures/scratch/img_464.png"
    }
  },
  "sc8-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_465.png",
      "/assets/exam-figures/scratch/img_466.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_467.png",
      "B": "/assets/exam-figures/scratch/img_468.png",
      "C": "/assets/exam-figures/scratch/img_469.png"
    }
  },
  "sc8-q9": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/scratch/img_474.png"
    }
  },
  "sc8-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_476.png",
      "/assets/exam-figures/scratch/img_478.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_475.png",
      "C": "/assets/exam-figures/scratch/img_477.png"
    }
  },
  "sc8-q11": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/scratch/img_479.png"
    }
  },
  "sc8-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_480.png"
    ]
  },
  "sc8-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_483.png"
    ]
  },
  "sc8-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_484.png"
    ]
  },
  "sc8-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_485.png"
    ]
  },
  "sc8-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_488.png"
    ]
  },
  "sc8-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_489.png"
    ]
  },
  "sc8-q19": {
    "figures": [
      "/assets/exam-figures/scratch/img_492.png"
    ]
  },
  "sc8-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_493.png"
    ]
  },
  "sc9-q1": {
    "figures": [
      "/assets/exam-figures/scratch/img_496.png"
    ]
  },
  "sc9-q2": {
    "figures": [
      "/assets/exam-figures/scratch/img_324.png",
      "/assets/exam-figures/scratch/img_497.png"
    ]
  },
  "sc9-q3": {
    "figures": [
      "/assets/exam-figures/scratch/img_498.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_501.png",
      "C": "/assets/exam-figures/scratch/img_502.png",
      "D": "/assets/exam-figures/scratch/img_503.png"
    }
  },
  "sc9-q4": {
    "figures": [
      "/assets/exam-figures/scratch/img_505.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/scratch/img_504.png"
    }
  },
  "sc9-q5": {
    "figures": [
      "/assets/exam-figures/scratch/img_507.png",
      "/assets/exam-figures/scratch/img_510.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_506.png",
      "C": "/assets/exam-figures/scratch/img_511.png"
    }
  },
  "sc9-q6": {
    "figures": [
      "/assets/exam-figures/scratch/img_512.png",
      "/assets/exam-figures/scratch/img_513.png",
      "/assets/exam-figures/scratch/img_515.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_514.png",
      "C": "/assets/exam-figures/scratch/img_516.png"
    }
  },
  "sc9-q7": {
    "figures": [
      "/assets/exam-figures/scratch/img_519.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_520.png"
    }
  },
  "sc9-q8": {
    "figures": [
      "/assets/exam-figures/scratch/img_521.png",
      "/assets/exam-figures/scratch/img_525.png",
      "/assets/exam-figures/scratch/img_527.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_524.png",
      "C": "/assets/exam-figures/scratch/img_526.png"
    }
  },
  "sc9-q9": {
    "figures": [
      "/assets/exam-figures/scratch/img_528.png",
      "/assets/exam-figures/scratch/img_530.png",
      "/assets/exam-figures/scratch/img_532.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_529.png",
      "C": "/assets/exam-figures/scratch/img_531.png"
    }
  },
  "sc9-q10": {
    "figures": [
      "/assets/exam-figures/scratch/img_536.png",
      "/assets/exam-figures/scratch/img_538.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_535.png",
      "C": "/assets/exam-figures/scratch/img_537.png"
    }
  },
  "sc9-q11": {
    "figures": [
      "/assets/exam-figures/scratch/img_539.png",
      "/assets/exam-figures/scratch/img_543.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_542.png",
      "C": "/assets/exam-figures/scratch/img_544.png"
    }
  },
  "sc9-q12": {
    "figures": [
      "/assets/exam-figures/scratch/img_545.png",
      "/assets/exam-figures/scratch/img_548.png",
      "/assets/exam-figures/scratch/img_551.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_549.png",
      "C": "/assets/exam-figures/scratch/img_550.png"
    }
  },
  "sc9-q13": {
    "figures": [
      "/assets/exam-figures/scratch/img_552.png",
      "/assets/exam-figures/scratch/img_362.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_362.png",
      "B": "/assets/exam-figures/scratch/img_363.png",
      "C": "/assets/exam-figures/scratch/img_555.png"
    }
  },
  "sc9-q14": {
    "figures": [
      "/assets/exam-figures/scratch/img_556.png"
    ]
  },
  "sc9-q15": {
    "figures": [
      "/assets/exam-figures/scratch/img_557.png"
    ]
  },
  "sc9-q16": {
    "figures": [
      "/assets/exam-figures/scratch/img_560.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_561.png",
      "B": "/assets/exam-figures/scratch/img_562.png",
      "C": "/assets/exam-figures/scratch/img_563.png",
      "D": "/assets/exam-figures/scratch/img_564.png"
    }
  },
  "sc9-q17": {
    "figures": [
      "/assets/exam-figures/scratch/img_565.png",
      "/assets/exam-figures/scratch/img_568.png"
    ],
    "optionImages": {
      "C": "/assets/exam-figures/scratch/img_569.png",
      "D": "/assets/exam-figures/scratch/img_570.png"
    }
  },
  "sc9-q18": {
    "figures": [
      "/assets/exam-figures/scratch/img_571.png",
      "/assets/exam-figures/scratch/img_572.jpg"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/scratch/img_575.png"
    }
  },
  "sc9-q19": {
    "figures": [
      "/assets/exam-figures/scratch/img_576.png"
    ]
  },
  "sc9-q20": {
    "figures": [
      "/assets/exam-figures/scratch/img_576.png"
    ]
  },
  "e1-q3": {
    "figures": [
      "/assets/exam-figures/blockly/img_84.png"
    ]
  },
  "e1-q4": {
    "figures": [
      "/assets/exam-figures/blockly/img_84.png",
      "/assets/exam-figures/blockly/img_85.png"
    ]
  },
  "e1-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_84.png"
    ]
  },
  "e1-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_88.png",
      "/assets/exam-figures/blockly/img_89.png",
      "/assets/exam-figures/blockly/img_90.png"
    ]
  },
  "e1-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_88.png",
      "/assets/exam-figures/blockly/img_89.png"
    ]
  },
  "e1-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_88.png",
      "/assets/exam-figures/blockly/img_89.png",
      "/assets/exam-figures/blockly/img_93.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_94.png",
      "B": "/assets/exam-figures/blockly/img_95.png",
      "C": "/assets/exam-figures/blockly/img_96.png"
    }
  },
  "e1-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_88.png",
      "/assets/exam-figures/blockly/img_89.png",
      "/assets/exam-figures/blockly/img_97.png"
    ]
  },
  "e1-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_88.png",
      "/assets/exam-figures/blockly/img_89.png",
      "/assets/exam-figures/blockly/img_98.png"
    ]
  },
  "e1-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_101.png"
    ]
  },
  "e1-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_102.png"
    ]
  },
  "e1-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_103.png"
    ]
  },
  "e1-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_106.png"
    ]
  },
  "e1-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_107.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_108.png"
    }
  },
  "e1-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_109.png"
    ]
  },
  "e1-q17": {
    "figures": [
      "/assets/exam-figures/blockly/img_113.png",
      "/assets/exam-figures/blockly/img_112.png"
    ]
  },
  "e1-q18": {
    "figures": [
      "/assets/exam-figures/blockly/img_114.png"
    ]
  },
  "e1-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_115.png"
    ]
  },
  "e1-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_118.png"
    ]
  },
  "e2-q1": {
    "figures": [
      "/assets/exam-figures/blockly/img_121.png"
    ]
  },
  "e2-q2": {
    "figures": [
      "/assets/exam-figures/blockly/img_122.png"
    ]
  },
  "e2-q3": {
    "figures": [
      "/assets/exam-figures/blockly/img_123.png"
    ]
  },
  "e2-q4": {
    "figures": [
      "/assets/exam-figures/blockly/img_124.png"
    ]
  },
  "e2-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_124.png"
    ]
  },
  "e2-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_127.png",
      "/assets/exam-figures/blockly/img_128.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_129.png",
      "B": "/assets/exam-figures/blockly/img_132.png",
      "C": "/assets/exam-figures/blockly/img_133.png"
    }
  },
  "e2-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_134.png",
      "/assets/exam-figures/blockly/img_135.png"
    ]
  },
  "e2-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_134.png",
      "/assets/exam-figures/blockly/img_135.png",
      "/assets/exam-figures/blockly/img_138.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_139.png",
      "B": "/assets/exam-figures/blockly/img_140.png",
      "C": "/assets/exam-figures/blockly/img_141.png"
    }
  },
  "e2-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_142.png"
    ]
  },
  "e2-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_143.png"
    ]
  },
  "e2-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_144.png"
    ]
  },
  "e2-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_147.png"
    ]
  },
  "e2-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_148.png"
    ]
  },
  "e2-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_149.png"
    ]
  },
  "e2-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_152.png"
    ]
  },
  "e2-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_153.png"
    ]
  },
  "e2-q17": {
    "figures": [
      "/assets/exam-figures/blockly/img_154.png"
    ]
  },
  "e2-q18": {
    "figures": [
      "/assets/exam-figures/blockly/img_157.png"
    ]
  },
  "e2-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_157.png",
      "/assets/exam-figures/blockly/img_158.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_158.png"
    }
  },
  "e2-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_159.png"
    ]
  },
  "e3-q1": {
    "figures": [
      "/assets/exam-figures/blockly/img_162.png"
    ]
  },
  "e3-q2": {
    "figures": [
      "/assets/exam-figures/blockly/img_163.png"
    ]
  },
  "e3-q3": {
    "figures": [
      "/assets/exam-figures/blockly/img_163.png",
      "/assets/exam-figures/blockly/img_164.png"
    ]
  },
  "e3-q4": {
    "figures": [
      "/assets/exam-figures/blockly/img_165.png"
    ]
  },
  "e3-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_168.png"
    ]
  },
  "e3-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_169.png"
    ]
  },
  "e3-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_169.png"
    ]
  },
  "e3-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_172.png"
    ]
  },
  "e3-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_173.png"
    ]
  },
  "e3-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_174.png"
    ]
  },
  "e3-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_177.png"
    ]
  },
  "e3-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_178.png"
    ]
  },
  "e3-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_179.png"
    ]
  },
  "e3-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_182.png"
    ]
  },
  "e3-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_183.png"
    ]
  },
  "e3-q17": {
    "figures": [
      "/assets/exam-figures/blockly/img_184.png"
    ]
  },
  "e3-q18": {
    "figures": [
      "/assets/exam-figures/blockly/img_185.png"
    ]
  },
  "e3-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_185.png"
    ]
  },
  "e3-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_188.png"
    ]
  },
  "e4-q1": {
    "figures": [
      "/assets/exam-figures/blockly/img_191.png"
    ]
  },
  "e4-q2": {
    "figures": [
      "/assets/exam-figures/blockly/img_192.png"
    ]
  },
  "e4-q3": {
    "figures": [
      "/assets/exam-figures/blockly/img_193.png"
    ]
  },
  "e4-q4": {
    "figures": [
      "/assets/exam-figures/blockly/img_194.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_194.png",
      "B": "/assets/exam-figures/blockly/img_195.png",
      "C": "/assets/exam-figures/blockly/img_196.png"
    }
  },
  "e4-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_199.png"
    ]
  },
  "e4-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_200.png"
    ]
  },
  "e4-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_201.png"
    ]
  },
  "e4-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_202.png",
      "/assets/exam-figures/blockly/img_205.png",
      "/assets/exam-figures/blockly/img_206.png"
    ]
  },
  "e4-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_202.png",
      "/assets/exam-figures/blockly/img_205.png"
    ]
  },
  "e4-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_202.png",
      "/assets/exam-figures/blockly/img_205.png",
      "/assets/exam-figures/blockly/img_207.png"
    ]
  },
  "e4-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_202.png",
      "/assets/exam-figures/blockly/img_205.png",
      "/assets/exam-figures/blockly/img_208.png"
    ]
  },
  "e4-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_211.png"
    ]
  },
  "e4-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_212.png"
    ]
  },
  "e4-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_213.png"
    ]
  },
  "e4-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_214.png"
    ]
  },
  "e4-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_217.png"
    ]
  },
  "e4-q17": {
    "figures": [
      "/assets/exam-figures/blockly/img_218.png"
    ]
  },
  "e4-q18": {
    "figures": [
      "/assets/exam-figures/blockly/img_218.png"
    ]
  },
  "e4-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_219.png"
    ]
  },
  "e4-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_222.png"
    ]
  },
  "e5-q2": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_225.png",
      "B": "/assets/exam-figures/blockly/img_226.png",
      "C": "/assets/exam-figures/blockly/img_227.jpg"
    }
  },
  "e5-q3": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_228.png",
      "B": "/assets/exam-figures/blockly/img_229.png",
      "C": "/assets/exam-figures/blockly/img_230.png",
      "D": "/assets/exam-figures/blockly/img_231.png"
    }
  },
  "e5-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_234.png",
      "/assets/exam-figures/blockly/img_236.png",
      "/assets/exam-figures/blockly/img_238.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_235.png",
      "C": "/assets/exam-figures/blockly/img_237.png"
    }
  },
  "e5-q6": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_239.png",
      "B": "/assets/exam-figures/blockly/img_240.png",
      "C": "/assets/exam-figures/blockly/img_241.png",
      "D": "/assets/exam-figures/blockly/img_242.png"
    }
  },
  "e5-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_247.png"
    ]
  },
  "e5-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_250.png"
    ]
  },
  "e5-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_251.jpg"
    ]
  },
  "e5-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_252.jpg",
      "/assets/exam-figures/blockly/img_254.jpg"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_253.jpg",
      "C": "/assets/exam-figures/blockly/img_255.jpg"
    }
  },
  "e6-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_260.png"
    ]
  },
  "e6-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_263.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_264.png",
      "B": "/assets/exam-figures/blockly/img_265.png",
      "C": "/assets/exam-figures/blockly/img_266.png",
      "E": "/assets/exam-figures/blockly/img_267.png"
    }
  },
  "e6-q7": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_268.png",
      "B": "/assets/exam-figures/blockly/img_269.png",
      "C": "/assets/exam-figures/blockly/img_270.png",
      "D": "/assets/exam-figures/blockly/img_271.png",
      "E": "/assets/exam-figures/blockly/img_267.png"
    }
  },
  "e6-q8": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_268.png",
      "B": "/assets/exam-figures/blockly/img_269.png",
      "C": "/assets/exam-figures/blockly/img_270.png",
      "D": "/assets/exam-figures/blockly/img_271.png"
    }
  },
  "e6-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_274.png"
    ]
  },
  "e6-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_275.png"
    ]
  },
  "e6-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_278.png"
    ]
  },
  "e6-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_278.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_281.png",
      "B": "/assets/exam-figures/blockly/img_282.png",
      "C": "/assets/exam-figures/blockly/img_283.png",
      "E": "/assets/exam-figures/blockly/img_284.png"
    }
  },
  "e6-q13": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_284.png"
    }
  },
  "e6-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_288.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_284.png"
    }
  },
  "e6-q15": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_289.png"
    }
  },
  "e6-q16": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_289.png"
    }
  },
  "e6-q17": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_292.png"
    }
  },
  "e6-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_293.png"
    ]
  },
  "e6-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_296.png"
    ]
  },
  "e7-q1": {
    "figures": [
      "/assets/exam-figures/blockly/img_299.png"
    ]
  },
  "e7-q3": {
    "figures": [
      "/assets/exam-figures/blockly/img_300.png"
    ]
  },
  "e7-q4": {
    "figures": [
      "/assets/exam-figures/blockly/img_300.png"
    ]
  },
  "e7-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_300.png"
    ]
  },
  "e7-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_303.png",
      "/assets/exam-figures/blockly/img_304.png",
      "/assets/exam-figures/blockly/img_305.png"
    ]
  },
  "e7-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_303.png",
      "/assets/exam-figures/blockly/img_304.png"
    ]
  },
  "e7-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_303.png",
      "/assets/exam-figures/blockly/img_304.png",
      "/assets/exam-figures/blockly/img_308.png"
    ]
  },
  "e7-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_303.png",
      "/assets/exam-figures/blockly/img_304.png",
      "/assets/exam-figures/blockly/img_309.png"
    ]
  },
  "e7-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_303.png",
      "/assets/exam-figures/blockly/img_304.png",
      "/assets/exam-figures/blockly/img_310.png"
    ]
  },
  "e7-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_313.png"
    ]
  },
  "e7-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_314.png"
    ]
  },
  "e7-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_315.png"
    ]
  },
  "e7-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_318.png"
    ]
  },
  "e7-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_319.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_320.png"
    }
  },
  "e7-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_321.png"
    ]
  },
  "e7-q17": {
    "figures": [
      "/assets/exam-figures/blockly/img_324.png"
    ]
  },
  "e7-q18": {
    "figures": [
      "/assets/exam-figures/blockly/img_325.png"
    ]
  },
  "e7-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_326.png"
    ]
  },
  "e7-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_327.png"
    ]
  },
  "e8-q3": {
    "figures": [
      "/assets/exam-figures/blockly/img_330.png"
    ]
  },
  "e8-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_333.png"
    ]
  },
  "e8-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_336.png"
    ]
  },
  "e8-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_339.png"
    ]
  },
  "e8-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_340.png"
    ]
  },
  "e8-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_341.png"
    ]
  },
  "e8-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_344.png"
    ]
  },
  "e8-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_345.png"
    ]
  },
  "e8-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_348.png"
    ]
  },
  "e8-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_349.png"
    ]
  },
  "e9-q5": {
    "figures": [
      "/assets/exam-figures/blockly/img_352.png"
    ]
  },
  "e9-q6": {
    "figures": [
      "/assets/exam-figures/blockly/img_355.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/blockly/img_356.png"
    }
  },
  "e9-q7": {
    "figures": [
      "/assets/exam-figures/blockly/img_357.png",
      "/assets/exam-figures/blockly/img_358.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_359.png",
      "B": "/assets/exam-figures/blockly/img_360.png",
      "C": "/assets/exam-figures/blockly/img_361.png"
    }
  },
  "e9-q8": {
    "figures": [
      "/assets/exam-figures/blockly/img_364.png"
    ]
  },
  "e9-q9": {
    "figures": [
      "/assets/exam-figures/blockly/img_365.png"
    ]
  },
  "e9-q10": {
    "figures": [
      "/assets/exam-figures/blockly/img_366.png"
    ]
  },
  "e9-q11": {
    "figures": [
      "/assets/exam-figures/blockly/img_369.png",
      "/assets/exam-figures/blockly/img_370.png"
    ]
  },
  "e9-q12": {
    "figures": [
      "/assets/exam-figures/blockly/img_371.png",
      "/assets/exam-figures/blockly/img_372.png"
    ]
  },
  "e9-q13": {
    "figures": [
      "/assets/exam-figures/blockly/img_371.png",
      "/assets/exam-figures/blockly/img_372.png"
    ]
  },
  "e9-q14": {
    "figures": [
      "/assets/exam-figures/blockly/img_371.png",
      "/assets/exam-figures/blockly/img_372.png"
    ]
  },
  "e9-q15": {
    "figures": [
      "/assets/exam-figures/blockly/img_376.png",
      "/assets/exam-figures/blockly/img_375.png"
    ]
  },
  "e9-q16": {
    "figures": [
      "/assets/exam-figures/blockly/img_377.png"
    ]
  },
  "e9-q17": {
    "figures": [
      "/assets/exam-figures/blockly/img_378.png"
    ]
  },
  "e9-q18": {
    "figures": [
      "/assets/exam-figures/blockly/img_378.png",
      "/assets/exam-figures/blockly/img_381.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/blockly/img_382.png",
      "B": "/assets/exam-figures/blockly/img_383.png",
      "C": "/assets/exam-figures/blockly/img_384.png"
    }
  },
  "e9-q19": {
    "figures": [
      "/assets/exam-figures/blockly/img_378.png",
      "/assets/exam-figures/blockly/img_385.png"
    ]
  },
  "e9-q20": {
    "figures": [
      "/assets/exam-figures/blockly/img_388.png"
    ]
  },
  "py1-q1": {
    "figures": [
      "/assets/exam-figures/python/img_87.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_88.png",
      "C": "/assets/exam-figures/python/img_89.png"
    }
  },
  "py1-q2": {
    "figures": [
      "/assets/exam-figures/python/img_90.png"
    ]
  },
  "py1-q3": {
    "figures": [
      "/assets/exam-figures/python/img_91.png"
    ]
  },
  "py1-q4": {
    "figures": [
      "/assets/exam-figures/python/img_94.png"
    ]
  },
  "py1-q5": {
    "figures": [
      "/assets/exam-figures/python/img_95.png"
    ]
  },
  "py1-q6": {
    "figures": [
      "/assets/exam-figures/python/img_96.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_97.png"
    }
  },
  "py1-q9": {
    "figures": [
      "/assets/exam-figures/python/img_100.png"
    ]
  },
  "py1-q10": {
    "figures": [
      "/assets/exam-figures/python/img_100.png"
    ]
  },
  "py1-q11": {
    "figures": [
      "/assets/exam-figures/python/img_103.png"
    ]
  },
  "py1-q13": {
    "figures": [
      "/assets/exam-figures/python/img_104.png"
    ]
  },
  "py1-q15": {
    "figures": [
      "/assets/exam-figures/python/img_105.png"
    ]
  },
  "py1-q16": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_106.png",
      "B": "/assets/exam-figures/python/img_107.png",
      "D": "/assets/exam-figures/python/img_108.png",
      "E": "/assets/exam-figures/python/img_109.png"
    }
  },
  "py1-q17": {
    "figures": [
      "/assets/exam-figures/python/img_112.png"
    ]
  },
  "py1-q20": {
    "figures": [
      "/assets/exam-figures/python/img_113.png"
    ]
  },
  "py2-q2": {
    "figures": [
      "/assets/exam-figures/python/img_121.png"
    ]
  },
  "py2-q4": {
    "figures": [
      "/assets/exam-figures/python/img_122.png"
    ]
  },
  "py2-q5": {
    "figures": [
      "/assets/exam-figures/python/img_125.png"
    ]
  },
  "py2-q6": {
    "figures": [
      "/assets/exam-figures/python/img_126.png"
    ]
  },
  "py2-q7": {
    "figures": [
      "/assets/exam-figures/python/img_127.png"
    ]
  },
  "py2-q9": {
    "figures": [
      "/assets/exam-figures/python/img_130.png"
    ]
  },
  "py2-q10": {
    "figures": [
      "/assets/exam-figures/python/img_131.png"
    ]
  },
  "py2-q11": {
    "figures": [
      "/assets/exam-figures/python/img_134.png"
    ]
  },
  "py2-q12": {
    "figures": [
      "/assets/exam-figures/python/img_135.png"
    ]
  },
  "py2-q13": {
    "figures": [
      "/assets/exam-figures/python/img_136.png"
    ]
  },
  "py2-q14": {
    "figures": [
      "/assets/exam-figures/python/img_139.png"
    ]
  },
  "py2-q15": {
    "figures": [
      "/assets/exam-figures/python/img_140.png"
    ]
  },
  "py2-q17": {
    "figures": [
      "/assets/exam-figures/python/img_141.png"
    ]
  },
  "py2-q19": {
    "figures": [
      "/assets/exam-figures/python/img_144.png"
    ]
  },
  "py2-q20": {
    "figures": [
      "/assets/exam-figures/python/img_145.png"
    ]
  },
  "py3-q2": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_148.png",
      "C": "/assets/exam-figures/python/img_149.png"
    }
  },
  "py3-q3": {
    "figures": [
      "/assets/exam-figures/python/img_150.png"
    ]
  },
  "py3-q4": {
    "figures": [
      "/assets/exam-figures/python/img_153.png"
    ]
  },
  "py3-q5": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_154.png",
      "B": "/assets/exam-figures/python/img_155.png",
      "C": "/assets/exam-figures/python/img_156.png",
      "D": "/assets/exam-figures/python/img_157.png",
      "E": "/assets/exam-figures/python/img_158.png"
    }
  },
  "py3-q6": {
    "figures": [
      "/assets/exam-figures/python/img_161.png"
    ]
  },
  "py3-q7": {
    "figures": [
      "/assets/exam-figures/python/img_162.png"
    ]
  },
  "py3-q8": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_163.png",
      "B": "/assets/exam-figures/python/img_166.png",
      "C": "/assets/exam-figures/python/img_167.png",
      "D": "/assets/exam-figures/python/img_168.png",
      "E": "/assets/exam-figures/python/img_169.png"
    }
  },
  "py3-q9": {
    "figures": [
      "/assets/exam-figures/python/img_170.png"
    ]
  },
  "py3-q10": {
    "figures": [
      "/assets/exam-figures/python/img_173.png"
    ]
  },
  "py3-q11": {
    "figures": [
      "/assets/exam-figures/python/img_174.png"
    ]
  },
  "py3-q12": {
    "figures": [
      "/assets/exam-figures/python/img_175.png"
    ]
  },
  "py3-q13": {
    "figures": [
      "/assets/exam-figures/python/img_178.png"
    ]
  },
  "py3-q15": {
    "figures": [
      "/assets/exam-figures/python/img_179.png"
    ]
  },
  "py3-q16": {
    "figures": [
      "/assets/exam-figures/python/img_180.png"
    ]
  },
  "py3-q17": {
    "figures": [
      "/assets/exam-figures/python/img_181.png"
    ]
  },
  "py3-q18": {
    "figures": [
      "/assets/exam-figures/python/img_184.png"
    ]
  },
  "py3-q19": {
    "figures": [
      "/assets/exam-figures/python/img_185.png"
    ]
  },
  "py3-q20": {
    "figures": [
      "/assets/exam-figures/python/img_186.png"
    ]
  },
  "py4-q1": {
    "figures": [
      "/assets/exam-figures/python/img_190.png"
    ]
  },
  "py4-q2": {
    "figures": [
      "/assets/exam-figures/python/img_191.png"
    ]
  },
  "py4-q3": {
    "figures": [
      "/assets/exam-figures/python/img_192.png"
    ]
  },
  "py4-q4": {
    "figures": [
      "/assets/exam-figures/python/img_193.png"
    ],
    "optionImages": {
      "B": "/assets/exam-figures/python/img_197.png",
      "C": "/assets/exam-figures/python/img_198.png",
      "E": "/assets/exam-figures/python/img_199.png"
    }
  },
  "py4-q5": {
    "figures": [
      "/assets/exam-figures/python/img_200.png"
    ]
  },
  "py4-q6": {
    "figures": [
      "/assets/exam-figures/python/img_201.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_202.png"
    }
  },
  "py4-q9": {
    "figures": [
      "/assets/exam-figures/python/img_205.png"
    ]
  },
  "py4-q10": {
    "figures": [
      "/assets/exam-figures/python/img_205.png"
    ]
  },
  "py4-q11": {
    "figures": [
      "/assets/exam-figures/python/img_205.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_206.png"
    }
  },
  "py4-q13": {
    "figures": [
      "/assets/exam-figures/python/img_207.png",
      "/assets/exam-figures/python/img_208.png"
    ]
  },
  "py4-q15": {
    "figures": [
      "/assets/exam-figures/python/img_211.png"
    ]
  },
  "py4-q16": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_106.png",
      "B": "/assets/exam-figures/python/img_107.png",
      "C": "/assets/exam-figures/python/img_109.png",
      "D": "/assets/exam-figures/python/img_108.png"
    }
  },
  "py4-q17": {
    "figures": [
      "/assets/exam-figures/python/img_212.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_215.png",
      "B": "/assets/exam-figures/python/img_216.png",
      "C": "/assets/exam-figures/python/img_217.png"
    }
  },
  "py4-q18": {
    "figures": [
      "/assets/exam-figures/python/img_218.png"
    ]
  },
  "py4-q19": {
    "figures": [
      "/assets/exam-figures/python/img_219.png"
    ]
  },
  "py4-q20": {
    "figures": [
      "/assets/exam-figures/python/img_220.png"
    ]
  },
  "py5-q6": {
    "figures": [
      "/assets/exam-figures/python/img_232.png",
      "/assets/exam-figures/python/img_233.png",
      "/assets/exam-figures/python/img_234.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_235.png"
    }
  },
  "py6-q3": {
    "figures": [
      "/assets/exam-figures/python/img_246.png"
    ]
  },
  "py6-q4": {
    "figures": [
      "/assets/exam-figures/python/img_247.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_248.png"
    }
  },
  "py6-q6": {
    "figures": [
      "/assets/exam-figures/python/img_251.png"
    ]
  },
  "py6-q8": {
    "figures": [
      "/assets/exam-figures/python/img_252.png"
    ]
  },
  "py6-q9": {
    "figures": [
      "/assets/exam-figures/python/img_253.png"
    ]
  },
  "py6-q10": {
    "figures": [
      "/assets/exam-figures/python/img_256.png"
    ]
  },
  "py6-q11": {
    "figures": [
      "/assets/exam-figures/python/img_257.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_258.png"
    }
  },
  "py6-q12": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_258.png"
    }
  },
  "py6-q13": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_258.png"
    }
  },
  "py6-q14": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_261.png"
    }
  },
  "py6-q15": {
    "figures": [],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_261.png"
    }
  },
  "py6-q16": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_264.png"
    }
  },
  "py6-q18": {
    "figures": [
      "/assets/exam-figures/python/img_264.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_267.png",
      "B": "/assets/exam-figures/python/img_268.png",
      "C": "/assets/exam-figures/python/img_269.png",
      "D": "/assets/exam-figures/python/img_270.png",
      "E": "/assets/exam-figures/python/img_271.png"
    }
  },
  "py6-q19": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_271.png"
    }
  },
  "py7-q2": {
    "figures": [],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_276.png"
    }
  },
  "py7-q4": {
    "figures": [
      "/assets/exam-figures/python/img_277.png"
    ]
  },
  "py7-q5": {
    "figures": [
      "/assets/exam-figures/python/img_280.png"
    ]
  },
  "py7-q6": {
    "figures": [
      "/assets/exam-figures/python/img_281.png",
      "/assets/exam-figures/python/img_285.png",
      "/assets/exam-figures/python/img_286.png",
      "/assets/exam-figures/python/img_289.png",
      "/assets/exam-figures/python/img_290.png",
      "/assets/exam-figures/python/img_291.png",
      "/assets/exam-figures/python/img_294.png",
      "/assets/exam-figures/python/img_295.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_284.png",
      "A": "/assets/exam-figures/python/img_106.png",
      "B": "/assets/exam-figures/python/img_107.png",
      "C": "/assets/exam-figures/python/img_108.png"
    }
  },
  "py9-q1": {
    "figures": [
      "/assets/exam-figures/python/img_190.png",
      "/assets/exam-figures/python/img_311.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_310.png"
    }
  },
  "py9-q3": {
    "figures": [
      "/assets/exam-figures/python/img_312.png"
    ]
  },
  "py9-q4": {
    "figures": [
      "/assets/exam-figures/python/img_315.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_316.png",
      "B": "/assets/exam-figures/python/img_317.png",
      "C": "/assets/exam-figures/python/img_318.png",
      "D": "/assets/exam-figures/python/img_319.png"
    }
  },
  "py9-q5": {
    "figures": [
      "/assets/exam-figures/python/img_320.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_321.png"
    }
  },
  "py9-q7": {
    "figures": [
      "/assets/exam-figures/python/img_324.png"
    ]
  },
  "py9-q8": {
    "figures": [
      "/assets/exam-figures/python/img_325.png",
      "/assets/exam-figures/python/img_326.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_327.png",
      "B": "/assets/exam-figures/python/img_328.png",
      "C": "/assets/exam-figures/python/img_329.png",
      "D": "/assets/exam-figures/python/img_330.png"
    }
  },
  "py9-q9": {
    "figures": [
      "/assets/exam-figures/python/img_333.png",
      "/assets/exam-figures/python/img_334.png",
      "/assets/exam-figures/python/img_335.png",
      "/assets/exam-figures/python/img_336.png",
      "/assets/exam-figures/python/img_337.png"
    ]
  },
  "py9-q10": {
    "figures": [
      "/assets/exam-figures/python/img_333.png",
      "/assets/exam-figures/python/img_334.png",
      "/assets/exam-figures/python/img_335.png",
      "/assets/exam-figures/python/img_336.png",
      "/assets/exam-figures/python/img_337.png"
    ]
  },
  "py9-q11": {
    "figures": [
      "/assets/exam-figures/python/img_333.png",
      "/assets/exam-figures/python/img_334.png",
      "/assets/exam-figures/python/img_335.png",
      "/assets/exam-figures/python/img_336.png",
      "/assets/exam-figures/python/img_337.png"
    ]
  },
  "py9-q12": {
    "figures": [
      "/assets/exam-figures/python/img_340.png"
    ],
    "optionImages": {
      "E": "/assets/exam-figures/python/img_345.png"
    }
  },
  "py9-q13": {
    "figures": [
      "/assets/exam-figures/python/img_348.png"
    ]
  },
  "py9-q14": {
    "figures": [
      "/assets/exam-figures/python/img_348.png"
    ],
    "optionImages": {
      "B": "/assets/exam-figures/python/img_350.png"
    }
  },
  "py9-q15": {
    "figures": [
      "/assets/exam-figures/python/img_348.png"
    ]
  },
  "py9-q16": {
    "figures": [
      "/assets/exam-figures/python/img_354.png"
    ],
    "optionImages": {
      "D": "/assets/exam-figures/python/img_358.png"
    }
  },
  "py9-q17": {
    "figures": [
      "/assets/exam-figures/python/img_359.png",
      "/assets/exam-figures/python/img_360.png"
    ]
  },
  "py9-q18": {
    "figures": [
      "/assets/exam-figures/python/img_359.png",
      "/assets/exam-figures/python/img_360.png"
    ],
    "optionImages": {
      "A": "/assets/exam-figures/python/img_363.png",
      "B": "/assets/exam-figures/python/img_364.png",
      "C": "/assets/exam-figures/python/img_365.png",
      "D": "/assets/exam-figures/python/img_366.png"
    }
  },
  "py9-q19": {
    "figures": [
      "/assets/exam-figures/python/img_367.png"
    ],
    "optionImages": {
      "C": "/assets/exam-figures/python/img_371.png"
    }
  },
  "py9-q20": {
    "figures": [
      "/assets/exam-figures/python/img_372.png"
    ]
  }
};

export function getQuestionPdfFigures(questionId: string): QuestionPdfFigures | undefined {
  return EXAM_FIGURE_MANIFEST[questionId];
}
