import {
  DifficultyLevel,
  NvrFillType,
  NvrGlyph,
  NvrShapeType,
  Question,
  QuestionOption,
  SubSkillId,
} from '../types/domain';

const LABELS: ('A' | 'B' | 'C' | 'D' | 'E')[] = ['A', 'B', 'C', 'D', 'E'];

const SHAPES: NvrShapeType[] = [
  'triangle',
  'square',
  'pentagon',
  'hexagon',
  'diamond',
  'star',
  'arrow',
  'L_shape',
  'circle',
  'cross',
];

const ROTATABLE_SHAPES: NvrShapeType[] = ['arrow', 'L_shape', 'triangle', 'pentagon', 'star'];

const FILLS: NvrFillType[] = ['solid', 'outline', 'striped', 'dotted', 'half'];

const COLORS = ['#1e3a8a', '#0f766e', '#6d28d9', '#be123c', '#b45309'];

function pickRandom<T>(arr: T[], seed?: number): T {
  const idx =
    seed !== undefined
      ? Math.abs(Math.floor(seed)) % arr.length
      : Math.floor(Math.random() * arr.length);
  return arr[idx];
}

function shuffleWithCorrect<T>(
  correctItem: T,
  distractors: T[]
): { items: T[]; correctIndex: number } {
  const all = [correctItem, ...distractors.slice(0, 4)];
  const indices = all.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const shuffled = indices.map((i) => all[i]);
  const correctIndex = indices.indexOf(0);
  return { items: shuffled, correctIndex };
}

const SYMMETRIC_X_SHAPES = new Set<NvrShapeType>([
  'circle',
  'square',
  'triangle',
  'pentagon',
  'hexagon',
  'diamond',
  'star',
  'arrow',
  'cross',
]);

const FULL_SYMMETRY_SHAPES = new Set<NvrShapeType>(['circle', 'square', 'hexagon', 'diamond', 'cross']);

/**
 * Computes a visual equivalence key so symmetric shapes flipped along
 * their axis of symmetry are treated as duplicates and never appear twice in options A-E.
 */
export function visualGlyphKey(g: NvrGlyph): string {
  const rot = ((g.rotation % 360) + 360) % 360;
  const fillIsSymmetric = g.fill === 'solid' || g.fill === 'outline' || g.fill === 'dotted';
  const shapeSymmetricX = SYMMETRIC_X_SHAPES.has(g.shape);
  const effectiveFlipX = fillIsSymmetric && shapeSymmetricX ? false : Boolean(g.flipX);
  const effectiveFlipY =
    fillIsSymmetric && FULL_SYMMETRY_SHAPES.has(g.shape) ? false : Boolean(g.flipY);

  // Normalize 180° flip equivalence for symmetric-X shapes (flipY == rot+180 + flipX)
  let normRot = rot;
  if (fillIsSymmetric && g.shape === 'circle') {
    normRot = 0;
  } else if (fillIsSymmetric && (g.shape === 'square' || g.shape === 'cross')) {
    normRot = rot % 90;
  } else if (fillIsSymmetric && g.shape === 'diamond') {
    normRot = rot % 180;
  } else if (fillIsSymmetric && g.shape === 'hexagon') {
    normRot = rot % 60;
  } else if (fillIsSymmetric && shapeSymmetricX && Boolean(g.flipY)) {
    normRot = (rot + 180) % 360;
  }

  return JSON.stringify({
    s: g.shape,
    f: g.fill,
    c: g.color,
    r: normRot,
    n: g.count ?? 1,
    d: Boolean(g.innerDot),
    is: g.innerShape ?? '',
    fx: effectiveFlipX,
    fy: effectiveFlipY && !(fillIsSymmetric && shapeSymmetricX),
    mc: g.markerCorner ?? 'none',
  });
}

function dedupeDistractors(correct: NvrGlyph, candidates: NvrGlyph[]): NvrGlyph[] {
  const seen = new Set<string>([visualGlyphKey(correct)]);
  const unique: NvrGlyph[] = [];
  for (const c of candidates) {
    const k = visualGlyphKey(c);
    if (!seen.has(k)) {
      seen.add(k);
      unique.push(c);
    }
    if (unique.length === 4) break;
  }
  // Fallback mutations if fewer than 4 visually distinct options
  const extraAngles = [45, 90, 135, 180, 225, 270, 315];
  let guard = 0;
  while (unique.length < 4 && guard < 40) {
    guard++;
    const mutated: NvrGlyph = {
      ...correct,
      rotation: (correct.rotation + extraAngles[guard % extraAngles.length]) % 360,
      fill:
        guard > 7
          ? FILLS[(FILLS.indexOf(correct.fill) + guard) % FILLS.length]
          : correct.fill,
      innerDot: guard > 14 ? !correct.innerDot : correct.innerDot,
      flipX: guard > 20 ? !correct.flipX : correct.flipX,
    };
    const k = visualGlyphKey(mutated);
    if (!seen.has(k)) {
      seen.add(k);
      unique.push(mutated);
    }
  }
  return unique;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * 1. NVR Shape Sequences (Levels 1-5)
 * L1: Simple 90° clockwise rotation
 * L2: Rotation + alternating fill
 * L3: Shape side-count progression + alternating inner dot
 * L4: 45°/90° rotation + fill cycle + corner marker movement
 * L5: Multi-attribute rule (rotation + count cycle + fill cycle + inner dot)
 */
export function generateNvrSequenceQuestion(level: DifficultyLevel): Question {
  const color = pickRandom(COLORS);
  const corners: ('tl' | 'tr' | 'br' | 'bl')[] = ['tl', 'tr', 'br', 'bl'];

  let cells: NvrGlyph[] = [];
  let answer: NvrGlyph;
  let distractors: NvrGlyph[] = [];
  let hint1 = '';
  let hint2 = '';
  let explanation = '';
  let trick = 'Check one feature at a time: Rotation → Shading → Dots/Markers.';

  if (level === 1) {
    const shape = pickRandom(ROTATABLE_SHAPES);
    const fill = pickRandom(['solid', 'outline'] as NvrFillType[]);
    const startRot = pickRandom([0, 90, 180, 270]);
    const step = 90;
    cells = [0, 1, 2].map((i) => ({
      shape,
      fill,
      color,
      rotation: (startRot + i * step) % 360,
    }));
    answer = { shape, fill, color, rotation: (startRot + 3 * step) % 360 };
    distractors = [
      { ...answer, rotation: (answer.rotation + 90) % 360 },
      { ...answer, rotation: (answer.rotation + 180) % 360 },
      { ...answer, rotation: (answer.rotation + 270) % 360 },
      { ...answer, fill: fill === 'solid' ? 'outline' : 'solid' },
    ];
    hint1 = 'Watch which way the shape is pointing in each box from left to right.';
    hint2 = 'From Box 1 to Box 2, the shape turns one quarter-turn (90°) clockwise. Keep turning it 90° clockwise!';
    explanation = `Each step turns the ${shape.replace('_', ' ')} 90° clockwise (like the hands of a clock). Turning Box 3 by another 90° clockwise gives the answer.`;
  } else if (level === 2) {
    const shape = pickRandom(ROTATABLE_SHAPES);
    const fillA: NvrFillType = 'solid';
    const fillB: NvrFillType = 'striped';
    const step = pickRandom([90, 270]);
    const dirName = step === 90 ? 'clockwise' : 'anticlockwise';
    const startRot = pickRandom([0, 90, 180]);
    cells = [0, 1, 2, 3].map((i) => ({
      shape,
      fill: i % 2 === 0 ? fillA : fillB,
      color,
      rotation: (startRot + i * step) % 360,
    }));
    answer = {
      shape,
      fill: fillA, // index 4 is even
      color,
      rotation: (startRot + 4 * step) % 360,
    };
    distractors = [
      { ...answer, fill: fillB },
      { ...answer, rotation: (answer.rotation + 180) % 360 },
      { ...answer, rotation: (answer.rotation + 90) % 360, fill: fillB },
      { ...answer, rotation: (answer.rotation + 270) % 360 },
    ];
    hint1 = 'There are TWO simple rules working together: direction and shading.';
    hint2 = `The shading switches Solid → Striped → Solid → Striped. And the shape turns 90° ${dirName} each step.`;
    explanation = `The shading alternates every box (so Box 5 must be Solid), while the shape rotates 90° ${dirName} each time.`;
  } else if (level === 3) {
    const polyOrder: NvrShapeType[] = ['triangle', 'square', 'pentagon', 'hexagon', 'star'];
    const fillCycle: NvrFillType[] = ['outline', 'striped', 'solid'];
    cells = [0, 1, 2, 3].map((i) => ({
      shape: polyOrder[i],
      fill: fillCycle[i % fillCycle.length],
      color,
      rotation: 0,
      innerDot: i % 2 === 1,
    }));
    answer = {
      shape: polyOrder[4],
      fill: fillCycle[4 % fillCycle.length],
      color,
      rotation: 0,
      innerDot: false,
    };
    distractors = [
      { ...answer, innerDot: true },
      { ...answer, fill: 'solid' },
      { ...answer, shape: 'hexagon', innerDot: false },
      { ...answer, fill: 'outline', innerDot: true },
    ];
    hint1 = 'Look at three things separately: the shape itself, its shading cycle, and the centre dot.';
    hint2 = 'Shading repeats in a 3-step cycle (Outline → Striped → Solid → Outline → ?). Does the centre dot appear on Box 5?';
    explanation = `The shapes progress through Triangle → Square → Pentagon → Hexagon → Star. The shading follows a 3-step loop (so Box 5 is Striped), and the inner dot alternates Off/On/Off/On/Off.`;
  } else if (level === 4) {
    const shape = pickRandom(['arrow', 'L_shape', 'triangle'] as NvrShapeType[]);
    const fillCycle: NvrFillType[] = ['solid', 'outline', 'dotted'];
    const startRot = pickRandom([0, 45, 90]);
    cells = [0, 1, 2, 3].map((i) => ({
      shape,
      fill: fillCycle[i % 3],
      color,
      rotation: (startRot + i * 90) % 360,
      markerCorner: corners[i % 4],
    }));
    answer = {
      shape,
      fill: fillCycle[4 % 3],
      color,
      rotation: (startRot + 4 * 90) % 360,
      markerCorner: corners[0],
    };
    distractors = [
      { ...answer, markerCorner: corners[1] },
      { ...answer, fill: 'dotted' },
      { ...answer, rotation: (answer.rotation + 90) % 360 },
      { ...answer, markerCorner: corners[3], fill: 'solid' },
    ];
    hint1 = 'Track the little corner dot separately from the main shape!';
    hint2 = 'The corner dot moves clockwise around the box corners (TL → TR → BR → BL → ?). The main shape also turns 90° clockwise and cycles through 3 shadings.';
    explanation = `Three rules combine: (1) the corner marker moves one corner clockwise back to top-left, (2) the shape turns 90° clockwise each time, and (3) shading cycles Solid → Outline → Dotted → Solid → Outline.`;
  } else {
    // Level 5: 45° rotation + count increase/cycle + corner marker anticlockwise + shading
    const shape = pickRandom(['arrow', 'triangle', 'diamond'] as NvrShapeType[]);
    const fillCycle: NvrFillType[] = ['solid', 'half', 'striped', 'outline'];
    const startRot = 0;
    cells = [0, 1, 2, 3].map((i) => ({
      shape,
      fill: fillCycle[i % 4],
      color,
      rotation: (startRot + i * 45) % 360,
      markerCorner: corners[(4 - (i % 4)) % 4],
      innerDot: i % 2 === 0,
    }));
    answer = {
      shape,
      fill: fillCycle[0],
      color,
      rotation: 180,
      markerCorner: corners[0],
      innerDot: true,
    };
    distractors = [
      { ...answer, rotation: 135 },
      { ...answer, innerDot: false },
      { ...answer, fill: 'half' },
      { ...answer, markerCorner: corners[3] },
    ];
    hint1 = 'Break this Kent Level 5 sequence into 4 mini-checks: 45° turn, shading loop, corner dot direction, and centre dot.';
    hint2 = 'Notice the shape rotates by half a quarter-turn (45°) clockwise each box: 0° → 45° → 90° → 135° → 180°.';
    explanation = `At Level 5, four rules act together: rotation increases by 45° clockwise (landing on 180°), shading completes its 4-step loop back to Solid, the corner dot moves anticlockwise back to top-left, and the centre dot returns.`;
    trick = 'Eliminate wrong options one rule at a time — you rarely need to solve all 4 rules in your head at once!';
  }

  const uniqueDistractors = dedupeDistractors(answer, distractors);
  const { items, correctIndex } = shuffleWithCorrect(answer, uniqueDistractors);
  const options: QuestionOption[] = items.map((glyph, idx) => ({
    label: LABELS[idx],
    nvrGlyph: glyph,
  }));

  return {
    id: uid('nvr-seq'),
    pillar: 'reasoning',
    subSkillId: 'nvr_sequences',
    difficultyLevel: level,
    prompt: 'Which figure comes next in the sequence?',
    nvrPrompt: {
      kind: 'sequence',
      cells: [...cells, null],
    },
    options,
    correctLabel: LABELS[correctIndex],
    hint1,
    hint2,
    explanation,
    trickToRemember: trick,
    source: 'procedural_nvr',
  };
}

/**
 * 2. NVR Rotations (Levels 1-5)
 */
export function generateNvrRotationQuestion(level: DifficultyLevel): Question {
  const color = pickRandom(COLORS);
  const shape = pickRandom(['L_shape', 'arrow', 'triangle', 'pentagon'] as NvrShapeType[]);
  // Use asymmetric shading ('half' or 'striped') on symmetric shapes so flips are always visibly distinct
  const fill: NvrFillType =
    shape === 'L_shape'
      ? pickRandom(['solid', 'striped', 'half'] as NvrFillType[])
      : pickRandom(['half', 'striped'] as NvrFillType[]);
  const startRot = pickRandom([0, 90, 180, 270]);
  const angle = level <= 2 ? 90 : level === 3 ? 180 : level === 4 ? 270 : 135;
  const dirText = angle === 270 ? '90° anticlockwise (or 270° clockwise)' : `${angle}° clockwise`;
  const corners: ('tl' | 'tr' | 'br' | 'bl')[] = ['tl', 'tr', 'br', 'bl'];
  const startCornerIdx = level >= 3 ? Math.floor(Math.random() * 4) : -1;

  const base: NvrGlyph = {
    shape,
    fill,
    color,
    rotation: startRot,
    markerCorner: startCornerIdx >= 0 ? corners[startCornerIdx] : 'none',
    innerDot: level >= 4,
  };

  const quarterSteps = Math.round(angle / 90);
  const answer: NvrGlyph = {
    ...base,
    rotation: (startRot + angle) % 360,
    markerCorner:
      startCornerIdx >= 0 ? corners[(startCornerIdx + quarterSteps) % 4] : 'none',
  };

  const distractors: NvrGlyph[] = [
    { ...answer, flipX: true }, // Classic reflection trap!
    { ...answer, rotation: (answer.rotation + 90) % 360 },
    { ...answer, rotation: (answer.rotation + 180) % 360 },
    { ...answer, rotation: (answer.rotation + 270) % 360 },
    {
      ...answer,
      flipX: true,
      rotation: (answer.rotation + 90) % 360,
      markerCorner: startCornerIdx >= 0 ? corners[(startCornerIdx + 2) % 4] : 'none',
    },
  ];

  const uniqueDistractors = dedupeDistractors(answer, distractors);
  const { items, correctIndex } = shuffleWithCorrect(answer, uniqueDistractors);

  return {
    id: uid('nvr-rot'),
    pillar: 'reasoning',
    subSkillId: 'nvr_rotations',
    difficultyLevel: level,
    prompt: `Which option shows this shape rotated ${dirText} (without flipping it)?`,
    nvrPrompt: {
      kind: 'transform_pair',
      cells: [base],
      caption: `Rotate ${dirText}`,
    },
    options: items.map((g, i) => ({ label: LABELS[i], nvrGlyph: g })),
    correctLabel: LABELS[correctIndex],
    hint1: 'Imagine pinning the middle of the shape to the page and turning the paper — never flip it over!',
    hint2: `Pick one sharp tip or edge on the shape and trace where it lands after turning ${dirText}.`,
    explanation: `When you rotate the shape ${dirText}, its direction turns smoothly without mirroring. Watch out for flipped (reflected) distractors!`,
    trickToRemember: 'Rotation = turning a steering wheel. Reflection = flipping a pancake. Never mix them up!',
    source: 'procedural_nvr',
  };
}

/**
 * 3. NVR Reflections (Levels 1-5)
 */
export function generateNvrReflectionQuestion(level: DifficultyLevel): Question {
  const color = pickRandom(COLORS);
  const shape = pickRandom(['L_shape', 'arrow', 'triangle'] as NvrShapeType[]);
  const fill: NvrFillType =
    shape === 'L_shape' ? pickRandom(['half', 'striped', 'solid'] as NvrFillType[]) : 'half';
  const isVerticalMirror = level % 2 === 1; // vertical mirror line flips left-right (flipX)
  const startRot = level <= 2 ? (shape === 'L_shape' ? 0 : 90) : pickRandom([45, 90, 135]);
  const startCorner = level >= 3 ? pickRandom(['tl', 'tr', 'bl', 'br'] as const) : 'none';

  const flipCorner = (c: 'tl' | 'tr' | 'bl' | 'br' | 'none') => {
    if (c === 'none') return 'none';
    if (isVerticalMirror) {
      return c === 'tl' ? 'tr' : c === 'tr' ? 'tl' : c === 'bl' ? 'br' : 'bl';
    }
    return c === 'tl' ? 'bl' : c === 'bl' ? 'tl' : c === 'tr' ? 'br' : 'tr';
  };

  const base: NvrGlyph = {
    shape,
    fill,
    color,
    rotation: startRot,
    markerCorner: startCorner,
    innerDot: level >= 4,
  };

  const answer: NvrGlyph = {
    ...base,
    flipX: isVerticalMirror,
    flipY: !isVerticalMirror,
    markerCorner: flipCorner(startCorner),
  };

  const distractors: NvrGlyph[] = [
    { ...base, rotation: (startRot + 180) % 360 }, // Rotation trap
    { ...base, flipX: !isVerticalMirror, flipY: isVerticalMirror }, // Wrong mirror axis
    { ...base, rotation: (startRot + 90) % 360 },
    {
      ...answer,
      markerCorner: startCorner !== 'none' ? startCorner : 'none',
      fill: fill === 'solid' ? 'outline' : 'solid',
    },
  ];

  const uniqueDistractors = dedupeDistractors(answer, distractors);
  const { items, correctIndex } = shuffleWithCorrect(answer, uniqueDistractors);

  const axisLabel = isVerticalMirror
    ? 'a vertical mirror line (left ↔ right flip)'
    : 'a horizontal mirror line (top ↔ bottom flip)';

  return {
    id: uid('nvr-ref'),
    pillar: 'reasoning',
    subSkillId: 'nvr_reflections',
    difficultyLevel: level,
    prompt: `Which option shows the exact reflection across ${axisLabel}?`,
    nvrPrompt: {
      kind: 'transform_pair',
      cells: [base],
      caption: isVerticalMirror ? 'Reflect Left ↔ Right' : 'Reflect Top ↕ Bottom',
    },
    options: items.map((g, i) => ({ label: LABELS[i], nvrGlyph: g })),
    correctLabel: LABELS[correctIndex],
    hint1: isVerticalMirror
      ? 'Anything on the left swaps to the right, but top stays at the top!'
      : 'Anything at the top flips to the bottom, while left stays on the left!',
    hint2: 'Check the closest edge to the mirror line — in the reflection, that same edge must still be closest to the mirror.',
    explanation: `Reflecting across ${axisLabel} reverses only that axis. Options that simply rotated the shape will point the wrong way.`,
    trickToRemember: 'Closest to the mirror stays closest to the mirror!',
    source: 'procedural_nvr',
  };
}

/**
 * 4. NVR Odd One Out (Levels 1-5)
 */
export function generateNvrOddOneOutQuestion(level: DifficultyLevel): Question {
  const color = pickRandom(COLORS);
  let common: NvrGlyph[];
  let odd: NvrGlyph;
  let ruleExplanation: string;
  let hint1: string;
  let hint2: string;

  if (level <= 2) {
    // 4 same fill/shading, 1 different fill
    const commonFill: NvrFillType = pickRandom(['solid', 'striped', 'dotted']);
    const oddFill: NvrFillType = commonFill === 'solid' ? 'outline' : 'solid';
    const shapes = SHAPES.slice(0, 5);
    common = shapes.slice(0, 4).map((s, idx) => ({
      shape: s,
      fill: commonFill,
      color,
      rotation: idx * 90,
    }));
    odd = {
      shape: shapes[4],
      fill: oddFill,
      color,
      rotation: 0,
    };
    ruleExplanation = `Four figures all have "${commonFill}" shading, whereas the odd one out has "${oddFill}" shading.`;
    hint1 = 'Ignore the shape names for a second — look closely at how each shape is shaded inside.';
    hint2 = `Count how many shapes are ${commonFill}. One figure breaks that shading rule!`;
  } else if (level === 3) {
    // 4 have exact same shape rotated differently, 1 is flipped (reflection)!
    const shape: NvrShapeType = 'L_shape';
    common = [0, 90, 180, 270].map((rot) => ({
      shape,
      fill: 'solid',
      color,
      rotation: rot,
    }));
    odd = {
      shape,
      fill: 'solid',
      color,
      rotation: 90,
      flipX: true,
    };
    ruleExplanation = `Four L-shapes are just rotated versions of the exact same shape. The odd one out has been flipped (mirrored)!`;
    hint1 = 'All five look like the same L-shape turned around — but one has been secretly flipped like a mirror!';
    hint2 = 'Imagine turning each L-shape upright so the long back is vertical. Which one has its foot pointing the opposite way?';
  } else {
    // Level 4-5: Compound rule — 4 figures have matching count/dot relationship (solid -> inner dot, outline -> no dot), 1 breaks it
    const shapes: NvrShapeType[] = ['triangle', 'square', 'pentagon', 'hexagon', 'diamond'];
    common = [
      { shape: shapes[0], fill: 'solid', color, rotation: 0, innerDot: true, markerCorner: 'tl' },
      { shape: shapes[1], fill: 'outline', color, rotation: 0, innerDot: false, markerCorner: 'tr' },
      { shape: shapes[2], fill: 'solid', color, rotation: 0, innerDot: true, markerCorner: 'br' },
      { shape: shapes[3], fill: 'outline', color, rotation: 0, innerDot: false, markerCorner: 'bl' },
    ];
    odd = {
      shape: shapes[4],
      fill: 'solid',
      color,
      rotation: 0,
      innerDot: false, // Breaks the Solid = Inner Dot rule!
      markerCorner: 'tl',
    };
    ruleExplanation =
      'In four of the five boxes, every SOLID shape has a white centre dot and every OUTLINE shape has no centre dot. The odd one out is solid without a centre dot.';
    hint1 = 'Look for a hidden link between the shading of a shape and whether it has a centre dot.';
    hint2 = 'Check every solid shape: does it have a centre dot? One box breaks the rule!';
  }

  const { items, correctIndex } = shuffleWithCorrect(odd, common);

  return {
    id: uid('nvr-odd'),
    pillar: 'reasoning',
    subSkillId: 'nvr_odd_one_out',
    difficultyLevel: level,
    prompt: 'Four of these figures share a hidden rule. Which one is the ODD ONE OUT?',
    nvrPrompt: {
      kind: 'odd_one_out_prompt',
      cells: [],
      caption: 'Compare A, B, C, D and E carefully',
    },
    options: items.map((g, i) => ({ label: LABELS[i], nvrGlyph: g })),
    correctLabel: LABELS[correctIndex],
    hint1,
    hint2,
    explanation: ruleExplanation,
    trickToRemember: 'Use "SPAN": check Shape, Position/Rotation, Addition (dots/lines), and Number/Shading.',
    source: 'procedural_nvr',
  };
}

/**
 * 5. NVR 2x2 and 3x3 Matrices (Levels 1-5)
 */
export function generateNvrMatrixQuestion(level: DifficultyLevel): Question {
  const color = pickRandom(COLORS);

  if (level <= 2) {
    // 2x2 matrix: Row = shape, Column = fill (or rotation)
    const s1 = pickRandom(['triangle', 'square', 'pentagon'] as NvrShapeType[]);
    const s2 = pickRandom(['hexagon', 'diamond', 'star'] as NvrShapeType[]);
    const f1: NvrFillType = 'outline';
    const f2: NvrFillType = level === 1 ? 'solid' : 'striped';

    const cells: (NvrGlyph | null)[] = [
      { shape: s1, fill: f1, color, rotation: 0 },
      { shape: s1, fill: f2, color, rotation: level === 2 ? 90 : 0 },
      { shape: s2, fill: f1, color, rotation: 0 },
      null,
    ];
    const answer: NvrGlyph = {
      shape: s2,
      fill: f2,
      color,
      rotation: level === 2 ? 90 : 0,
    };
    const distractors: NvrGlyph[] = [
      { shape: s1, fill: f2, color, rotation: answer.rotation },
      { shape: s2, fill: f1, color, rotation: answer.rotation },
      { shape: s2, fill: 'dotted', color, rotation: answer.rotation },
      { shape: s2, fill: f2, color, rotation: (answer.rotation + 180) % 360, innerDot: true },
    ];
    const uniqueDistractors = dedupeDistractors(answer, distractors);
    const { items, correctIndex } = shuffleWithCorrect(answer, uniqueDistractors);

    return {
      id: uid('nvr-mat2'),
      pillar: 'reasoning',
      subSkillId: 'nvr_matrices',
      difficultyLevel: level,
      prompt: 'Which figure completes the 2×2 grid?',
      nvrPrompt: { kind: 'matrix_2x2', cells },
      options: items.map((g, i) => ({ label: LABELS[i], nvrGlyph: g })),
      correctLabel: LABELS[correctIndex],
      hint1: 'Look across the top row to discover what changes from left to right.',
      hint2: `The bottom row keeps the ${s2} shape, and applies the same right-hand column shading (${f2})${level === 2 ? ' and 90° turn' : ''}.`,
      explanation: `Each row uses one shape, and going from left to right changes the shading from ${f1} to ${f2}${level === 2 ? ' with a 90° clockwise turn' : ''}.`,
      trickToRemember: 'Solve matrices in two steps: check the ROW rule first, then check the COLUMN rule.',
      source: 'procedural_nvr',
    };
  }

  // Levels 3-5: 3x3 Matrix!
  // Every row has all 3 shapes (Latin square or row-consistent) + every column has a fill rule + rotation rule at L4-5
  const rowShapes: NvrShapeType[] = ['triangle', 'square', 'hexagon'];
  const colFills: NvrFillType[] = ['outline', 'striped', 'solid'];
  const useLatinSquare = level >= 4;
  const useCornerMarker = level === 5;
  const corners: ('tl' | 'tr' | 'br')[] = ['tl', 'tr', 'br'];

  const makeCell = (r: number, c: number): NvrGlyph => ({
    shape: useLatinSquare ? rowShapes[(r + c) % 3] : rowShapes[r],
    fill: colFills[c],
    color,
    rotation: level >= 4 ? c * 90 : 0,
    markerCorner: useCornerMarker ? corners[r] : 'none',
    innerDot: level === 5 ? (r + c) % 2 === 0 : false,
  });

  const cells: (NvrGlyph | null)[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) {
        cells.push(null);
      } else {
        cells.push(makeCell(r, c));
      }
    }
  }

  const answer = makeCell(2, 2);
  const distractors: NvrGlyph[] = [
    { ...answer, shape: rowShapes[(2 + 1) % 3] },
    { ...answer, fill: 'striped' },
    { ...answer, rotation: (answer.rotation + 90) % 360 },
    { ...answer, innerDot: !answer.innerDot, fill: 'outline' },
  ];
  const uniqueDistractors = dedupeDistractors(answer, distractors);
  const { items, correctIndex } = shuffleWithCorrect(answer, uniqueDistractors);

  return {
    id: uid('nvr-mat3'),
    pillar: 'reasoning',
    subSkillId: 'nvr_matrices',
    difficultyLevel: level,
    prompt: 'Which figure completes the 3×3 matrix?',
    nvrPrompt: { kind: 'matrix_3x3', cells },
    options: items.map((g, i) => ({ label: LABELS[i], nvrGlyph: g })),
    correctLabel: LABELS[correctIndex],
    hint1: useLatinSquare
      ? 'Check which shape is missing from the bottom row — every row must contain one triangle, one square, and one hexagon!'
      : 'Look down the right-hand column for the shading, and across the bottom row for the shape.',
    hint2: `Column 3 is always SOLID${level >= 4 ? ' and rotated 180°' : ''}. Combine that with the missing shape (${answer.shape}) for the bottom-right box.`,
    explanation: `In this 3×3 matrix, Column 3 always has SOLID shading${useLatinSquare ? ', each row contains all three shapes once (so the missing shape is ' + answer.shape + '), and columns rotate 0° → 90° → 180°' : ' and Row 3 uses the hexagon shape'}.${useCornerMarker ? ' Also, Row 3 keeps the bottom-right corner marker and the checkerboard centre dot returns.' : ''}`,
    trickToRemember: 'In a 3×3 matrix, check "1 of each per row" (like Sudoku!) before anything else.',
    source: 'procedural_nvr',
  };
}

export function generateNvrQuestion(subSkillId: SubSkillId, level: DifficultyLevel): Question {
  switch (subSkillId) {
    case 'nvr_sequences':
      return generateNvrSequenceQuestion(level);
    case 'nvr_rotations':
      return generateNvrRotationQuestion(level);
    case 'nvr_reflections':
      return generateNvrReflectionQuestion(level);
    case 'nvr_odd_one_out':
      return generateNvrOddOneOutQuestion(level);
    case 'nvr_matrices':
      return generateNvrMatrixQuestion(level);
    default:
      return generateNvrSequenceQuestion(level);
  }
}
