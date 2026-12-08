export const ROUND_TIME_MS = 5000
export const ADAPTATION_SECONDS = 30

export const DIFFICULTY = [
  { level: 1, rows: 2, cols: 2, litCount: 1, colorCount: 1, targetCount: 1, coef: 1 },
  { level: 2, rows: 2, cols: 3, litCount: 2, colorCount: 2, targetCount: 1, coef: 1.5 },
  { level: 3, rows: 3, cols: 3, litCount: 3, colorCount: 2, targetCount: 2, coef: 2 },
  { level: 4, rows: 3, cols: 4, litCount: 5, colorCount: 3, targetCount: 2, coef: 2.5 },
  { level: 5, rows: 4, cols: 4, litCount: 7, colorCount: 3, targetCount: 3, coef: 3 },
  { level: 6, rows: 4, cols: 5, litCount: 9, colorCount: 4, targetCount: 3, coef: 3.5 },
]

const COLORS = [
  { key: 'red', hex: '#ff3b4c' },
  { key: 'blue', hex: '#2f80ff' },
  { key: 'green', hex: '#278851' },
  { key: 'gold', hex: '#ad680f' },
]

export function getDifficulty(level) {
  return DIFFICULTY[Math.max(1, Math.min(DIFFICULTY.length, level)) - 1]
}

export function buildRound(level) {
  const { rows, cols, litCount, colorCount, targetCount } = getDifficulty(level)
  const available = COLORS.slice(0, Math.max(2, colorCount))
  const color = available[Math.floor(Math.random() * available.length)]
  const distractors = available.filter(candidate => candidate !== color).slice(0, colorCount - 1)
  const colors = [
    ...Array(targetCount).fill(color),
    ...Array.from({ length: litCount - targetCount }, (_, index) => distractors[index % distractors.length]),
  ]
  const cells = Array.from({ length: rows * cols }, (_, index) => ({
    color: colors[index] ?? null,
    hit: false,
  }))
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return { color, cells, remaining: targetCount }
}
