import { catalogCategory, findGame, games } from './games'
import { getTrainingLanguage } from './language'

const defaultUrl = 'https://attentiondev.drbrain.net/drain-doctor-service'
export const defaultApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || defaultUrl).trim().replace(/\/+$/, '')
const apiBaseUrlKey = 'training-api-base-url'
export const demoOnly = import.meta.env.VITE_TRAINING_DEMO === 'true'
export const demoCode = 'DEMO-2026-001'
export const demoPin = '123456'
export function getApiBaseUrl() {
  return uni.getStorageSync(apiBaseUrlKey) || defaultApiBaseUrl
}

function sessionKey(baseUrl = getApiBaseUrl()) {
  return demoOnly ? 'training-session:demo' : 'training-pin-session:' + baseUrl
}

export function saveApiBaseUrl(value) {
  const session = getSession()
  if (!isDemoSession(session)) throw new Error('DEMO_SESSION_REQUIRED')

  let nextUrl = defaultApiBaseUrl
  if (value !== null) {
    const input = value.trim()
    let parsed
    try {
      if (!/^https:\/\/[^/]/i.test(input) || /[\s\\?#]/.test(input)) throw new Error()
      parsed = new URL(input)
      if (!parsed.hostname || parsed.username || parsed.password) throw new Error()
    } catch {
      throw new Error('INVALID_API_URL')
    }
    nextUrl = (parsed.origin + parsed.pathname).replace(/\/+$/, '')
  }

  const oldKey = sessionKey()
  const nextKey = sessionKey(nextUrl)
  uni.setStorageSync(nextKey, { token: session.token, patient: session.patient })
  if (nextUrl === defaultApiBaseUrl) uni.removeStorageSync(apiBaseUrlKey)
  else uni.setStorageSync(apiBaseUrlKey, nextUrl)
  if (oldKey !== nextKey) uni.removeStorageSync(oldKey)
  return nextUrl
}

export function isDemoSession(session) {
  return session?.token === 'local-demo' && session.patient?.id === 'demo'
}

export function dayKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function getSession() {
  const baseUrl = getApiBaseUrl()
  const session = uni.getStorageSync(sessionKey(baseUrl))
  return session?.token && session.patient?.id != null ? { ...session, baseUrl } : null
}

export function logout() {
  uni.removeStorageSync(sessionKey())
  uni.reLaunch({ url: '/pages/login/index' })
}

function invalidPinError() {
  return Object.assign(new Error('PIN 码不正确'), { code: 'INVALID_PIN' })
}

function request(baseUrl, path, method, data, token, report = false) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: baseUrl + path, method, data,
      header: {
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : { 'Cache-Control': 'no-cache' }),
        ...(token ? { Authorization: report ? token : 'Bearer ' + token } : {}),
        ...(report ? { language: getTrainingLanguage() } : {}),
      },
      timeout: 12000,
      success({ statusCode, data: body }) {
        const code = body?.code
        if (statusCode >= 200 && statusCode < 300 && (code === 200 || code === '200')) {
          resolve(body.data)
          return
        }
        if (path === '/login/pin' && statusCode < 500 &&
            ([400, 401].includes(statusCode) || ['400', '401'].includes(String(code)))) {
          reject(invalidPinError())
          return
        }
        if (token && (statusCode === 401 || String(code) === '401')) {
          if (report) {
            reject(new Error('REPORT_ACCESS_DENIED'))
            return
          }
          if (getApiBaseUrl() === baseUrl && getSession()?.token === token) logout()
          reject(new Error('登录已过期，请重新登录'))
          return
        }
        reject(new Error(typeof body?.msg === 'string' && body.msg.trim()
          ? body.msg : token ? '请求失败，请刷新后重试' : '登录失败，请检查训练码和 PIN'))
      },
      fail() { reject(Object.assign(new Error('网络连接失败，请检查网络后重试'), { code: 'NETWORK_ERROR' })) },
    })
  })
}

export async function signIn(trainingCode, pin) {
  const baseUrl = getApiBaseUrl()
  let session
  const isDemoCode = trainingCode.toUpperCase() === demoCode
  if (demoOnly || isDemoCode) {
    if (!isDemoCode || pin !== demoPin) throw invalidPinError()
    session = { token: 'local-demo', patient: { id: 'demo', name: '演示用户', storeNo: 'DEMO-001' } }
  } else {
    const data = await request(baseUrl, '/login/pin', 'POST', { code: trainingCode, pin })
    const user = data?.user
    const archive = data?.archive
    const id = data?.archiveId ?? (typeof archive === 'object' ? archive?.id : archive)
    if (!/^\d+$/.test(String(id)) || !Number.isSafeInteger(Number(id)) || typeof data?.token !== 'string' || !data.token.trim()) {
      throw new Error('登录返回的令牌或患者档案号无效')
    }
    const storeNo = String(user?.storeNo ?? '').trim()
    session = {
      token: data.token,
      patient: {
        id: Number(id), name: user?.name?.trim() || archive?.name || '档案号 ' + id, storeNo,
        gender: user?.gender, birthday: user?.birthday, age: user?.age, phone: user?.phone,
      },
    }
  }
  if (getApiBaseUrl() !== baseUrl) throw new Error('服务器地址已变更，请重新登录')
  uni.setStorageSync(sessionKey(baseUrl), session)
}

export function getReportHistory(session) {
  if (isDemoSession(session)) {
    const prefix = demoProgressKey('demo-')
    return Promise.resolve(uni.getStorageInfoSync().keys
      .filter(key => key.startsWith(prefix))
      .map(key => ({ createTime: key.slice(prefix.length), gameNum: Object.keys(uni.getStorageSync(key) || {}).length }))
      .filter(row => row.gameNum > 0))
  }
  return request(session.baseUrl, '/pbgamerecord/archive/pd', 'GET', { archiveId: session.patient.id }, session.token, true)
}

export function getDailyReport(session, startTime) {
  if (isDemoSession(session)) {
    const progress = uni.getStorageSync(demoProgressKey('demo-' + startTime)) || {}
    return Promise.resolve(Object.entries(progress).map(([gameType, result]) => ({
      gameType,
      trainDuration: Math.round(result.durationSeconds / 60),
      successCount: result.successCount,
      failCount: result.failCount,
      difficultyLevel: result.difficultyLevel,
      score: result.score,
    })))
  }
  return request(session.baseUrl, '/pbgamerecord/plan/report/today', 'GET',
    { archiveId: session.patient.id, startTime }, session.token, true)
}

function normalizeTask(row) {
  if (!row || row.id == null || row.planId == null || typeof row.gameType !== 'string') {
    throw new Error('今日计划缺少任务编号或游戏类型')
  }
  const type = row.gameType.trim()
  const game = findGame(type) || games.find(item => item.title === type)
  const duration = Number(row.duration)
  const trained = Number(row.completeDuration ?? 0)
  const level = Number(row.level ?? 1)
  if (row.duration == null || ![0, 1, '0', '1'].includes(row.status) ||
      !Number.isInteger(duration) || duration < 0 || !Number.isInteger(trained) || trained < 0 || !Number.isInteger(level)) {
    throw new Error('今日计划中的时长、难度或状态无效')
  }
  return {
    id: String(row.planId) + '-' + String(row.id),
    gameKey: game?.key || type, title: game?.title || type,
    difficulty: level, estimatedMinutes: duration, completedMinutes: trained,
    completed: Number(row.status) === 1, updatedAt: row.updateTime || '',
    playable: Boolean(game) && duration > 0 && level >= 1 && level <= 6,
  }
}

function demoProgressKey(planId) {
  return 'training-progress:demo:' + planId
}

export async function getTodayPlan(session) {
  const date = dayKey()
  if (!isDemoSession(session)) {
    const archiveId = session.patient.id
    const rows = (await request(session.baseUrl, '/pbgamerecord/plan/today', 'GET', { archiveId }, session.token)) ?? []
    if (!Array.isArray(rows)) throw new Error('今日计划返回格式异常，请刷新重试')
    return { id: archiveId + '-' + date, date, tasks: rows.map(normalizeTask) }
  }
  const id = 'demo-' + date
  const progress = uni.getStorageSync(demoProgressKey(id)) || {}
  return {
    id, date,
    tasks: games.map(({ key, title, oldKey }) => {
      const record = progress[key] || (oldKey && progress[oldKey])
      return {
        id: key, gameKey: key, title, difficulty: 2, estimatedMinutes: 3,
        completedMinutes: (record?.durationSeconds || 0) / 60, completed: Boolean(record), playable: true,
      }
    }),
  }
}

const trainTypes = {
  '视空间能力': 'space', '记忆力': 'memory', '执行能力': 'attention', '注意力': 'implement',
  '抽象能力': 'abstract', '运算能力': 'capacity', '语言能力': 'language', '社会能力': 'society',
}

function metric(value, integer = false) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return integer ? Math.round(n) : n
}

export async function completeTask(session, planId, task, result) {
  if (!isDemoSession(session)) {
    const game = findGame(task.gameKey)
    if (!game) throw new Error('任务对应的游戏无效')
    const record = {
      archiveId: session.patient.id, gameType: game.key, trainType: trainTypes[catalogCategory(game)],
      minTime: metric(result.minTime), maxTime: metric(result.maxTime), avgTime: metric(result.avgTime),
      score: metric(result.score), difficultyLevel: metric(result.difficultyLevel ?? task.difficulty, true),
      successCount: metric(result.successCount, true), failCount: metric(result.failCount, true),
      trainDuration: Math.round(result.durationSeconds / 60),
    }
    await request(session.baseUrl, '/pbgamerecord/add', 'POST', record, session.token)
    return
  }
  const key = demoProgressKey(planId)
  const progress = uni.getStorageSync(key) || {}
  uni.setStorageSync(key, { ...progress, [task.id]: result })
}
