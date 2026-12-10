// 按方案中的 L1–L6 顺序配置。动作用时以毫秒为单位。
export const LEVELS = [
  null,
  { bowls: 2, balls: 1, speed: 'slow', swapMs: 820, swaps: 3, factor: 1 },
  { bowls: 3, balls: 1, speed: 'steady', swapMs: 680, swaps: 4, factor: 1.5 },
  { bowls: 4, balls: 1, speed: 'medium', swapMs: 540, swaps: 5, factor: 2 },
  { bowls: 4, balls: 2, speed: 'steady', swapMs: 680, swaps: 5, factor: 2.5 },
  { bowls: 5, balls: 2, speed: 'medium', swapMs: 540, swaps: 6, factor: 3 },
  { bowls: 6, balls: 2, speed: 'fast', swapMs: 410, swaps: 7, factor: 3.5 },
]
export const ANSWER_MS = 10000
export const WINDOW_MS = 60000
export const DURATIONS = [1, 3, 5]
export const HISTORY_KEY = 'bowl_ball_training_history_v1'

export function baseScoreFor(level) {
  return 5 * LEVELS[level].factor
}

function randomIndex(size) {
  return Math.floor(Math.random() * size)
}

export function buildRound(level) {
  const { bowls, balls, swaps } = LEVELS[level]
  const positions = Array.from({ length: bowls }, (_, index) => index)
  const shuffled = positions.slice()
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = randomIndex(index + 1)
    ;[shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]]
  }
  const targets = shuffled.slice(0, balls)
  const moves = []
  // 两个碗时随机采用奇数或偶数次交换。
  const count = bowls === 2 ? swaps + randomIndex(2) : swaps
  for (let step = 0; step < count; step++) {
    const pairs = []
    for (let left = 0; left < bowls - 1; left++) {
      for (let right = left + 1; right < bowls; right++) {
        if (bowls > 2 && moves[step - 1]?.join() === [left, right].join()) continue
        pairs.push([left, right])
      }
    }
    moves.push(pairs[randomIndex(pairs.length)])
  }
  return { positions, targets, moves }
}

export function adaptLevel(level, success, fail) {
  if (success + fail === 0) return level
  const rate = success / (success + fail)
  if (rate >= 0.9) return Math.min(6, level + 1)
  if (rate < 0.7) return Math.max(1, level - 1)
  return level
}

export function matchesAnswer(positions, targets, selected) {
  return selected.length === targets.length &&
    targets.every(id => selected.includes(positions[id]))
}

export function loadHistory() {
  try {
    const records = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(records) ? records : []
  } catch {
    return []
  }
}

export function saveHistoryEntry(entry) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...loadHistory()].slice(0, 50)))
    return true
  } catch {
    return false
  }
}

export function clockText(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
