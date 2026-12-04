const base = new URL('./', import.meta.url)
let activeDialog

export async function loadTrialCatalog() {
  const response = await fetch(new URL('catalog.json', base))
  if (!response.ok) throw new Error('无法读取试玩游戏目录')
  const catalog = await response.json()
  for (const game of catalog.games) game.cover = new URL(game.cover, base).href
  return catalog
}

export function buildTrialURL(game, { channel, difficulty = 1, seconds = 180, lang = 'zh' }) {
  if (!/^(?:game|newG)\d+$/.test(game.directory)) throw new Error('无效的游戏目录')
  const url = new URL('games/' + game.directory + '/index.html', base)
  url.search = new URLSearchParams({
    game: game.gameType, channel, platform: 'h5', seconds, difficulty, lang,
  })
  return url
}

export function isTrialMessage(event, frame, gameType, channel) {
  const message = event.data
  return event.origin === base.origin && event.source === frame.contentWindow &&
    message?.source === 'training-game' && message.channel === channel && message.gameType === gameType
}

export function createDurationPicker({ lang, seconds, onStart }) {
  const english = lang === 'en'
  const options = [60, 180, 300]
  const selected = options.includes(seconds) ? seconds : 180
  const form = document.createElement('form')
  form.className = 'training-duration'
  const fieldset = document.createElement('fieldset')
  const legend = document.createElement('legend')
  legend.textContent = english ? 'Choose a play duration' : '选择试玩时长'
  fieldset.append(legend)

  for (const duration of options) {
    const label = document.createElement('label')
    const option = document.createElement('input')
    option.type = 'radio'
    option.name = 'seconds'
    option.value = String(duration)
    option.checked = duration === selected
    label.append(option, duration / 60 + (english ? ' min' : ' 分钟'))
    fieldset.append(label)
  }

  const start = document.createElement('button')
  start.type = 'submit'
  start.textContent = english ? 'Start playing' : '开始试玩'
  form.append(fieldset, start)
  form.addEventListener('submit', event => {
    event.preventDefault()
    onStart(Number(new FormData(form).get('seconds')))
  }, { once: true })
  return form
}

const returnLabels = new Set([
  '返回', '返回游戏列表', '返回首页', '返回主菜单', '返回主页', '返回训练', '返回今日训练', '返回上一页', '返回上一级',
  '退出', '退出训练', '退出游戏', '结束游戏', '結束遊戲', '結束訓練',
  'back', 'go back', 'back to home', 'back to menu', 'back to training', 'back to games',
  'return', 'return home', 'return to home', 'return to menu', 'return to training', 'exit', 'quit', 'end game',
])

function isBackControl(event) {
  return event.composedPath().some(node => {
    if (!node.matches?.('button, a, [role="button"]')) return false
    if (node.dataset.action === 'return') return true
    return [node.getAttribute('aria-label'), node.getAttribute('title'), node.textContent].some(label => {
      const text = label?.trim()
      if (!text) return false
      if (['←', '‹', '↩', '❮', '⟵'].includes(text)) return true
      return returnLabels.has(text.replace(/[^\p{L}\p{N}\s]/gu, '').trim().replace(/\s+/g, ' ').toLowerCase())
    })
  })
}

export function bindTrialBack(frame, onConfirm, lang) {
  const dialog = document.createElement('dialog')
  dialog.className = 'training-trial-confirm'
  const english = lang === 'en'
  const prompt = document.createElement('p')
  prompt.textContent = english ? 'End this game and close the preview?' : '确定结束本次游戏并关闭试玩页面吗？'
  dialog.setAttribute('aria-label', prompt.textContent)
  const form = document.createElement('form')
  form.method = 'dialog'
  const cancel = document.createElement('button')
  cancel.value = 'cancel'
  cancel.textContent = english ? 'Cancel' : '取消'
  const confirm = document.createElement('button')
  confirm.value = 'exit'
  confirm.textContent = english ? 'End game' : '结束游戏'
  form.append(cancel, confirm)
  dialog.append(prompt, form)
  document.body.append(dialog)
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'exit') onConfirm()
  })

  function requestExit() {
    if (dialog.open) return
    dialog.returnValue = ''
    dialog.showModal()
    cancel.focus()
  }

  let gameDocument
  function interceptBack(event) {
    if (!isBackControl(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    requestExit()
  }

  function bindDocument() {
    gameDocument?.removeEventListener('click', interceptBack, true)
    gameDocument = frame.contentDocument
    gameDocument?.addEventListener('click', interceptBack, true)
  }

  frame.addEventListener('load', bindDocument)
  const dispose = () => {
    frame.removeEventListener('load', bindDocument)
    gameDocument?.removeEventListener('click', interceptBack, true)
    dialog.remove()
  }
  return { requestExit, dispose }
}

export function openTrial(game, { difficulty = 1, seconds = 180, lang = 'zh' } = {}) {
  if (base.origin !== location.origin) throw new Error('试玩组件需要和管理系统部署在同一来源')
  if (!document.querySelector('link[data-training-trial]')) {
    const style = document.createElement('link')
    style.rel = 'stylesheet'
    style.href = new URL('trial.css?v=duration-2', base).href
    style.dataset.trainingTrial = ''
    document.head.append(style)
  }

  activeDialog?.close()
  const channel = crypto.randomUUID()

  const dialog = document.createElement('dialog')
  dialog.className = 'training-trial'
  dialog.setAttribute('aria-label', game.title)
  const header = document.createElement('header')
  const title = document.createElement('strong')
  title.textContent = game.title
  const back = document.createElement('button')
  back.type = 'button'
  back.textContent = '返回游戏列表'
  header.append(title, back)
  const iframe = document.createElement('iframe')
  iframe.title = game.title
  iframe.allow = 'autoplay; fullscreen'
  const picker = createDurationPicker({
    lang, seconds,
    onStart(duration) {
      iframe.src = buildTrialURL(game, { channel, difficulty, seconds: duration, lang }).href
      picker.replaceWith(iframe)
    },
  })
  dialog.append(header, picker)
  const confirmation = bindTrialBack(iframe, () => dialog.close(), lang)
  back.addEventListener('click', () => {
    if (iframe.isConnected) confirmation.requestExit()
    else dialog.close()
  })

  function receive(event) {
    if (!isTrialMessage(event, iframe, game.gameType, channel)) return
    if (event.data.type === 'exit' || event.data.type === 'skip') dialog.close()
  }

  dialog.addEventListener('close', () => {
    window.removeEventListener('message', receive)
    confirmation.dispose()
    dialog.remove()
    if (activeDialog === dialog) activeDialog = undefined
  }, { once: true })
  document.body.append(dialog)
  window.addEventListener('message', receive)
  activeDialog = dialog
  dialog.showModal()
}
