export const DIFFICULTY = [
  { level: 1, gridSize: 2, maxTime: 10, coef: 1 },
  { level: 2, gridSize: 3, maxTime: 9, coef: 1.5 },
  { level: 3, gridSize: 3, maxTime: 8, coef: 2 },
  { level: 4, gridSize: 4, maxTime: 7, coef: 2.5 },
  { level: 5, gridSize: 4, maxTime: 6, coef: 3 },
  { level: 6, gridSize: 4, maxTime: 5, coef: 3.5 },
]

export const GLOVES = [
  { key: 'blue', hex: '#2f80ff' },
  { key: 'red', hex: '#ff3b4c' },
]

export function getDifficulty(level) {
  return DIFFICULTY[Math.max(1, Math.min(DIFFICULTY.length, level)) - 1]
}

export function randomTargetIndex(cellCount, previousIndex) {
  if (previousIndex < 0 || previousIndex >= cellCount) {
    return Math.floor(Math.random() * cellCount)
  }
  const index = Math.floor(Math.random() * (cellCount - 1))
  return index < previousIndex ? index : index + 1
}
