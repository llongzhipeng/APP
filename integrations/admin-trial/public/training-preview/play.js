import { bindTrialBack, buildTrialURL, createDurationPicker, isTrialMessage, loadTrialCatalog } from './trial.js?v=duration-2'

const params = new URLSearchParams(location.search)
const title = document.getElementById('game-title')
const status = document.getElementById('game-status')
const container = document.getElementById('game-container')
const gameType = params.get('game')
const parentChannel = params.get('channel')
const embedded = window.parent !== window
const lang = params.get('lang') === 'en' ? 'en' : 'zh'

function originFromQuery() {
  try {
    const url = new URL(params.get('parentOrigin'))
    return ['https:', 'http:'].includes(url.protocol) && url.origin === params.get('parentOrigin')
      ? url.origin : null
  } catch {
    return null
  }
}

function integerParam(key, fallback, min, max) {
  const raw = params.get(key)
  const value = Number(raw)
  return raw && Number.isInteger(value) && value >= min && value <= max ? value : fallback
}

function renderCatalog(games) {
  const list = document.createElement('ul')
  list.className = 'training-player-catalog'
  for (const game of games) {
    const item = document.createElement('li')
    const link = document.createElement('a')
    link.href = '?' + new URLSearchParams({ game: game.gameType, lang })
    const cover = document.createElement('img')
    cover.src = game.cover
    cover.alt = ''
    cover.width = 520
    cover.height = 336
    cover.loading = 'lazy'
    const title = document.createElement('span')
    title.textContent = game.title
    link.append(cover, title)
    item.append(link)
    list.append(item)
  }
  container.append(list)
}

async function start() {
  const { games } = await loadTrialCatalog()
  if (!gameType && !embedded) {
    status.hidden = true
    renderCatalog(games)
    return
  }
  const game = games.find(item => item.gameType === gameType)
  if (!game) {
    status.textContent = lang === 'en' ? 'Game not found. Check the link and try again.' : '没有找到这款游戏，请检查链接里的游戏码。'
    return
  }

  const parentOrigin = embedded ? originFromQuery() : null
  const channel = crypto.randomUUID()
  const frame = document.createElement('iframe')
  frame.title = game.title
  frame.allow = 'autoplay; fullscreen'
  const difficulty = integerParam('difficulty', 1, 1, 6)

  function receive(event) {
    if (!isTrialMessage(event, frame, gameType, channel)) return
    if (event.data.type === 'ready') status.hidden = true
    if (event.data.type === 'exit' || event.data.type === 'skip') finish(event.data.type)
  }

  function finish(type) {
    window.removeEventListener('message', receive)
    confirmation.dispose()
    frame.remove()
    status.textContent = '试玩已结束'
    status.hidden = false
    if (parentOrigin && parentChannel) {
      window.parent.postMessage({ source: 'drbrain-training-preview', type, gameType, channel: parentChannel }, parentOrigin)
    }
    if (!embedded) {
      window.close()
      if (!window.closed) location.replace('./play.html?' + new URLSearchParams({ lang }))
    }
  }

  title.textContent = document.title = game.title
  status.hidden = true
  const picker = createDurationPicker({
    lang,
    seconds: integerParam('seconds', 180, 60, 300),
    onStart(seconds) {
      status.textContent = lang === 'en' ? 'Loading game…' : '正在加载游戏…'
      status.hidden = false
      frame.src = buildTrialURL(game, { channel, lang, difficulty, seconds }).href
      picker.replaceWith(frame)
    },
  })
  const confirmation = bindTrialBack(frame, () => finish('exit'), lang)
  window.addEventListener('message', receive)
  container.append(picker)
}

start().catch(error => {
  console.error('Unable to open training preview:', error)
  status.textContent = lang === 'en' ? 'Could not load the preview. Refresh and try again.' : '试玩加载失败，请刷新页面重试。'
})
