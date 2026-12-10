import { t } from './i18n.js'
import { OCEAN_TYPE } from './ocean.js'

export function recordMetrics(lang, result) {
  const seconds = t(lang, 'seconds')
  const locale = lang === 'zh' ? 'zh-CN' : 'en'
  return [
    ['time', new Date(result.timestamp).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })],
    ['project', t(lang, result.gameType === OCEAN_TYPE ? 'oceanTitle' : 'title')],
    ['level', 'L' + result.level],
    ['elapsed', Math.round(result.elapsedMs / 1000) + ' ' + seconds],
    ['total', result.total],
    ['success', result.success],
    ['fail', result.fail],
    ['accuracy', result.accuracy === null ? '—' : (result.accuracy * 100).toFixed(1) + '%'],
    ['reaction', result.avgRt === null ? '—' : (result.avgRt / 1000).toFixed(2) + ' ' + seconds],
  ]
}
