import { SUB_SKILL_MAP } from '../data/curriculum';
import { generateNvrQuestion } from '../data/nvrGenerator';
import { generateProceduralMathOrVr, getQuestionsForSubSkill } from '../data/starterBank';
import {
  AiMiniLesson,
  CoachPlan,
  DiagnosticReport,
  DifficultyLevel,
  ErrorClassification,
  MistakeQueueItem,
  Question,
  QuestionAttempt,
  SkillMasteryRecord,
  SubSkillId,
} from '../types/domain';

const API_KEY_STORAGE = 'kent11_gemini_api_key';
const MODEL_STORAGE = 'kent11_gemini_model';
const DEFAULT_MODEL = 'gemini-2.5-flash';

export function getStoredApiKey(): string {
  return localStorage.getItem(API_KEY_STORAGE) ?? '';
}

export function setStoredApiKey(key: string): void {
  const trimmed = key.trim();
  if (trimmed) {
    localStorage.setItem(API_KEY_STORAGE, trimmed);
  } else {
    localStorage.removeItem(API_KEY_STORAGE);
  }
}

export function getStoredModel(): string {
  return localStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL;
}

export function setStoredModel(model: string): void {
  localStorage.setItem(MODEL_STORAGE, model.trim() || DEFAULT_MODEL);
}

export function hasAiEnabled(): boolean {
  return Boolean(getStoredApiKey()) && navigator.onLine;
}

async function callGeminiJson<T>(systemInstruction: string, userPrompt: string): Promise<T | null> {
  const apiKey = getStoredApiKey();
  if (!apiKey || !navigator.onLine) return null;

  const model = getStoredModel();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16000);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.45,
          responseMimeType: 'application/json',
        },
      }),
    });

    clearTimeout(timeout);
    if (!res.ok) return null;

    const json = await res.json();
    const rawText: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

export async function testGeminiConnection(apiKeyOverride?: string): Promise<{ ok: boolean; message: string }> {
  const key = (apiKeyOverride ?? getStoredApiKey()).trim();
  if (!key) return { ok: false, message: 'No API key entered.' };
  if (!navigator.onLine) return { ok: false, message: 'You are currently offline.' };

  const model = getStoredModel();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(key)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with {"status":"ready"}' }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, message: `Gemini API error (${res.status}): ${errText.slice(0, 120)}` };
    }
    return { ok: true, message: `Connected to ${model} successfully!` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Network error.' };
  }
}

/**
 * 1. Generate a kid-friendly AI Mini-Lesson + 3 scaffolded lower-level practice questions
 */
export async function generateAiMiniLesson(
  subSkillId: SubSkillId,
  currentLevel: DifficultyLevel,
  recentMisses: { prompt: string; chosen: string | null; correct: string; timeSeconds: number }[]
): Promise<AiMiniLesson> {
  const def = SUB_SKILL_MAP[subSkillId];
  const scaffoldLevel = Math.max(1, currentLevel - 1) as DifficultyLevel;

  // Prepare 3 scaffolded practice questions immediately (NVR uses crisp inline SVGs; text skills can be AI-generated or starter)
  const fallbackScaffold = getQuestionsForSubSkill(subSkillId, scaffoldLevel, 3).map((q, idx) => ({
    ...q,
    id: `scaf-${subSkillId}-${Date.now()}-${idx}`,
    difficultyLevel: scaffoldLevel,
    source: 'scaffolded' as const,
  }));

  const isNvr = def.track === 'nvr';

  const aiResponse = await callGeminiJson<{
    title: string;
    whyItHappened: string;
    workedExampleProblem: string;
    workedExampleSteps: string[];
    trickToRemember: string;
    scaffoldedQuestions?: {
      prompt: string;
      passage?: string;
      options: { label: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }[];
      correctLabel: 'A' | 'B' | 'C' | 'D' | 'E';
      hint1: string;
      hint2: string;
      explanation: string;
    }[];
  }>(
    `You are a warm, encouraging Kent 11+ (GL Assessment) tutor teaching a 10-year-old Year 5/6 student in the UK.
Never be punitive. Use clear British English (£, cm, km, colour). Output valid JSON only.`,
    `The student just missed questions in "${def.name}" (${def.description}) at Level ${currentLevel}.
Recent misses JSON: ${JSON.stringify(recentMisses)}

Return JSON with:
{
  "title": "Short friendly mini-lesson title",
  "whyItHappened": "2-3 plain-language sentences explaining why this mistake is super common and how to spot the trap",
  "workedExampleProblem": "One crystal-clear worked example problem at Level ${scaffoldLevel}",
  "workedExampleSteps": ["Step 1...", "Step 2...", "Step 3..."],
  "trickToRemember": "One catchy, memorable rule or mnemonic"${
    isNvr
      ? ''
      : `,
  "scaffoldedQuestions": [ /* exactly 3 fresh, confidence-building multiple-choice questions (A-E) at Level ${scaffoldLevel}, each with prompt, options (5 items A-E), correctLabel, hint1 (nudge), hint2 (first step), explanation */ ]`
  }
}`
  );

  if (aiResponse && aiResponse.title && aiResponse.workedExampleSteps?.length) {
    let scaffoldedQuestions: Question[] = fallbackScaffold;
    if (!isNvr && Array.isArray(aiResponse.scaffoldedQuestions) && aiResponse.scaffoldedQuestions.length === 3) {
      const valid = aiResponse.scaffoldedQuestions.every(
        (q) => q.prompt && Array.isArray(q.options) && q.options.length === 5 && q.correctLabel
      );
      if (valid) {
        scaffoldedQuestions = aiResponse.scaffoldedQuestions.map((q, idx) => ({
          id: `ai-scaf-${Date.now()}-${idx}`,
          pillar: def.pillar,
          subSkillId,
          difficultyLevel: scaffoldLevel,
          passage: q.passage,
          prompt: q.prompt,
          options: q.options,
          correctLabel: q.correctLabel,
          hint1: q.hint1 || 'Take it one small step at a time.',
          hint2: q.hint2 || 'Eliminate the options that cannot work first.',
          explanation: q.explanation || 'Great effort checking each step!',
          trickToRemember: aiResponse.trickToRemember,
          source: 'scaffolded',
        }));
      }
    }

    return {
      subSkillId,
      pillar: def.pillar,
      difficultyLevel: scaffoldLevel,
      title: aiResponse.title,
      whyItHappened: aiResponse.whyItHappened,
      workedExampleProblem: aiResponse.workedExampleProblem,
      workedExampleSteps: aiResponse.workedExampleSteps,
      trickToRemember: aiResponse.trickToRemember,
      scaffoldedQuestions,
      generatedBy: 'gemini',
      createdAt: new Date().toISOString(),
    };
  }

  // Rich, tailored Offline Coach Mini-Lesson fallback
  const offlineGuides: Partial<
    Record<
      SubSkillId,
      {
        why: string;
        example: string;
        steps: string[];
        trick: string;
      }
    >
  > = {
    math_fdp: {
      why: 'Fractions and percentages love hiding a sneaky extra step — like asking for the SALE PRICE after a discount instead of just the discount itself!',
      example: 'A backpack costs £50 and is reduced by 20%. What is the new sale price?',
      steps: [
        'Find 10% first by dividing by 10: 10% of £50 = £5.',
        'Double it to get 20%: 20% = £10 discount.',
        'Subtract the discount from the original price: £50 − £10 = £40.',
      ],
      trick: 'Always find 10% first — and circle whether the question wants the DISCOUNT or the NEW PRICE!',
    },
    math_ratio: {
      why: 'Ratio questions get tricky when you mix up the TOTAL parts with ONE person’s share or the DIFFERENCE between shares.',
      example: 'Share £35 in the ratio 2 : 5. How much is the larger share?',
      steps: [
        'ADD the ratio parts: 2 + 5 = 7 equal parts in total.',
        'DIVIDE the total amount by total parts: £35 ÷ 7 = £5 per part.',
        'MULTIPLY for the share asked: 5 parts × £5 = £25.',
      ],
      trick: 'Remember ADM: Add parts → Divide total → Multiply for the answer!',
    },
    math_arithmetic: {
      why: 'Many arithmetic slips happen when adding before multiplying (forgetting BIDMAS) or rushing a carry digit.',
      example: 'Calculate: 8 + 3 × (10 − 4)',
      steps: [
        'Brackets FIRST: 10 − 4 = 6.',
        'Multiply NEXT: 3 × 6 = 18.',
        'Add LAST: 8 + 18 = 26.',
      ],
      trick: 'BIDMAS Boss Order: Brackets → Indices → Divide/Multiply → Add/Subtract.',
    },
    eng_spag: {
      why: 'Grammar questions often include traps that sound right in everyday speech (like "it’s" for possession or "should of").',
      example: 'Fix the sentence: "The dog chased it’s tail because it should of stayed inside."',
      steps: [
        'Test "it’s" by saying "it is": "chased it is tail" sounds silly, so remove the apostrophe → "its".',
        'Check "should of": it always comes from "should HAVE", never "of".',
        'Read the fixed sentence aloud: "The dog chased its tail because it should have stayed inside."',
      ],
      trick: 'IT’S = IT IS. Should HAVE, could HAVE, would HAVE!',
    },
    vr_coded_words: {
      why: 'Counting alphabet shifts in your head easily drifts off by 1 letter — especially when wrapping past Z or A.',
      example: 'If CAT → DBU, how is SUN coded?',
      steps: [
        'Write down A–Z along the top of your scrap paper.',
        'Measure each letter jump: C→D (+1), A→B (+1), T→U (+1).',
        'Apply +1 to each letter of SUN: S→T, U→V, N→O → TVO.',
      ],
      trick: 'Always check BOTH the first letter and the last letter to be sure the shift rule doesn’t alternate!',
    },
    nvr_matrices: {
      why: 'Looking at all 9 boxes of a matrix at once feels overwhelming — the secret is separating ROW rules from COLUMN rules!',
      example: 'In a 3×3 matrix, Row 1 has Triangle, Square, Hexagon. Column 3 is always Solid.',
      steps: [
        'Check the ROW rule first: see which shape is missing from the bottom row.',
        'Check the COLUMN rule next: see what shading or rotation happens down the right-hand column.',
        'Eliminate every option A–E that fails either rule — usually only 1 survives!',
      ],
      trick: 'Solve matrices like a detective: 1) Row Rule, 2) Column Rule, 3) Eliminate!',
    },
  };

  const guide = offlineGuides[subSkillId] ?? {
    why: `It is completely normal to stumble on ${def.name} at Level ${currentLevel} — Kent 11+ questions pack clever distractors to catch quick guesses!`,
    example: fallbackScaffold[0]?.prompt ?? `Practising ${def.name} step-by-step`,
    steps: [
      'Read the question once carefully and underline what it is actually asking for.',
      'Apply one clear rule at a time and cross out the 2–3 obviously wrong options.',
      'Do a quick 3-second sanity check before tapping your final answer.',
    ],
    trick: fallbackScaffold[0]?.trickToRemember ?? 'Slow down on step 1, eliminate wrong choices, and double-check!',
  };

  return {
    subSkillId,
    pillar: def.pillar,
    difficultyLevel: scaffoldLevel,
    title: `Quick Coach Boost: ${def.shortName}`,
    whyItHappened: guide.why,
    workedExampleProblem: guide.example,
    workedExampleSteps: guide.steps,
    trickToRemember: guide.trick,
    scaffoldedQuestions: fallbackScaffold,
    generatedBy: 'offline_coach',
    createdAt: new Date().toISOString(),
  };
}

/**
 * 2. Generate a similar-but-fresh variation for "Conquer My Mistakes"
 */
export async function generateMistakeVariation(mistake: MistakeQueueItem): Promise<Question> {
  const def = SUB_SKILL_MAP[mistake.subSkillId];

  // For NVR, our inline SVG generator produces crisp visual variations every time
  if (def.track === 'nvr') {
    const fresh = generateNvrQuestion(mistake.subSkillId, mistake.difficultyLevel);
    return {
      ...fresh,
      source: 'ai_variation',
      mistakeQueueId: mistake.id,
    };
  }

  // Try Gemini first for a truly tailored fresh variation
  const aiVar = await callGeminiJson<{
    prompt: string;
    passage?: string;
    options: { label: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }[];
    correctLabel: 'A' | 'B' | 'C' | 'D' | 'E';
    hint1: string;
    hint2: string;
    explanation: string;
    trickToRemember: string;
  }>(
    `You are a Kent 11+ (GL Assessment) question writer. Create a BRAND NEW variation that tests the exact same underlying skill as the missed question, using fresh numbers/words/context so the student proves true understanding rather than memorising the answer. British English. Output valid JSON only.`,
    `Missed skill: ${def.name} (Level ${mistake.difficultyLevel}/5).
Original question missed: "${mistake.originalQuestion.prompt}"
Student wrongly picked option ${mistake.chosenWrongLabel ?? 'none'} instead of ${mistake.originalQuestion.correctLabel}.

Return JSON:
{
  "prompt": "...",
  "passage": "(optional short passage if comprehension)",
  "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."},{"label":"E","text":"..."}],
  "correctLabel": "A"|"B"|"C"|"D"|"E",
  "hint1": "Gentle method nudge",
  "hint2": "Shows first step",
  "explanation": "Clear kid-friendly explanation",
  "trickToRemember": "Short rule"
}`
  );

  if (aiVar && aiVar.prompt && Array.isArray(aiVar.options) && aiVar.options.length === 5 && aiVar.correctLabel) {
    return {
      id: `var-ai-${mistake.id}-${Date.now()}`,
      pillar: mistake.pillar,
      subSkillId: mistake.subSkillId,
      difficultyLevel: mistake.difficultyLevel,
      passage: aiVar.passage,
      prompt: aiVar.prompt,
      options: aiVar.options,
      correctLabel: aiVar.correctLabel,
      hint1: aiVar.hint1,
      hint2: aiVar.hint2,
      explanation: aiVar.explanation,
      trickToRemember: aiVar.trickToRemember,
      source: 'ai_variation',
      mistakeQueueId: mistake.id,
    };
  }

  // Offline fresh variation fallback (procedural maths/VR or sibling bank question)
  const proc = generateProceduralMathOrVr(mistake.subSkillId, mistake.difficultyLevel);
  if (proc) {
    return { ...proc, source: 'ai_variation', mistakeQueueId: mistake.id };
  }

  const exclude = new Set([mistake.originalQuestion.id.split('-').slice(0, 3).join('-')]);
  const alt = getQuestionsForSubSkill(mistake.subSkillId, mistake.difficultyLevel, 1, exclude)[0];
  if (alt) {
    return { ...alt, source: 'ai_variation', mistakeQueueId: mistake.id };
  }

  return {
    ...mistake.originalQuestion,
    id: `retry-${mistake.id}-${Date.now()}`,
    mistakeQueueId: mistake.id,
  };
}

/**
 * 3. Generate complexity-scaled adaptive question via Gemini (Levels 1-5)
 */
export async function generateAdaptiveAiQuestion(
  subSkillId: SubSkillId,
  level: DifficultyLevel
): Promise<Question | null> {
  const def = SUB_SKILL_MAP[subSkillId];
  if (def.track === 'nvr') {
    return generateNvrQuestion(subSkillId, level);
  }
  if (!hasAiEnabled()) return null;

  const complexityGuide: Record<DifficultyLevel, string> = {
    1: 'Level 1 (Foundation): single-step, clear familiar vocabulary, straightforward numbers.',
    2: 'Level 2 (Developing): light 2-step thinking, one plausible distractor.',
    3: 'Level 3 (Kent Standard): true GL Assessment 11+ difficulty, careful distractors, Year 5/6 stretch.',
    4: 'Level 4 (Challenging): multi-step reasoning, subtle vocabulary or combined concepts, close distractors.',
    5: 'Level 5 (Kent Mastery): top-5% Kent 11+ challenge — combined concepts, reverse reasoning, tricky distractors, rich vocabulary.',
  };

  const aiQ = await callGeminiJson<{
    prompt: string;
    passage?: string;
    options: { label: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }[];
    correctLabel: 'A' | 'B' | 'C' | 'D' | 'E';
    hint1: string;
    hint2: string;
    explanation: string;
    trickToRemember: string;
  }>(
    `You are an expert Kent 11+ (GL Assessment) exam writer for UK Year 5/6 pupils. Ensure absolute mathematical/grammatical accuracy and verify the correctLabel matches the exact right option. Output valid JSON only.`,
    `Create 1 original Kent 11+ question for sub-skill: ${def.name} (${def.description}).
Difficulty: ${complexityGuide[level]}
Return JSON with prompt, optional passage (required if Reading Comprehension, 60-90 words), options (5 items A-E), correctLabel, hint1, hint2, explanation, trickToRemember.`
  );

  if (aiQ && aiQ.prompt && Array.isArray(aiQ.options) && aiQ.options.length === 5 && aiQ.correctLabel) {
    return {
      id: `ai-q-${subSkillId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pillar: def.pillar,
      subSkillId,
      difficultyLevel: level,
      passage: aiQ.passage,
      prompt: aiQ.prompt,
      options: aiQ.options,
      correctLabel: aiQ.correctLabel,
      hint1: aiQ.hint1,
      hint2: aiQ.hint2,
      explanation: aiQ.explanation,
      trickToRemember: aiQ.trickToRemember,
      source: 'ai_generated',
    };
  }
  return null;
}

/**
 * 4. Diagnose session mistakes (Concept vs. Speed) and build a tailored Coach's Plan
 */
export async function diagnoseSessionAndBuildCoachPlan(params: {
  sessionId: number;
  studentName: string;
  attempts: QuestionAttempt[];
  masteryRecords: SkillMasteryRecord[];
  levelUps: { subSkillId: SubSkillId; from: DifficultyLevel; to: DifficultyLevel }[];
  pendingMistakeCount: number;
}): Promise<DiagnosticReport> {
  const { sessionId, studentName, attempts, masteryRecords, levelUps, pendingMistakeCount } = params;

  const wrongAttempts = attempts.filter((a) => !a.isCorrect);
  const conceptualCount = wrongAttempts.filter((a) => a.errorType === 'conceptual').length;
  const rushingCount = wrongAttempts.filter((a) => a.errorType === 'rushing').length;

  let errorClassification: ErrorClassification = 'none';
  if (conceptualCount > 0 && rushingCount > 0) errorClassification = 'mixed';
  else if (conceptualCount > 0) errorClassification = 'conceptual';
  else if (rushingCount > 0) errorClassification = 'rushing';

  // Identify most-missed subskills in this session (or weakest overall)
  const missCounts = new Map<SubSkillId, number>();
  for (const a of wrongAttempts) {
    missCounts.set(a.subSkillId, (missCounts.get(a.subSkillId) ?? 0) + 1);
  }
  const focusSubSkills: SubSkillId[] = [...missCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id)
    .slice(0, 2);

  if (focusSubSkills.length === 0) {
    const weakest = [...masteryRecords].sort((a, b) => a.recentAccuracy - b.recentAccuracy)[0];
    if (weakest) focusSubSkills.push(weakest.subSkillId);
  }

  const primaryFocus = focusSubSkills[0] ?? 'math_fdp';
  const primaryDef = SUB_SKILL_MAP[primaryFocus];
  const accuracy =
    attempts.length > 0
      ? Math.round((attempts.filter((a) => a.isCorrect).length / attempts.length) * 100)
      : 0;

  // Compact JSON summary sent to Gemini
  const compactSummary = {
    studentName,
    total: attempts.length,
    correct: attempts.filter((a) => a.isCorrect).length,
    accuracyPercent: accuracy,
    conceptualMistakes: conceptualCount,
    rushingMistakes: rushingCount,
    levelUps: levelUps.map((u) => ({
      skill: SUB_SKILL_MAP[u.subSkillId].name,
      from: u.from,
      to: u.to,
    })),
    missedDetails: wrongAttempts.slice(0, 8).map((a) => ({
      skill: SUB_SKILL_MAP[a.subSkillId].name,
      level: a.difficultyLevel,
      chosen: a.chosenLabel,
      correct: a.correctLabel,
      timeSeconds: a.timeSeconds,
      hintsUsed: a.hintsUsed,
      heuristicType: a.errorType,
      prompt: a.promptSnapshot.slice(0, 120),
    })),
  };

  const aiDiag = await callGeminiJson<{
    summaryForStudent: string;
    summaryForParent: string;
    wins: string[];
    tips: string[];
    encouragement: string;
  }>(
    `You are an expert Kent 11+ adaptive AI coach speaking to a 10-year-old student AND providing clear diagnostic insight for their parent. Distinguish clearly between conceptual gaps (slow/repeated mistakes) and rushing/careless errors (very fast + wrong). Use growth-mindset, warm British English. Output valid JSON only.`,
    `Analyse this Kent 11+ practice session summary:
${JSON.stringify(compactSummary)}

Return JSON:
{
  "summaryForStudent": "2 warm sentences telling ${studentName} how they did and whether mistakes were from rushing or a concept to learn",
  "summaryForParent": "2-3 concise analytical sentences covering accuracy, pacing, conceptual vs rushing error breakdown, and next priority",
  "wins": ["1-2 specific wins celebrating effort, accuracy, or level jumps"],
  "tips": ["1-2 concrete, actionable tips for ${primaryDef.name}"],
  "encouragement": "One upbeat closing line"
}`
  );

  const recommendedMode =
    pendingMistakeCount >= 3 && wrongAttempts.length > 0 ? 'conquer_mistakes' : 'guided';
  const recommendedTitle =
    recommendedMode === 'conquer_mistakes'
      ? `Conquer ${Math.min(pendingMistakeCount, 6)} Missed Concepts`
      : `Guided Boost: ${primaryDef.shortName}`;

  if (aiDiag && aiDiag.wins?.length && aiDiag.tips?.length) {
    const coachPlan: CoachPlan = {
      wins: aiDiag.wins.slice(0, 2),
      tips: aiDiag.tips.slice(0, 2),
      focusSubSkillId: primaryFocus,
      focusPillar: primaryDef.pillar,
      recommendedMode,
      recommendedTitle,
      encouragement: aiDiag.encouragement || 'Every session makes your Kent 11+ brain sharper!',
      generatedBy: 'gemini',
    };

    return {
      sessionId,
      createdAt: new Date().toISOString(),
      errorClassification,
      conceptualCount,
      rushingCount,
      summaryForStudent: aiDiag.summaryForStudent,
      summaryForParent: aiDiag.summaryForParent,
      focusSubSkills,
      coachPlan,
      generatedBy: 'gemini',
    };
  }

  // Offline smart diagnostic & Coach's Plan
  const wins: string[] = [];
  for (const lu of levelUps.slice(0, 2)) {
    wins.push(
      `You jumped from Level ${lu.from} to Level ${lu.to} in ${SUB_SKILL_MAP[lu.subSkillId].shortName}!`
    );
  }
  if (wins.length === 0) {
    if (accuracy >= 80) {
      wins.push(`Brilliant ${accuracy}% accuracy — above the 75% Kent target benchmark!`);
    } else if (attempts.some((a) => a.isCorrect && a.hintsUsed === 0)) {
      const strongSkill = attempts.find((a) => a.isCorrect && a.hintsUsed === 0)!;
      wins.push(
        `You solved ${SUB_SKILL_MAP[strongSkill.subSkillId].shortName} accurately without needing any hints.`
      );
    } else {
      wins.push(`Great resilience completing all ${attempts.length} questions and spotting where to level up!`);
    }
  }

  const tips: string[] = [];
  if (rushingCount > conceptualCount) {
    tips.push(
      `Slow down slightly on ${primaryDef.shortName}: ${rushingCount} mistake${rushingCount > 1 ? 's happened' : ' happened'} in just a few seconds — pause for a 3-second check before tapping!`
    );
  } else if (conceptualCount > 0) {
    tips.push(
      `Spend 5 minutes reviewing the method for ${primaryDef.name} — use Hint 1 in Guided Mode to lock in the steps.`
    );
  } else {
    tips.push(`Keep challenging yourself with higher-level ${primaryDef.shortName} questions without hints.`);
  }
  if (pendingMistakeCount > 0) {
    tips.push(
      `Try "Conquer My Mistakes" next to clear ${pendingMistakeCount} saved concept${pendingMistakeCount > 1 ? 's' : ''} with fresh variations.`
    );
  }

  const summaryForStudent =
    errorClassification === 'none'
      ? `Fantastic work, ${studentName}! You scored ${accuracy}% with sharp focus and careful thinking.`
      : errorClassification === 'rushing'
      ? `Nice pace, ${studentName}! Most of your slips (${rushingCount}) came from zooming a bit too fast — you already know more than you think!`
      : errorClassification === 'conceptual'
      ? `Solid effort, ${studentName}! We spotted a tricky idea in ${primaryDef.shortName} that we can fix step-by-step next.`
      : `Great session, ${studentName}! A couple of mistakes were quick rushes (${rushingCount}) and a couple were new ideas (${conceptualCount}) to practise in ${primaryDef.shortName}.`;

  const avgTime =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.timeSeconds, 0) / attempts.length)
      : 0;

  const summaryForParent = `Scored ${accuracy}% (${attempts.filter((a) => a.isCorrect).length}/${attempts.length}) at an average pace of ${avgTime}s/question. Error profile: ${conceptualCount} conceptual, ${rushingCount} rushing/careless. Priority focus: ${primaryDef.name} (${primaryDef.pillar.toUpperCase()}).`;

  return {
    sessionId,
    createdAt: new Date().toISOString(),
    errorClassification,
    conceptualCount,
    rushingCount,
    summaryForStudent,
    summaryForParent,
    focusSubSkills,
    coachPlan: {
      wins,
      tips,
      focusSubSkillId: primaryFocus,
      focusPillar: primaryDef.pillar,
      recommendedMode,
      recommendedTitle,
      encouragement: 'Mistakes are just brain-power clues — every one you fix boosts your Kent readiness!',
      generatedBy: 'offline_coach',
    },
    generatedBy: 'offline_coach',
  };
}
