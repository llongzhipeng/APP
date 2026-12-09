export const DIFFICULTIES = [
  { level: 1, happy: 2, sad: 1,  speed: 0.30, coeff: 1   },
  { level: 2, happy: 3, sad: 2,  speed: 0.50, coeff: 1.5 },
  { level: 3, happy: 3, sad: 4,  speed: 0.75, coeff: 2   },
  { level: 4, happy: 4, sad: 6,  speed: 1.00, coeff: 2.5 },
  { level: 5, happy: 5, sad: 8,  speed: 1.25, coeff: 3   },
  { level: 6, happy: 6, sad: 10, speed: 1.50, coeff: 3.5 },
]

export function getDifficulty(level) {
  return DIFFICULTIES[Math.max(1, Math.min(DIFFICULTIES.length, level)) - 1]
}
