import { DifficultyLevel, PillarId, Question, SubSkillId } from '../types/domain';
import { SUB_SKILL_MAP } from './curriculum';
import { ENGLISH_QUESTIONS } from './bankEnglish';
import { MATHS_QUESTIONS } from './bankMaths';
import { VR_QUESTIONS } from './bankVR';
import { generateNvrQuestion } from './nvrGenerator';

const STATIC_BANK: Question[] = [...ENGLISH_QUESTIONS, ...MATHS_QUESTIONS, ...VR_QUESTIONS];

const LABELS: ('A' | 'B' | 'C' | 'D' | 'E')[] = ['A', 'B', 'C', 'D', 'E'];

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeNumericOptions(
  correct: number,
  offsets: number[],
  format: (n: number) => string = (n) => String(n)
): { options: { label: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }[]; correctLabel: 'A' | 'B' | 'C' | 'D' | 'E' } {
  const uniqueVals = new Set<number>([correct]);
  const vals = [correct];
  for (const off of offsets) {
    const candidate = correct + off;
    if (candidate > 0 && !uniqueVals.has(candidate)) {
      uniqueVals.add(candidate);
      vals.push(candidate);
    }
    if (vals.length === 5) break;
  }
  let step = 1;
  while (vals.length < 5) {
    const cand = correct + step * 3;
    if (!uniqueVals.has(cand)) {
      uniqueVals.add(cand);
      vals.push(cand);
    }
    step++;
  }
  // Shuffle
  for (let i = vals.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [vals[i], vals[j]] = [vals[j], vals[i]];
  }
  const correctIdx = vals.indexOf(correct);
  return {
    options: vals.map((v, idx) => ({ label: LABELS[idx], text: format(v) })),
    correctLabel: LABELS[correctIdx],
  };
}

/**
 * Procedural offline generator for fresh Maths & VR variations so
 * Conquer My Mistakes, Scaffolded Mini-Lessons, and long Exam Simulations
 * always deliver genuinely fresh numbers and problems even without Gemini!
 */
export function generateProceduralMathOrVr(subSkillId: SubSkillId, level: DifficultyLevel): Question | null {
  const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  if (subSkillId === 'math_arithmetic') {
    if (level <= 2) {
      const a = randInt(140, 580);
      const b = randInt(125, 390);
      const ans = a + b;
      const { options, correctLabel } = makeNumericOptions(ans, [-10, 10, -100, 2]);
      return {
        id: uid('proc-arith'),
        pillar: 'maths',
        subSkillId,
        difficultyLevel: level,
        prompt: `Calculate: ${a} + ${b}`,
        options,
        correctLabel,
        hint1: 'Break the second number into hundreds, tens and ones.',
        hint2: `${a} + ${Math.floor(b / 100) * 100} = ${a + Math.floor(b / 100) * 100}. Now add the remaining ${b % 100}!`,
        explanation: `Adding by place value: ${a} + ${b} = ${ans}.`,
        trickToRemember: 'Partition hundreds → tens → ones to avoid carrying slips.',
        source: 'starter',
      };
    }
    if (level === 3) {
      const a = randInt(4, 12);
      const b = randInt(3, 8);
      const c = randInt(9, 16);
      const d = randInt(2, 6);
      const ans = a + b * (c - d);
      const trap = (a + b) * (c - d);
      const { options, correctLabel } = makeNumericOptions(ans, [trap - ans, 4, -4, 10]);
      return {
        id: uid('proc-arith'),
        pillar: 'maths',
        subSkillId,
        difficultyLevel: level,
        prompt: `Work out using BIDMAS: ${a} + ${b} × (${c} − ${d})`,
        options,
        correctLabel,
        hint1: 'Brackets first, then Multiply, then Add last!',
        hint2: `(${c} − ${d}) = ${c - d}. Next multiply ${b} × ${c - d} = ${b * (c - d)}, then add ${a}.`,
        explanation: `Following BIDMAS: ${c} − ${d} = ${c - d}, ${b} × ${c - d} = ${b * (c - d)}, and ${a} + ${b * (c - d)} = ${ans}.`,
        trickToRemember: 'Always do Brackets → Multiply/Divide → Add/Subtract!',
        source: 'starter',
      };
    }
    // Level 4-5 distributive shortcut
    const k = randInt(23, 67);
    const x = randInt(18, 44);
    const y = 100 - x;
    const ans = k * 100;
    const { options, correctLabel } = makeNumericOptions(ans, [-100, 100, -k * 10, k * 10]);
    return {
      id: uid('proc-arith'),
      pillar: 'maths',
      subSkillId,
      difficultyLevel: level,
      prompt: `Use a smart shortcut to calculate: ${k} × ${x} + ${k} × ${y}`,
      options,
      correctLabel,
      hint1: `Notice ${k} appears in BOTH multiplications! Pull ${k} outside brackets.`,
      hint2: `${k} × (${x} + ${y}) = ${k} × 100!`,
      explanation: `Factoring out ${k} gives ${k} × (${x} + ${y}) = ${k} × 100 = ${ans}.`,
      trickToRemember: 'Shared multiplier? Pull it out and add the other two numbers first!',
      source: 'starter',
    };
  }

  if (subSkillId === 'math_fdp') {
    if (level <= 2) {
      const base = randInt(4, 12) * 20; // 80..240
      const pct = level === 1 ? 25 : 15;
      const discount = (base * pct) / 100;
      const sale = base - discount;
      const { options, correctLabel } = makeNumericOptions(sale, [discount - sale, 4, -4, 10], (n) => `£${n}`);
      return {
        id: uid('proc-fdp'),
        pillar: 'maths',
        subSkillId,
        difficultyLevel: level,
        prompt: `A coat originally costs £${base}. It is reduced by ${pct}% in a sale. What is the new sale price?`,
        options,
        correctLabel,
        hint1: `Find ${pct}% of £${base} first, then SUBTRACT it from £${base}.`,
        hint2: `${pct}% of £${base} = £${discount}. Now calculate £${base} − £${discount}!`,
        explanation: `${pct}% of £${base} is £${discount}, so the sale price is £${base} − £${discount} = £${sale}.`,
        trickToRemember: 'Always check whether the question asks for the discount or the final price!',
        source: 'starter',
      };
    }
    // Level 3-5 reverse percentage
    const orig = randInt(6, 15) * 20; // 120..300
    const sale = Math.round(orig * 0.8);
    const { options, correctLabel } = makeNumericOptions(
      orig,
      [Math.round(sale * 1.2) - orig, -10, 10, 20],
      (n) => `£${n}`
    );
    return {
      id: uid('proc-fdp'),
      pillar: 'maths',
      subSkillId,
      difficultyLevel: level,
      prompt: `After a 20% discount, a scooter costs £${sale}. What was its original price before the discount?`,
      options,
      correctLabel,
      hint1: `Do not add 20% of £${sale}! Ask: £${sale} equals what percentage of the original price?`,
      hint2: `80% = £${sale}. Divide by 4 to find 20% (= £${sale / 4}), then multiply by 5 for 100%!`,
      explanation: `£${sale} is 80% of the original price. So 20% = £${sale / 4}, and 100% = £${orig}.`,
      trickToRemember: 'Reverse %: match the sale price to (100% − discount%), scale down to 20% or 10%, then up to 100%!',
      source: 'starter',
    };
  }

  if (subSkillId === 'math_ratio') {
    const a = randInt(2, 5);
    const b = randInt(a + 1, 8);
    const unit = randInt(4, 12);
    if (level <= 3) {
      const total = (a + b) * unit;
      const ans = b * unit;
      const { options, correctLabel } = makeNumericOptions(ans, [a * unit - ans, unit, -unit, unit * 2], (n) => `£${n}`);
      return {
        id: uid('proc-ratio'),
        pillar: 'maths',
        subSkillId,
        difficultyLevel: level,
        prompt: `£${total} is shared between Zara and Liam in the ratio ${a} : ${b}. How much does Liam get?`,
        options,
        correctLabel,
        hint1: `Add the ratio parts (${a} + ${b}) first to find total shares.`,
        hint2: `${a + b} parts = £${total} → 1 part = £${unit}. Liam gets ${b} parts!`,
        explanation: `1 part = £${total} ÷ ${a + b} = £${unit}. Liam’s ${b} parts = ${b} × £${unit} = £${ans}.`,
        trickToRemember: 'Add → Divide → Multiply for sharing in a ratio!',
        source: 'starter',
      };
    }
    const diff = (b - a) * unit;
    const total = (a + b) * unit;
    const { options, correctLabel } = makeNumericOptions(total, [-unit, unit, -unit * 2, unit * 2]);
    return {
      id: uid('proc-ratio'),
      pillar: 'maths',
      subSkillId,
      difficultyLevel: level,
      prompt: `Marbles are shared in the ratio ${a} : ${b}. The larger share has ${diff} more marbles than the smaller share. How many marbles are there in total?`,
      options,
      correctLabel,
      hint1: `Subtract the ratio parts (${b} − ${a}) to match the ${diff} extra marbles.`,
      hint2: `${b - a} parts = ${diff} → 1 part = ${unit}. Total parts = ${a + b}!`,
      explanation: `${b - a} parts equal ${diff}, so 1 part = ${unit}. Total = ${a + b} × ${unit} = ${total}.`,
      trickToRemember: '"More than" ratio problem? Subtract parts to find 1 part!',
      source: 'starter',
    };
  }

  if (subSkillId === 'math_geometry') {
    if (level <= 2) {
      const a1 = randInt(35, 75);
      const a2 = randInt(40, 80);
      const ans = 180 - a1 - a2;
      const { options, correctLabel } = makeNumericOptions(ans, [5, -5, 10, -10], (n) => `${n}°`);
      return {
        id: uid('proc-geom'),
        pillar: 'maths',
        subSkillId,
        difficultyLevel: level,
        prompt: `Two angles inside a triangle measure ${a1}° and ${a2}°. What is the size of the third angle?`,
        options,
        correctLabel,
        hint1: 'All three angles inside a triangle add up to 180°.',
        hint2: `${a1}° + ${a2}° = ${a1 + a2}°. Subtract that from 180°!`,
        explanation: `180° − (${a1}° + ${a2}°) = 180° − ${a1 + a2}° = ${ans}°.`,
        trickToRemember: 'Triangle = 180°!',
        source: 'starter',
      };
    }
    const base = randInt(4, 11) * 2;
    const height = randInt(5, 13);
    const area = (base * height) / 2;
    const { options, correctLabel } = makeNumericOptions(area, [area, 6, -6, 12], (n) => `${n} cm²`);
    return {
      id: uid('proc-geom'),
      pillar: 'maths',
      subSkillId,
      difficultyLevel: level,
      prompt: `A triangle has a base of ${base} cm and a perpendicular height of ${height} cm. What is its area?`,
      options,
      correctLabel,
      hint1: 'Remember a triangle is half of a rectangle: (base × height) ÷ 2.',
      hint2: `${base} × ${height} = ${base * height}. Now halve it!`,
      explanation: `Area = (${base} × ${height}) ÷ 2 = ${base * height} ÷ 2 = ${area} cm².`,
      trickToRemember: 'Triangle area = Half × Base × Height!',
      source: 'starter',
    };
  }

  if (subSkillId === 'math_word_problems') {
    const count = randInt(4, 6);
    const oldMean = randInt(11, 20);
    const inc = randInt(2, 4);
    const newMean = oldMean + inc;
    const ans = (count + 1) * newMean - count * oldMean;
    const { options, correctLabel } = makeNumericOptions(ans, [-2, 2, -4, 4]);
    return {
      id: uid('proc-word'),
      pillar: 'maths',
      subSkillId,
      difficultyLevel: level,
      prompt: `The mean of ${count} numbers is ${oldMean}. When one more number is added, the mean rises to ${newMean}. What is the new number?`,
      options,
      correctLabel,
      hint1: 'Turn both means into TOTALS: Total = Mean × How many numbers.',
      hint2: `Old total = ${count} × ${oldMean} = ${count * oldMean}. New total = ${count + 1} × ${newMean} = ${(count + 1) * newMean}. Subtract them!`,
      explanation: `New total (${(count + 1) * newMean}) − Old total (${count * oldMean}) = ${ans}.`,
      trickToRemember: 'Mean word problem? Always compute Total = Mean × Count first!',
      source: 'starter',
    };
  }

  if (subSkillId === 'vr_series') {
    if (level <= 2) {
      const start = randInt(4, 18);
      const step = randInt(4, 9);
      const seq = [0, 1, 2, 3, 4].map((i) => start + i * step);
      const ans = start + 5 * step;
      const { options, correctLabel } = makeNumericOptions(ans, [-1, 1, 2, -2]);
      return {
        id: uid('proc-vrs'),
        pillar: 'reasoning',
        subSkillId,
        difficultyLevel: level,
        prompt: `Find the next number in the series:\n${seq.join(',  ')},  [ ? ]`,
        options,
        correctLabel,
        hint1: 'Find the difference between the first two numbers and check if it stays the same.',
        hint2: `Each number jumps by +${step}. Add ${step} to ${seq[4]}!`,
        explanation: `The series adds +${step} every step, so ${seq[4]} + ${step} = ${ans}.`,
        trickToRemember: 'Write the jumps between every pair first!',
        source: 'starter',
      };
    }
    const start = randInt(2, 8);
    const inc = level >= 4 ? 3 : 2;
    const seq = [start];
    let diff = inc;
    for (let i = 0; i < 4; i++) {
      seq.push(seq[seq.length - 1] + diff);
      diff += inc;
    }
    const ans = seq[seq.length - 1] + diff;
    const { options, correctLabel } = makeNumericOptions(ans, [-inc, inc, -2, 2]);
    return {
      id: uid('proc-vrs'),
      pillar: 'reasoning',
      subSkillId,
      difficultyLevel: level,
      prompt: `Find the next number in the series:\n${seq.join(',  ')},  [ ? ]`,
      options,
      correctLabel,
      hint1: 'Write the jumps between neighbours — the jumps themselves are increasing!',
      hint2: `The jumps grow by +${inc} each step, so the next jump is +${diff}. Add ${diff} to ${seq[4]}!`,
      explanation: `The differences increase by +${inc} each time, making the next jump +${diff}: ${seq[4]} + ${diff} = ${ans}.`,
      trickToRemember: 'Growing jumps? Check the second row of differences!',
      source: 'starter',
    };
  }

  return null;
}

export function getQuestionsForSubSkill(
  subSkillId: SubSkillId,
  targetLevel: DifficultyLevel,
  count: number,
  excludeIds: Set<string> = new Set()
): Question[] {
  const def = SUB_SKILL_MAP[subSkillId];
  const result: Question[] = [];

  // NVR is 100% procedural inline SVG so every single question is crisp & fresh!
  if (def.track === 'nvr') {
    for (let i = 0; i < count; i++) {
      result.push(generateNvrQuestion(subSkillId, targetLevel));
    }
    return result;
  }

  // Pull matching level first, then adjacent levels from static bank
  const matching = STATIC_BANK.filter(
    (q) => q.subSkillId === subSkillId && !excludeIds.has(q.id)
  ).sort((a, b) => Math.abs(a.difficultyLevel - targetLevel) - Math.abs(b.difficultyLevel - targetLevel));

  for (const q of matching) {
    if (result.length >= count) break;
    result.push({ ...q, id: `${q.id}-${Math.random().toString(36).slice(2, 5)}` });
    excludeIds.add(q.id);
  }

  // Top up with procedural Maths/VR if needed
  let guard = 0;
  while (result.length < count && guard < 10) {
    guard++;
    const proc = generateProceduralMathOrVr(subSkillId, targetLevel);
    if (proc) {
      result.push(proc);
    } else if (matching.length > 0) {
      // Reuse with fresh instance id if static-only English/VR subskill
      const pick = matching[(result.length + guard) % matching.length];
      result.push({ ...pick, id: `${pick.id}-r${guard}-${Date.now().toString(36)}` });
    } else {
      break;
    }
  }

  return result;
}

export function getStarterQuestionsByPillar(
  pillar: PillarId,
  levelBySkill: Partial<Record<SubSkillId, DifficultyLevel>>,
  count: number,
  track?: 'vr' | 'nvr'
): Question[] {
  const skills = Object.values(SUB_SKILL_MAP).filter(
    (s) => s.pillar === pillar && (!track || s.track === track)
  );
  const excludeIds = new Set<string>();
  const out: Question[] = [];
  let idx = 0;
  while (out.length < count && idx < count * 3) {
    const skill = skills[idx % skills.length];
    const lvl = levelBySkill[skill.id] ?? 2;
    const qs = getQuestionsForSubSkill(skill.id, lvl, 1, excludeIds);
    if (qs[0]) out.push(qs[0]);
    idx++;
  }
  return out.slice(0, count);
}
