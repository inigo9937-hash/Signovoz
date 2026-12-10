export type SignSystem = "LSE" | "BSL" | "ASL";

export type FacialExpression = "neutral" | "question" | "emphasis" | "warm";

export interface ArmPose {
  /** [pitchX, yawY, rollZ] in radians */
  shoulder: [number, number, number];
  /** [flexX, twistY] in radians */
  elbow: [number, number];
  /** [pitchX, yawY, rollZ] in radians */
  wrist: [number, number, number];
  /** [thumb, index, middle, ring, pinky] curl 0..1 */
  fingers: [number, number, number, number, number];
  /** thumb abduction 0..1 */
  thumbSpread?: number;
}

export interface AvatarPose {
  rightArm: ArmPose;
  leftArm: ArmPose;
  headTilt?: [number, number, number];
  torsoLean?: [number, number];
}

export interface SignDefinition {
  gloss: string;
  labelEs: string;
  labelEn: string;
  durationSec: number;
  start: AvatarPose;
  end: AvatarPose;
  oscillate?: boolean;
}

export interface GlossToken {
  gloss: string;
  displayLabel: string;
  meaning: string;
  expression: FacialExpression;
  isFingerspelled: boolean;
}

export const REST_RIGHT_ARM: ArmPose = {
  shoulder: [0.14, 0.05, -0.14],
  elbow: [-0.48, 0.15],
  wrist: [0.05, 0, 0.1],
  fingers: [0.2, 0.25, 0.3, 0.35, 0.4],
  thumbSpread: 0.3,
};

export const REST_LEFT_ARM: ArmPose = {
  shoulder: [0.14, -0.05, 0.14],
  elbow: [-0.48, -0.15],
  wrist: [0.05, 0, -0.1],
  fingers: [0.2, 0.25, 0.3, 0.35, 0.4],
  thumbSpread: 0.3,
};

export const REST_POSE: AvatarPose = {
  rightArm: REST_RIGHT_ARM,
  leftArm: REST_LEFT_ARM,
  headTilt: [0, 0, 0],
  torsoLean: [0, 0],
};

// Reusable finger shapes
const OPEN_PALM: [number, number, number, number, number] = [0.05, 0.04, 0.04, 0.05, 0.06];
const FLAT_B: [number, number, number, number, number] = [0.55, 0.03, 0.03, 0.04, 0.04];
const FIST_A: [number, number, number, number, number] = [0.28, 0.92, 0.95, 0.96, 0.96];
const POINT_INDEX: [number, number, number, number, number] = [0.65, 0.04, 0.92, 0.94, 0.95];
const PEACE_V: [number, number, number, number, number] = [0.7, 0.04, 0.05, 0.92, 0.94];
const THUMBS_UP: [number, number, number, number, number] = [0.02, 0.92, 0.94, 0.95, 0.96];
const CUPPED_C: [number, number, number, number, number] = [0.42, 0.45, 0.46, 0.48, 0.5];
const PINCH_O: [number, number, number, number, number] = [0.62, 0.68, 0.7, 0.72, 0.74];
const THREE_W: [number, number, number, number, number] = [0.72, 0.05, 0.05, 0.06, 0.94];
const HORNS_Y: [number, number, number, number, number] = [0.04, 0.92, 0.94, 0.95, 0.05];
const L_SHAPE: [number, number, number, number, number] = [0.03, 0.04, 0.94, 0.95, 0.96];
const OK_F: [number, number, number, number, number] = [0.6, 0.68, 0.05, 0.06, 0.06];

// Core sign dictionary with distinct LSE, BSL, and ASL articulations
const COMMON_SIGNS: Record<string, SignDefinition> = {
  HOLA: {
    gloss: "HOLA",
    labelEs: "Hola",
    labelEn: "Hello",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.95, -0.18, -0.42],
        elbow: [-1.45, 0.35],
        wrist: [0.05, 0.12, -0.18],
        fingers: OPEN_PALM,
        thumbSpread: 0.75,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [-0.04, 0.08, 0.04],
    },
    end: {
      rightArm: {
        shoulder: [-0.82, -0.45, -0.68],
        elbow: [-1.05, 0.25],
        wrist: [-0.1, -0.18, -0.2],
        fingers: OPEN_PALM,
        thumbSpread: 0.85,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [-0.02, -0.05, -0.04],
    },
    oscillate: true,
  },
  ADIOS: {
    gloss: "ADIOS",
    labelEs: "Adiós",
    labelEn: "Goodbye",
    durationSec: 1.25,
    start: {
      rightArm: {
        shoulder: [-0.85, -0.35, -0.58],
        elbow: [-1.35, 0.1],
        wrist: [0.1, 0.22, 0],
        fingers: OPEN_PALM,
        thumbSpread: 0.7,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [-0.03, 0.06, 0.05],
    },
    end: {
      rightArm: {
        shoulder: [-0.85, -0.35, -0.58],
        elbow: [-1.35, 0.1],
        wrist: [0.1, -0.25, 0],
        fingers: OPEN_PALM,
        thumbSpread: 0.7,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [-0.03, -0.06, -0.04],
    },
    oscillate: true,
  },
  BIENVENIDO: {
    gloss: "BIENVENIDO",
    labelEs: "Bienvenido",
    labelEn: "Welcome",
    durationSec: 1.3,
    start: {
      rightArm: {
        shoulder: [-0.55, -0.4, -0.45],
        elbow: [-0.85, 0.6],
        wrist: [0.1, 0, -0.35],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.55, 0.4, 0.45],
        elbow: [-0.85, -0.6],
        wrist: [0.1, 0, 0.35],
        fingers: OPEN_PALM,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.38, 0.32, -0.15],
        elbow: [-1.55, 0.85],
        wrist: [0.05, 0, -0.5],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.38, -0.32, 0.15],
        elbow: [-1.55, -0.85],
        wrist: [0.05, 0, 0.5],
        fingers: OPEN_PALM,
      },
      torsoLean: [0.06, 0],
    },
  },
  GRACIAS: {
    gloss: "GRACIAS",
    labelEs: "Gracias",
    labelEn: "Thank you",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.82, 0.32, -0.18],
        elbow: [-1.72, -0.25],
        wrist: [0.08, 0, 0.25],
        fingers: FLAT_B,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.06, 0, 0],
    },
    end: {
      rightArm: {
        shoulder: [-0.62, 0.12, -0.22],
        elbow: [-0.85, -0.35],
        wrist: [-0.25, 0, 0.2],
        fingers: FLAT_B,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.12, 0, 0],
      torsoLean: [0.05, 0],
    },
  },
  POR_FAVOR: {
    gloss: "POR_FAVOR",
    labelEs: "Por favor",
    labelEn: "Please",
    durationSec: 1.35,
    start: {
      rightArm: {
        shoulder: [-0.42, 0.48, -0.15],
        elbow: [-1.65, -0.4],
        wrist: [0.05, 0, 0.35],
        fingers: FLAT_B,
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.55, 0.28, -0.25],
        elbow: [-1.5, -0.2],
        wrist: [0.12, 0.15, 0.35],
        fingers: FLAT_B,
      },
      leftArm: REST_LEFT_ARM,
    },
    oscillate: true,
  },
  PERDON: {
    gloss: "PERDON",
    labelEs: "Perdón",
    labelEn: "Sorry",
    durationSec: 1.3,
    start: {
      rightArm: {
        shoulder: [-0.45, 0.45, -0.12],
        elbow: [-1.62, -0.35],
        wrist: [0.1, 0, 0.3],
        fingers: FIST_A,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.12, 0.08, 0.06],
    },
    end: {
      rightArm: {
        shoulder: [-0.55, 0.3, -0.24],
        elbow: [-1.45, -0.15],
        wrist: [0.15, 0.12, 0.3],
        fingers: FIST_A,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.14, -0.06, -0.04],
    },
    oscillate: true,
  },
  SI: {
    gloss: "SI",
    labelEs: "Sí",
    labelEn: "Yes",
    durationSec: 1.0,
    start: {
      rightArm: {
        shoulder: [-0.65, -0.1, -0.28],
        elbow: [-1.35, 0.1],
        wrist: [-0.15, 0, 0],
        fingers: FIST_A,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [-0.08, 0, 0],
    },
    end: {
      rightArm: {
        shoulder: [-0.65, -0.1, -0.28],
        elbow: [-1.35, 0.1],
        wrist: [0.42, 0, 0],
        fingers: FIST_A,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.22, 0, 0],
    },
    oscillate: true,
  },
  NO: {
    gloss: "NO",
    labelEs: "No",
    labelEn: "No",
    durationSec: 1.1,
    start: {
      rightArm: {
        shoulder: [-0.72, -0.18, -0.32],
        elbow: [-1.35, 0.25],
        wrist: [0.05, -0.22, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0, -0.2, 0],
    },
    end: {
      rightArm: {
        shoulder: [-0.72, -0.18, -0.32],
        elbow: [-1.35, 0.25],
        wrist: [0.05, 0.24, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0, 0.2, 0],
    },
    oscillate: true,
  },
  AYUDA: {
    gloss: "AYUDA",
    labelEs: "Ayuda",
    labelEn: "Help",
    durationSec: 1.25,
    start: {
      rightArm: {
        shoulder: [-0.42, 0.28, -0.15],
        elbow: [-1.25, -0.2],
        wrist: [0, 0, -0.3],
        fingers: THUMBS_UP,
        thumbSpread: 0.7,
      },
      leftArm: {
        shoulder: [-0.48, -0.3, 0.15],
        elbow: [-1.28, 0.65],
        wrist: [0.05, 0, 0.45],
        fingers: FLAT_B,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.68, 0.25, -0.15],
        elbow: [-1.35, -0.2],
        wrist: [0, 0, -0.3],
        fingers: THUMBS_UP,
        thumbSpread: 0.7,
      },
      leftArm: {
        shoulder: [-0.74, -0.28, 0.15],
        elbow: [-1.38, 0.65],
        wrist: [0.05, 0, 0.45],
        fingers: FLAT_B,
      },
    },
  },
  ESPERA: {
    gloss: "ESPERA",
    labelEs: "Espera",
    labelEn: "Wait",
    durationSec: 1.25,
    start: {
      rightArm: {
        shoulder: [-0.52, -0.15, -0.35],
        elbow: [-1.2, 0.3],
        wrist: [-0.15, 0, -0.2],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.52, 0.15, 0.35],
        elbow: [-1.2, -0.3],
        wrist: [-0.15, 0, 0.2],
        fingers: OPEN_PALM,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.56, -0.12, -0.32],
        elbow: [-1.25, 0.4],
        wrist: [0.08, 0.15, -0.2],
        fingers: [0.15, 0.2, 0.22, 0.25, 0.28],
      },
      leftArm: {
        shoulder: [-0.56, 0.12, 0.32],
        elbow: [-1.25, -0.4],
        wrist: [0.08, -0.15, 0.2],
        fingers: [0.15, 0.2, 0.22, 0.25, 0.28],
      },
    },
    oscillate: true,
  },
  BIEN: {
    gloss: "BIEN",
    labelEs: "Bien",
    labelEn: "Good",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.62, 0.18, -0.22],
        elbow: [-1.32, 0.1],
        wrist: [0, 0, -0.25],
        fingers: THUMBS_UP,
        thumbSpread: 0.85,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.05, 0, 0],
    },
    end: {
      rightArm: {
        shoulder: [-0.72, 0.12, -0.28],
        elbow: [-1.22, 0.05],
        wrist: [-0.08, 0, -0.25],
        fingers: THUMBS_UP,
        thumbSpread: 0.9,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.1, 0, 0],
    },
  },
  MAL: {
    gloss: "MAL",
    labelEs: "Mal / Dolor",
    labelEn: "Bad / Pain",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.82, 0.28, -0.18],
        elbow: [-1.68, -0.2],
        wrist: [0.05, 0, 0.2],
        fingers: FLAT_B,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.08, 0.08, 0.05],
    },
    end: {
      rightArm: {
        shoulder: [-0.55, 0.08, -0.28],
        elbow: [-0.92, -0.75],
        wrist: [0.25, 0, -0.4],
        fingers: FLAT_B,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.14, -0.06, -0.06],
    },
  },
  ENTIENDO: {
    gloss: "ENTIENDO",
    labelEs: "Entiendo",
    labelEn: "Understand",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.95, -0.12, -0.28],
        elbow: [-1.65, 0.15],
        wrist: [0.05, 0, 0],
        fingers: FIST_A,
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.95, -0.12, -0.28],
        elbow: [-1.65, 0.15],
        wrist: [-0.08, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.14, 0, 0],
    },
  },
  NO_ENTIENDO: {
    gloss: "NO_ENTIENDO",
    labelEs: "No entiendo",
    labelEn: "Don't understand",
    durationSec: 1.35,
    start: {
      rightArm: {
        shoulder: [-0.92, -0.14, -0.3],
        elbow: [-1.6, 0.2],
        wrist: [0.05, -0.15, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.04, -0.18, 0.04],
    },
    end: {
      rightArm: {
        shoulder: [-0.92, -0.14, -0.3],
        elbow: [-1.6, 0.2],
        wrist: [0.05, 0.22, 0],
        fingers: OPEN_PALM,
      },
      leftArm: REST_LEFT_ARM,
      headTilt: [0.04, 0.18, -0.04],
    },
    oscillate: true,
  },
  REPETIR: {
    gloss: "REPETIR",
    labelEs: "Repetir",
    labelEn: "Repeat",
    durationSec: 1.3,
    start: {
      rightArm: {
        shoulder: [-0.52, 0.18, -0.25],
        elbow: [-1.15, 0.2],
        wrist: [-0.2, 0, 0],
        fingers: CUPPED_C,
      },
      leftArm: {
        shoulder: [-0.45, -0.28, 0.15],
        elbow: [-1.25, 0.7],
        wrist: [0.05, 0, 0.4],
        fingers: FLAT_B,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.46, 0.35, -0.12],
        elbow: [-1.35, -0.2],
        wrist: [0.22, 0, 0.15],
        fingers: FLAT_B,
      },
      leftArm: {
        shoulder: [-0.45, -0.28, 0.15],
        elbow: [-1.25, 0.7],
        wrist: [0.05, 0, 0.4],
        fingers: FLAT_B,
      },
    },
    oscillate: true,
  },
  DESPACIO: {
    gloss: "DESPACIO",
    labelEs: "Despacio",
    labelEn: "Slowly",
    durationSec: 1.45,
    start: {
      rightArm: {
        shoulder: [-0.48, 0.32, -0.15],
        elbow: [-1.25, -0.45],
        wrist: [0.1, 0, 0.35],
        fingers: FLAT_B,
      },
      leftArm: {
        shoulder: [-0.42, -0.22, 0.15],
        elbow: [-1.1, 0.3],
        wrist: [0.05, 0, 0.15],
        fingers: FLAT_B,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.58, 0.18, -0.25],
        elbow: [-1.42, -0.45],
        wrist: [0.05, 0, 0.35],
        fingers: FLAT_B,
      },
      leftArm: {
        shoulder: [-0.42, -0.22, 0.15],
        elbow: [-1.1, 0.3],
        wrist: [0.05, 0, 0.15],
        fingers: FLAT_B,
      },
    },
  },
  YO: {
    gloss: "YO",
    labelEs: "Yo",
    labelEn: "I / Me",
    durationSec: 0.9,
    start: {
      rightArm: {
        shoulder: [-0.42, 0.3, -0.22],
        elbow: [-1.35, -0.3],
        wrist: [0, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.42, 0.48, -0.12],
        elbow: [-1.62, -0.5],
        wrist: [0.15, 0, 0.25],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
    },
  },
  TU: {
    gloss: "TU",
    labelEs: "Tú",
    labelEn: "You",
    durationSec: 0.9,
    start: {
      rightArm: {
        shoulder: [-0.55, 0.12, -0.18],
        elbow: [-1.1, 0.1],
        wrist: [0.05, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.62, 0.08, -0.15],
        elbow: [-0.62, 0.05],
        wrist: [0.12, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: REST_LEFT_ARM,
    },
  },
  DONDE: {
    gloss: "DONDE",
    labelEs: "¿Dónde?",
    labelEn: "Where?",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.55, -0.18, -0.35],
        elbow: [-1.25, 0.45],
        wrist: [0.05, -0.18, -0.45],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.55, 0.18, 0.35],
        elbow: [-1.25, -0.45],
        wrist: [0.05, 0.18, 0.45],
        fingers: OPEN_PALM,
      },
      headTilt: [-0.08, 0.06, 0.06],
    },
    end: {
      rightArm: {
        shoulder: [-0.55, -0.24, -0.42],
        elbow: [-1.18, 0.65],
        wrist: [0.05, 0.18, -0.55],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.55, 0.24, 0.42],
        elbow: [-1.18, -0.65],
        wrist: [0.05, -0.18, 0.55],
        fingers: OPEN_PALM,
      },
      headTilt: [-0.08, -0.06, -0.06],
    },
    oscillate: true,
  },
  CUANDO: {
    gloss: "CUANDO",
    labelEs: "¿Cuándo?",
    labelEn: "When?",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.58, 0.12, -0.25],
        elbow: [-1.35, 0.1],
        wrist: [0, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: {
        shoulder: [-0.48, -0.15, 0.22],
        elbow: [-1.25, 0.1],
        wrist: [0, 0, 0],
        fingers: POINT_INDEX,
      },
      headTilt: [-0.08, 0, 0.05],
    },
    end: {
      rightArm: {
        shoulder: [-0.52, 0.28, -0.18],
        elbow: [-1.42, -0.15],
        wrist: [0.2, 0.2, 0],
        fingers: POINT_INDEX,
      },
      leftArm: {
        shoulder: [-0.48, -0.15, 0.22],
        elbow: [-1.25, 0.1],
        wrist: [0, 0, 0],
        fingers: POINT_INDEX,
      },
      headTilt: [-0.08, 0, -0.04],
    },
    oscillate: true,
  },
  QUE: {
    gloss: "QUE",
    labelEs: "¿Qué?",
    labelEn: "What?",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.52, -0.18, -0.35],
        elbow: [-1.15, 0.6],
        wrist: [0.05, 0, -0.55],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.52, 0.18, 0.35],
        elbow: [-1.15, -0.6],
        wrist: [0.05, 0, 0.55],
        fingers: OPEN_PALM,
      },
      headTilt: [-0.08, 0, 0.05],
    },
    end: {
      rightArm: {
        shoulder: [-0.52, -0.28, -0.45],
        elbow: [-1.05, 0.72],
        wrist: [0.05, 0.16, -0.55],
        fingers: OPEN_PALM,
      },
      leftArm: {
        shoulder: [-0.52, 0.28, 0.45],
        elbow: [-1.05, -0.72],
        wrist: [0.05, -0.16, 0.55],
        fingers: OPEN_PALM,
      },
      headTilt: [-0.08, 0, -0.05],
    },
    oscillate: true,
  },
  NOMBRE: {
    gloss: "NOMBRE",
    labelEs: "Nombre",
    labelEn: "Name",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.52, 0.24, -0.22],
        elbow: [-1.32, 0.15],
        wrist: [0.05, 0, 0],
        fingers: PEACE_V,
      },
      leftArm: {
        shoulder: [-0.46, -0.22, 0.2],
        elbow: [-1.28, -0.15],
        wrist: [0.05, 0, 0],
        fingers: PEACE_V,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.46, 0.3, -0.18],
        elbow: [-1.38, 0.15],
        wrist: [0.18, 0, 0],
        fingers: PEACE_V,
      },
      leftArm: {
        shoulder: [-0.46, -0.22, 0.2],
        elbow: [-1.28, -0.15],
        wrist: [0.05, 0, 0],
        fingers: PEACE_V,
      },
    },
    oscillate: true,
  },
  AGUA: {
    gloss: "AGUA",
    labelEs: "Agua",
    labelEn: "Water",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.82, 0.28, -0.18],
        elbow: [-1.68, -0.1],
        wrist: [0.05, 0, 0],
        fingers: THREE_W,
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.78, 0.3, -0.15],
        elbow: [-1.74, -0.1],
        wrist: [0.12, 0, 0],
        fingers: THREE_W,
      },
      leftArm: REST_LEFT_ARM,
    },
    oscillate: true,
  },
  MEDICO: {
    gloss: "MEDICO",
    labelEs: "Médico",
    labelEn: "Doctor",
    durationSec: 1.25,
    start: {
      rightArm: {
        shoulder: [-0.45, 0.38, -0.15],
        elbow: [-1.35, -0.2],
        wrist: [0.08, 0, 0.2],
        fingers: [0.55, 0.1, 0.1, 0.1, 0.1],
      },
      leftArm: {
        shoulder: [-0.42, -0.24, 0.15],
        elbow: [-1.15, 0.65],
        wrist: [0.05, 0, 0.45],
        fingers: OPEN_PALM,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.4, 0.44, -0.12],
        elbow: [-1.42, -0.2],
        wrist: [0.22, 0, 0.2],
        fingers: [0.55, 0.1, 0.1, 0.1, 0.1],
      },
      leftArm: {
        shoulder: [-0.42, -0.24, 0.15],
        elbow: [-1.15, 0.65],
        wrist: [0.05, 0, 0.45],
        fingers: OPEN_PALM,
      },
    },
    oscillate: true,
  },
  HOSPITAL: {
    gloss: "HOSPITAL",
    labelEs: "Hospital",
    labelEn: "Hospital",
    durationSec: 1.25,
    start: {
      rightArm: {
        shoulder: [-0.62, 0.2, -0.25],
        elbow: [-1.45, 0],
        wrist: [0, 0, 0],
        fingers: PEACE_V,
      },
      leftArm: {
        shoulder: [-0.35, -0.15, 0.25],
        elbow: [-0.95, 0.2],
        wrist: [0, 0, 0],
        fingers: FLAT_B,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.48, 0.42, -0.12],
        elbow: [-1.32, 0],
        wrist: [0.1, 0, 0],
        fingers: PEACE_V,
      },
      leftArm: {
        shoulder: [-0.35, -0.15, 0.25],
        elbow: [-0.95, 0.2],
        wrist: [0, 0, 0],
        fingers: FLAT_B,
      },
    },
  },
  NECESITO: {
    gloss: "NECESITO",
    labelEs: "Necesito",
    labelEn: "Need",
    durationSec: 1.15,
    start: {
      rightArm: {
        shoulder: [-0.58, 0.1, -0.25],
        elbow: [-1.35, 0.1],
        wrist: [-0.1, 0, 0],
        fingers: [0.45, 0.52, 0.94, 0.95, 0.96],
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.45, 0.12, -0.25],
        elbow: [-1.18, 0.1],
        wrist: [0.35, 0, 0],
        fingers: [0.45, 0.52, 0.94, 0.95, 0.96],
      },
      leftArm: REST_LEFT_ARM,
    },
    oscillate: true,
  },
  HABLAR: {
    gloss: "HABLAR",
    labelEs: "Hablar",
    labelEn: "Speak",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.78, 0.28, -0.18],
        elbow: [-1.62, 0],
        wrist: [0, 0, 0],
        fingers: [0.25, 0.15, 0.15, 0.15, 0.15],
      },
      leftArm: REST_LEFT_ARM,
    },
    end: {
      rightArm: {
        shoulder: [-0.72, 0.2, -0.22],
        elbow: [-1.42, 0],
        wrist: [0.2, 0, 0],
        fingers: [0.25, 0.15, 0.15, 0.15, 0.15],
      },
      leftArm: REST_LEFT_ARM,
    },
    oscillate: true,
  },
  SIGNAR: {
    gloss: "SIGNAR",
    labelEs: "Signar",
    labelEn: "Sign",
    durationSec: 1.3,
    start: {
      rightArm: {
        shoulder: [-0.55, 0.15, -0.28],
        elbow: [-1.3, -0.1],
        wrist: [0, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: {
        shoulder: [-0.55, -0.15, 0.28],
        elbow: [-1.3, 0.1],
        wrist: [0, 0, 0],
        fingers: POINT_INDEX,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.62, 0.22, -0.24],
        elbow: [-1.45, -0.1],
        wrist: [0.25, 0, 0],
        fingers: POINT_INDEX,
      },
      leftArm: {
        shoulder: [-0.48, -0.22, 0.24],
        elbow: [-1.18, 0.1],
        wrist: [-0.25, 0, 0],
        fingers: POINT_INDEX,
      },
    },
    oscillate: true,
  },
  CASA: {
    gloss: "CASA",
    labelEs: "Casa",
    labelEn: "Home",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.72, 0.25, -0.15],
        elbow: [-1.45, 0.15],
        wrist: [0.05, 0, 0.35],
        fingers: FLAT_B,
      },
      leftArm: {
        shoulder: [-0.72, -0.25, 0.15],
        elbow: [-1.45, -0.15],
        wrist: [0.05, 0, -0.35],
        fingers: FLAT_B,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.52, -0.1, -0.38],
        elbow: [-1.25, 0.1],
        wrist: [0.05, 0, 0.05],
        fingers: FLAT_B,
      },
      leftArm: {
        shoulder: [-0.52, 0.1, 0.38],
        elbow: [-1.25, -0.1],
        wrist: [0.05, 0, -0.05],
        fingers: FLAT_B,
      },
    },
  },
  TRABAJO: {
    gloss: "TRABAJO",
    labelEs: "Trabajo",
    labelEn: "Work",
    durationSec: 1.2,
    start: {
      rightArm: {
        shoulder: [-0.48, 0.22, -0.18],
        elbow: [-1.35, -0.2],
        wrist: [0, 0, -0.1],
        fingers: FIST_A,
      },
      leftArm: {
        shoulder: [-0.42, -0.22, 0.18],
        elbow: [-1.25, 0.2],
        wrist: [0, 0, 0.1],
        fingers: FIST_A,
      },
    },
    end: {
      rightArm: {
        shoulder: [-0.38, 0.26, -0.14],
        elbow: [-1.2, -0.2],
        wrist: [0.22, 0, -0.1],
        fingers: FIST_A,
      },
      leftArm: {
        shoulder: [-0.42, -0.22, 0.18],
        elbow: [-1.25, 0.2],
        wrist: [0, 0, 0.1],
        fingers: FIST_A,
      },
    },
    oscillate: true,
  },
};

// System-specific overrides so LSE vs BSL vs ASL exhibit authentic regional differences
const SYSTEM_OVERRIDES: Partial<Record<SignSystem, Record<string, SignDefinition>>> = {
  BSL: {
    GRACIAS: {
      gloss: "GRACIAS",
      labelEs: "Gracias",
      labelEn: "Thank you (BSL)",
      durationSec: 1.2,
      start: {
        rightArm: {
          shoulder: [-0.82, 0.32, -0.18],
          elbow: [-1.72, -0.15],
          wrist: [0.05, 0, 0.2],
          fingers: FLAT_B,
        },
        leftArm: REST_LEFT_ARM,
        headTilt: [0.04, 0, 0],
      },
      end: {
        rightArm: {
          shoulder: [-0.55, 0.1, -0.24],
          elbow: [-0.95, -0.3],
          wrist: [-0.28, 0, 0.18],
          fingers: FLAT_B,
        },
        leftArm: REST_LEFT_ARM,
        headTilt: [0.1, 0, 0],
      },
    },
    POR_FAVOR: {
      gloss: "POR_FAVOR",
      labelEs: "Por favor",
      labelEn: "Please (BSL)",
      durationSec: 1.2,
      start: {
        rightArm: {
          shoulder: [-0.75, 0.22, -0.2],
          elbow: [-1.58, -0.3],
          wrist: [0.05, 0, 0.3],
          fingers: OPEN_PALM,
        },
        leftArm: REST_LEFT_ARM,
      },
      end: {
        rightArm: {
          shoulder: [-0.48, 0.25, -0.2],
          elbow: [-1.35, -0.3],
          wrist: [0.15, 0, 0.3],
          fingers: OPEN_PALM,
        },
        leftArm: REST_LEFT_ARM,
      },
    },
  },
};

// Dactilología handshapes (one-handed for LSE/ASL; two-handed presentation for BSL)
const LETTER_HANDSHAPES: Record<string, [number, number, number, number, number]> = {
  A: FIST_A,
  B: FLAT_B,
  C: CUPPED_C,
  D: [0.5, 0.04, 0.68, 0.7, 0.72],
  E: [0.75, 0.72, 0.74, 0.76, 0.78],
  F: OK_F,
  G: [0.25, 0.12, 0.94, 0.95, 0.96],
  H: [0.68, 0.06, 0.06, 0.94, 0.95],
  I: [0.7, 0.94, 0.95, 0.96, 0.04],
  J: [0.7, 0.94, 0.95, 0.96, 0.04],
  K: [0.25, 0.05, 0.12, 0.94, 0.96],
  L: L_SHAPE,
  M: [0.8, 0.62, 0.64, 0.66, 0.95],
  N: [0.8, 0.62, 0.64, 0.95, 0.96],
  Ñ: [0.8, 0.62, 0.64, 0.95, 0.96],
  O: PINCH_O,
  P: [0.25, 0.08, 0.35, 0.94, 0.96],
  Q: [0.25, 0.35, 0.94, 0.95, 0.96],
  R: [0.7, 0.06, 0.14, 0.94, 0.95],
  S: [0.65, 0.95, 0.96, 0.96, 0.96],
  T: [0.45, 0.8, 0.94, 0.95, 0.96],
  U: [0.72, 0.04, 0.04, 0.94, 0.95],
  V: PEACE_V,
  W: THREE_W,
  X: [0.7, 0.48, 0.94, 0.95, 0.96],
  Y: HORNS_Y,
  Z: POINT_INDEX,
};

export function getSignDefinition(
  gloss: string,
  system: SignSystem
): SignDefinition | null {
  const clean = gloss.trim().toUpperCase();
  const sysOverride = SYSTEM_OVERRIDES[system]?.[clean];
  if (sysOverride) return sysOverride;
  if (COMMON_SIGNS[clean]) return COMMON_SIGNS[clean];
  return null;
}

export function buildLetterSign(letter: string, system: SignSystem): SignDefinition {
  const upper = letter.toUpperCase();
  const shape = LETTER_HANDSHAPES[upper] ?? OPEN_PALM;
  const isTwoHanded = system === "BSL";

  const rightPose: ArmPose = {
    shoulder: [-0.62, isTwoHanded ? 0.15 : -0.15, -0.22],
    elbow: [-1.32, isTwoHanded ? -0.15 : 0.15],
    wrist: upper === "J" || upper === "Z" ? [0.18, 0.12, 0] : [0.04, 0, 0],
    fingers: shape,
    thumbSpread: upper === "L" || upper === "Y" || upper === "A" ? 0.85 : 0.35,
  };

  const leftPose: ArmPose = isTwoHanded
    ? {
        shoulder: [-0.54, -0.18, 0.18],
        elbow: [-1.28, 0.45],
        wrist: [0.05, 0, 0.25],
        fingers: OPEN_PALM,
        thumbSpread: 0.6,
      }
    : REST_LEFT_ARM;

  return {
    gloss: `LETRA_${upper}`,
    labelEs: `Letra ${upper}`,
    labelEn: `Letter ${upper}`,
    durationSec: 0.62,
    start: {
      rightArm: rightPose,
      leftArm: leftPose,
    },
    end: {
      rightArm: {
        ...rightPose,
        wrist:
          upper === "Ñ" || upper === "Z" || upper === "J"
            ? [-0.1, -0.18, 0.15]
            : [rightPose.wrist[0] + 0.05, rightPose.wrist[1], rightPose.wrist[2]],
      },
      leftArm: leftPose,
    },
  };
}

export function expandGlossSequence(
  tokens: GlossToken[],
  system: SignSystem
): Array<{ token: GlossToken; sign: SignDefinition; subLabel: string }> {
  const timeline: Array<{ token: GlossToken; sign: SignDefinition; subLabel: string }> = [];

  for (const token of tokens) {
    if (token.isFingerspelled || token.gloss.startsWith("FINGERSPELL:")) {
      const word = token.gloss
        .replace(/^FINGERSPELL:/i, "")
        .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "")
        .slice(0, 12);
      const chars = Array.from(word || token.displayLabel.slice(0, 8));
      for (const ch of chars) {
        const normalized = ch
          .toUpperCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        const finalChar = ch.toUpperCase() === "Ñ" ? "Ñ" : normalized;
        if (!/[A-ZÑ]/.test(finalChar)) continue;
        timeline.push({
          token,
          sign: buildLetterSign(finalChar, system),
          subLabel: `${token.displayLabel} (${finalChar})`,
        });
      }
      continue;
    }

    const def = getSignDefinition(token.gloss, system);
    if (def) {
      timeline.push({
        token,
        sign: def,
        subLabel: token.displayLabel,
      });
    } else {
      // Fallback: fingerspell unknown gloss word cleanly
      const word = token.displayLabel.replace(/[^A-Za-zÑñ]/g, "").slice(0, 8);
      for (const ch of Array.from(word)) {
        timeline.push({
          token,
          sign: buildLetterSign(ch.toUpperCase(), system),
          subLabel: `${token.displayLabel} (${ch.toUpperCase()})`,
        });
      }
    }
  }

  return timeline;
}

export function interpolateArmPose(a: ArmPose, b: ArmPose, t: number): ArmPose {
  const lerp = (x: number, y: number) => x + (y - x) * t;
  return {
    shoulder: [
      lerp(a.shoulder[0], b.shoulder[0]),
      lerp(a.shoulder[1], b.shoulder[1]),
      lerp(a.shoulder[2], b.shoulder[2]),
    ],
    elbow: [lerp(a.elbow[0], b.elbow[0]), lerp(a.elbow[1], b.elbow[1])],
    wrist: [
      lerp(a.wrist[0], b.wrist[0]),
      lerp(a.wrist[1], b.wrist[1]),
      lerp(a.wrist[2], b.wrist[2]),
    ],
    fingers: [
      lerp(a.fingers[0], b.fingers[0]),
      lerp(a.fingers[1], b.fingers[1]),
      lerp(a.fingers[2], b.fingers[2]),
      lerp(a.fingers[3], b.fingers[3]),
      lerp(a.fingers[4], b.fingers[4]),
    ],
    thumbSpread: lerp(a.thumbSpread ?? 0.35, b.thumbSpread ?? 0.35),
  };
}
