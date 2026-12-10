export const OCEAN_TYPE = 'ocean'
export const OCEAN_ANSWER_MS = 30000

export const OCEAN_LEVELS = [
  null,
  { count: 4, length: 2 },
  { count: 6, length: 3 },
  { count: 8, length: 2 },
  { count: 10, length: 3 },
  { count: 12, length: 4 },
  { count: 14, length: 5 },
]

export const SPECIES = [
  { id: '1f41f', zh: '小鱼', en: 'Fish' },
  { id: '1f420', zh: '热带鱼', en: 'Tropical fish' },
  { id: '1f421', zh: '河豚', en: 'Pufferfish' },
  { id: '1f433', zh: '鲸鱼', en: 'Whale' },
  { id: '1f988', zh: '鲨鱼', en: 'Shark' },
  { id: '1f419', zh: '章鱼', en: 'Octopus' },
  { id: '1fabc', zh: '水母', en: 'Jellyfish' },
  { id: '1f42c', zh: '海豚', en: 'Dolphin' },
  { id: '1f422', zh: '海龟', en: 'Sea turtle' },
  { id: '1f990', zh: '虾', en: 'Shrimp' },
  { id: '1f980', zh: '螃蟹', en: 'Crab' },
  { id: '1f99e', zh: '龙虾', en: 'Lobster' },
  { id: '1f41a', zh: '贝壳', en: 'Seashell' },
  { id: '1fab8', zh: '珊瑚', en: 'Coral' },
]

function shuffle(items) {
  const list = items.slice()
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[list[index], list[other]] = [list[other], list[index]]
  }
  return list
}

export function buildOceanRound(level) {
  const { count, length } = OCEAN_LEVELS[level]
  const creatures = shuffle(SPECIES).slice(0, count)
  return { creatures, sequence: shuffle(creatures).slice(0, length) }
}
