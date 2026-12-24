import { catalogCategory, findGame, games, trainingCategories } from './games'

function records(data) {
  if (data == null) return []
  const rows = Array.isArray(data) ? data : data.items ?? data.list ?? data.records
  if (!Array.isArray(rows)) throw new Error('UNRECOGNIZED_REPORT')
  return rows
}

function measure(value) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

function textDate(value) {
  const date = typeof value === 'string' ? value.trim().slice(0, 10) : ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ''
  const parsed = new Date(date)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : ''
}

export function normalizeHistory(data) {
  return records(data).map(row => {
    const date = [row?.createTime, row?.reportDate, row?.reportTime].map(textDate).find(Boolean)
    if (!date) throw new Error('UNRECOGNIZED_REPORT')
    return { date, count: measure(row.gameNum) }
  }).sort((a, b) => b.date.localeCompare(a.date))
}

function suppliedRate(value) {
  if (typeof value !== 'string' || !value.trim().endsWith('%')) return null
  const rate = measure(value.trim().slice(0, -1))
  return rate != null && rate <= 100 ? rate / 100 : null
}

export function normalizeReport(data, patient, date) {
  const rows = records(data).map(row => {
    if (!row || typeof row !== 'object') throw new Error('UNRECOGNIZED_REPORT')
    const type = String(row.gameType ?? '').trim()
    const game = findGame(type) || games.find(item => item.title === type)
    const success = measure(row.successCount)
    const fail = measure(row.failCount)
    const attempts = success != null && fail != null ? success + fail : null
    return {
      key: game?.key, title: game?.title || type,
      category: game ? catalogCategory(game) : '',
      duration: measure(row.trainDuration), success, fail, attempts,
      rate: attempts == null ? suppliedRate(row.successRate) : attempts > 0 ? success / attempts : null,
      difficulty: measure(row.difficultyLevel), score: measure(row.score),
    }
  })
  const birthday = textDate(patient.birthday)
  const [year, month, day] = date.split('-').map(Number)
  const [birthYear, birthMonth, birthDay] = birthday.split('-').map(Number)
  const age = birthday && birthday <= date
    ? year - birthYear - Number(month * 100 + day < birthMonth * 100 + birthDay)
    : measure(patient.age)
  const axes = trainingCategories.map(([key, label]) => {
    const entries = rows.filter(row => row.category === key && row.attempts > 0)
    const rate = entries.length ? entries.reduce((sum, row) => sum + row.rate, 0) / entries.length : null
    return { key, label, rate }
  })
  return {
    hospitalName: typeof data?.hospitalName === 'string' ? data.hospitalName.trim() : '',
    patient: { ...patient, age },
    rows,
    axes,
  }
}
