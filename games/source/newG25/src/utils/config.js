export const ROUND_TIME_MS = 5000
export const ADAPTATION_SECONDS = 30

export const DIFFICULTY = [
  { level: 1, rows: 2, cols: 2, colorCount: 1, targetCount: 1, coef: 1 },
  { level: 2, rows: 3, cols: 3, colorCount: 2, targetCount: 1, coef: 1.5 },
  { level: 3, rows: 4, cols: 4, colorCount: 2, targetCount: 2, coef: 2 },
  { level: 4, rows: 5, cols: 5, colorCount: 3, targetCount: 2, coef: 2.5 },
  { level: 5, rows: 5, cols: 6, colorCount: 3, targetCount: 3, coef: 3 },
  { level: 6, rows: 6, cols: 6, colorCount: 4, targetCount: 3, coef: 3.5 },
]

export const GLOVES = [
  { key: 'blue', hex: '#2f80ff' },
  { key: 'red', hex: '#ff3b4c' },
]

const TARGET_COLORS = [GLOVES[1], GLOVES[0], { key: 'green', hex: '#278851' }, { key: 'gold', hex: '#ad680f' }]

export function getDifficulty(level) {
  return DIFFICULTY[Math.max(1, Math.min(DIFFICULTY.length, level)) - 1]
}

export function buildRound(level) {
  const { rows, cols, colorCount, targetCount } = getDifficulty(level)
  const palette = TARGET_COLORS.slice(0, colorCount)
  const color = palette[Math.floor(Math.random() * Math.min(GLOVES.length, colorCount))]
  const distractors = colorCount === 1 ? [null] : palette.filter(item => item !== color)
  const cells = Array.from({ length: rows * cols }, (_, index) => ({
    color: index < targetCount ? color : distractors[(index - targetCount) % distractors.length],
    hit: false,
  }))
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return { color, cells, remaining: targetCount }
}
