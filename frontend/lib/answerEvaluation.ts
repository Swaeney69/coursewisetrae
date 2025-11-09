import type { Question } from './questionEngine'

export type EvaluationResult = {
  correct: boolean
  hint?: string
}

function buildHint(q: Question): string {
  const byTopic: Record<string, string> = {
    arithmetic: 'Break it down step by step and verify each operation.',
    fractions: 'Consider equivalent fractions: scale numerator and denominator equally.',
    geometry: 'Recall key formulas (perimeter, area) and plug in values.',
    algebra: 'Isolate the variable by undoing operations in reverse.',
    'coordinate geometry': 'Slope = Δy/Δx; compute differences carefully.',
    trigonometry: 'Use core identities like sin^2θ + cos^2θ = 1.',
    calculus: 'Apply differentiation/integration rules and check constants.',
    'linear algebra': 'Eigenvalues of diagonal matrices are the diagonal entries.',
    grammar: 'Check tense and subject-verb agreement.',
    vocabulary: 'Choose synonyms with matching tone and context.',
    'parts of speech': 'Nouns represent people, places, things, or ideas.',
    'literary devices': 'Match examples to device definitions (e.g., personification).',
    composition: 'Thesis states the main claim; evidence supports it.',
    literature: 'Tone reflects attitude; look for ironic or satirical cues.',
    'academic writing': 'Follow citation formats precisely (e.g., APA).',
    linguistics: 'Semantics studies meaning; syntax studies structure.',
    rhetoric: 'Ethos = credibility, logos = logic, pathos = emotion.',
    physics: 'Recall standard constants and equations; check units.',
    biology: 'Relate cellular structures to functions (ATP → mitochondria).',
    chemistry: 'Distinguish atoms, elements, compounds, and common bonds.',
    astronomy: 'Review planet order and basic facts.',
  }
  const byBloom: Record<Question['bloom'], string> = {
    remember: 'Recall the fact or definition first.',
    understand: 'Explain the idea in your own words.',
    apply: 'Apply a rule or formula to the case.',
    analyze: 'Break into parts and compare relationships.',
    evaluate: 'Weigh options against criteria; justify your choice.',
    create: 'Combine ideas under constraints to propose a solution.',
  }
  const topicHint = byTopic[q.topic] || 'Re-express the problem and try a simpler analogous case.'
  const bloomHint = byBloom[q.bloom] || 'Use a systematic approach to narrow choices.'
  return `${topicHint} Tip: ${bloomHint}`
}

export function evaluateWithHint(q: Question, answer: string): EvaluationResult {
  const normalized = (s: string) => s.trim().toLowerCase()
  const correct = normalized(answer) === normalized(q.answer)
  return {
    correct,
    hint: correct ? undefined : buildHint(q),
  }
}
