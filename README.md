# Kent 11+ Mastery — Adaptive AI Tutor PWA

A responsive, offline-capable **Progressive Web App (PWA)** designed for Year 4–6 students preparing for the **Kent 11+ Test (GL Assessment format)**.

## Demo

![Kent 11+ Mastery Walkthrough Demo](docs/demo.gif)

> Silent HD walkthrough video (1280×800, 25s, no audio): [docs/demo.mp4](docs/demo.mp4)

## Key Features

- **Local-First & Offline PWA:** Built with React, Vite, TypeScript, Tailwind CSS, `vite-plugin-pwa`, and `Dexie.js` (IndexedDB). Works 100% offline with JSON Export/Import backup portability.
- **Full Kent 11+ Domain Model (21 Sub-Skills, Levels 1–5):**
  - **English:** Reading Comprehension, Vocabulary & Synonyms, SPaG, Spot-the-Mistake, Sentence Completion.
  - **Maths:** KS2 Arithmetic, Fractions/Decimals/Percentages, Ratio & Proportion, Geometry & Measures, Multi-Step Word Problems.
  - **Reasoning:** Verbal Reasoning (Series, Analogies, Coded Words, Compound Words, Missing Letters, Odd One Out) and **procedural inline SVG Non-Verbal Reasoning** (Sequences, Rotations, Reflections, Odd One Out, 2×2 & 3×3 Matrices).
- **Three Learning Modes:**
  1. **Guided Improvement Mode:** Targets weakest sub-skills with progressive hints (Hint 1 nudge → Hint 2 first step), mid-session AI Mini-Lessons + 3 scaffolded practice questions, and spaced-repetition memory check-ins.
  2. **Conquer My Mistakes:** Generates similar-but-fresh variations of queued mistakes to verify real understanding.
  3. **Kent Exam Simulation:** Strict countdown timers (25m English, 25m Maths, 10m NVR/VR, 8m Mixed Sprint) with question flagging and full post-exam diagnostic review.
- **Closed-Loop Adaptive AI & Mastery Engine:** Classifies conceptual gaps vs. rushing slips, auto-promotes difficulty (Levels 1 → 5) at ≥80% unassisted accuracy, flags any pillar below the 75% Kent target benchmark, and builds a tailored **Coach's Plan** after every session (using a client-side Gemini API key or built-in Offline Starter Mode).
- **Avatar & Theme Studio + Resilience Badges:** Students earn **Brain Sparks** for showing up, trying questions (even tough ones), completing mini-lessons, conquering mistakes, and leveling up—unlocking 8 sleek geometric SVG avatars, 5 colour themes, 8 titles, and **10 Resilience & Strategy Achievement Badges** (*Steady Thinker*, *Bounce-Back Hero*, *Mistake Crusher*, *NVR Detective*, and more) stored locally in IndexedDB.
- **Parent Insights:** Detailed session logs, pacing metrics, conceptual vs. rushing breakdowns, and archived AI diagnostic reports.

## Getting Started

```bash
npm install
npm run dev      # Local development server
npm run build    # Production PWA build (dist/sw.js + manifest)
npm run preview  # Preview production PWA locally
npm test         # Run unit tests (Vitest)
```
