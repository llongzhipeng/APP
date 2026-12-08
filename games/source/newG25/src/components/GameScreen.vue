<template>
  <div class="game" @mousemove="onMouseMove" ref="arena">
    <div class="bg">
      <div class="ceiling"></div>
      <div class="spot"></div>
      <div class="crowd"></div>
      <div class="floor"></div>
    </div>

    <!-- HUD -->
    <div class="hud-top">
      <div class="hud-left">
        <div class="stat lvl">
          <div class="lbl">{{ t.difficulty }}</div>
          <div class="val">
            <span class="big">Lv.{{ level }}</span>
            <div class="stars">
              <span v-for="i in 6" :key="i" class="star" :class="{on: i<=level}">★</span>
            </div>
          </div>
        </div>
        <div class="stat score">
          <div class="lbl">{{ t.score }}</div>
          <div class="val"><span class="big score-num">{{ score }}</span></div>
        </div>
        <div class="stat time">
          <div class="lbl">{{ t.timeLeft }}</div>
          <div class="val"><span class="big timer" :class="{low: timeLeft<=10}">{{ fmtTime(timeLeft) }}</span></div>
        </div>
      </div>

      <!-- Task (centered in top bar) -->
      <div class="hud-task">
        <div class="task-title">▬ {{ t.task }} ▬</div>
        <div class="task-content">
          <div class="task-txt">{{ taskText }}</div>
        </div>
      </div>

      <div class="hud-right">
        <div class="combo" v-if="combo>=2"><span class="cx">×{{ combo }}</span><span class="cl">{{ t.combo }}</span></div>
        <button v-if="showBatchSkip" class="ret-btn" type="button" @click="$emit('batch-skip')">⏭ {{ t.skipGame || '跳过' }}</button>
        <button class="ret-btn" @click.stop="pause">⏸ {{ t.back }}</button>
      </div>
    </div>

    <!-- Grid arena -->
    <div class="arena">
      <div class="grid-frame">
        <div class="grid" :style="gridStyle">
          <div v-for="(cell, index) in cells" :key="index" class="cell">
            <button v-if="cell.color && !cell.hit" type="button" class="target"
                    :data-color="cell.color.key" :aria-label="t.targetLabels[cell.color.key]"
                    :style="{ '--c': cell.color.hex, '--c2': darken(cell.color.hex) }"
                    @click.stop="onTargetClick(cell, $event)">
              <span class="face" aria-hidden="true">
                <span class="ring r1"></span>
                <span class="ring r2"></span>
                <span class="ring r3"></span>
                <span class="bull"></span>
                <span class="shine"></span>
              </span>
            </button>
          </div>
        </div>
        <div class="round-bar">
          <div class="round-fill" :style="{width: roundPct + '%', background: roundColor}"></div>
        </div>
      </div>
      <div v-for="p in popups" :key="p.id" class="popup" :class="p.kind" :style="{left: p.x+'px', top: p.y+'px'}">{{ p.text }}</div>
    </div>

    <div class="hand-controls">
      <button type="button" class="hand blue" :aria-pressed="activeColor.key === 'blue'"
              @click="selectHand('blue')">{{ t.leftHand }}</button>
      <button type="button" class="hand red" :aria-pressed="activeColor.key === 'red'"
              @click="selectHand('red')">{{ t.rightHand }}</button>
    </div>

    <div class="glove-cursor" :style="{ left: mouse.x+'px', top: mouse.y+'px' }">
      <svg viewBox="0 0 200 220" width="100%" height="100%">
        <defs>
          <radialGradient :id="'gg-'+activeColor.key" cx="35%" cy="30%" r="70%">
            <stop offset="0" :stop-color="lighten(activeColor.hex)"/>
            <stop offset=".45" :stop-color="activeColor.hex"/>
            <stop offset="1" :stop-color="darken(activeColor.hex)"/>
          </radialGradient>
        </defs>
        <path fill="#f0e8d5" d="M55 175 L145 175 L150 210 L50 210 Z"/>
        <path fill="#8b7d63" opacity=".4" d="M50 200 L150 200 L150 210 L50 210 Z"/>
        <path :fill="`url(#gg-${activeColor.key})`" d="M60 30 Q60 10 100 10 Q170 10 170 60 L170 110 Q170 140 155 155 L155 175 L45 175 L45 155 Q30 140 30 110 L30 60 Q30 30 60 30 Z"/>
        <path :fill="`url(#gg-${activeColor.key})`" d="M45 100 Q20 95 22 125 Q24 150 45 145 Z"/>
        <ellipse cx="80" cy="55" rx="18" ry="26" fill="#fff" opacity=".2"/>
        <path fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5" stroke-dasharray="3 3" d="M100 30 Q100 90 100 165"/>
      </svg>
    </div>

    <!-- Pause -->
    <div class="mask" v-if="paused">
      <div class="paused-modal">
        <div class="pause-icon">⏸</div>
        <h2>{{ t.paused }}</h2>
        <p>{{ t.confirmEnd }}</p>
        <div class="btns">
          <button class="btn" @click="resume">▶ {{ t.resume }}</button>
          <button class="btn danger" @click="$emit('quit')">■ {{ t.endGame }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { playQuestionClip } from '@/audio/cues.js'
import { ADAPTATION_SECONDS, ROUND_TIME_MS, buildRound, getDifficulty, GLOVES } from '../utils/config'
import { getBatchStartDifficultyForGame } from '@/utils/pbGameBatchEntry'

const GAME_TYPE = 'qjyx'

export default {
  name: 'GameScreen',
  props: ['t', 'duration', 'showBatchSkip'],
  data() {
    const level = getBatchStartDifficultyForGame(GAME_TYPE)
    return {
      level,
      pendingLevel: level,
      score: 0,
      timeLeft: this.duration,
      round: null,
      activeColorIdx: level === 1 ? 1 : 0,
      roundPct: 0,
      mouse: { x: -200, y: -200 },
      paused: false,
      total: 0, success: 0, fail: 0,
      reactionSum: 0,
      winCorrect: 0, winTotal: 0,
      combo: 0,
      popups: [], popupSeq: 0,
      running: false,
      handVoice: null,
      lastAnnouncedColor: null,
    }
  },
  computed: {
    diff() { return getDifficulty(this.level) },
    cells() {
      return this.round?.cells ?? Array.from({ length: this.diff.rows * this.diff.cols }, () => ({ color: null }))
    },
    gridStyle() {
      return {
        gridTemplateColumns: `repeat(${this.diff.cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${this.diff.rows}, minmax(0, 1fr))`,
      }
    },
    activeColor() { return GLOVES[this.activeColorIdx] },
    taskText() {
      if (!this.round) return this.t.waitForTarget
      return this.round.color.key === 'blue' ? this.t.hitBlue : this.t.hitRed
    },
    roundColor() {
      if (this.roundPct > 50) return 'linear-gradient(90deg, #22c55e, #a3e635)'
      if (this.roundPct > 25) return 'linear-gradient(90deg, #f5b301, #ff8a5b)'
      return 'linear-gradient(90deg, #ff5568, #b8102a)'
    }
  },
  mounted() {
    this.start()
    window.addEventListener('keydown', this.onKey)
  },
  beforeDestroy() {
    this.cleanup()
    window.removeEventListener('keydown', this.onKey)
  },
  methods: {
    darken(hex) { return this.mix(hex, -60) },
    lighten(hex) { return this.mix(hex, 60) },
    mix(hex, amount) {
      const value = parseInt(hex.slice(1), 16)
      const channel = shift => Math.max(0, Math.min(255, ((value >> shift) & 255) + amount))
      return '#' + ((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')
    },
    fmtTime(s) {
      const m = Math.floor(s / 60), ss = s % 60
      return `${m}:${String(ss).padStart(2, '0')}`
    },
    start() {
      this.running = true
      this._mainTimer = setInterval(() => {
        if (this.paused) return
        this.timeLeft--
        if (this.timeLeft <= 0) {
          this.finish()
        } else if ((this.duration - this.timeLeft) % ADAPTATION_SECONDS === 0) {
          this.evaluateDifficulty()
        }
      }, 1000)
      this.waitForTarget()
      const updateProgress = () => {
        if (!this.running) return
        if (this.round && !this.paused) {
          this.roundPct = 100 * Math.max(0, this._roundDeadline - performance.now()) / ROUND_TIME_MS
        }
        this._raf = requestAnimationFrame(updateProgress)
      }
      this._raf = requestAnimationFrame(updateProgress)
    },
    evaluateDifficulty() {
      if (this.winTotal === 0) return
      const rate = this.winCorrect / this.winTotal
      if (rate >= 0.9) this.pendingLevel = Math.min(6, this.level + 1)
      if (rate <= 0.7) this.pendingLevel = Math.max(1, this.level - 1)
      this.winCorrect = 0
      this.winTotal = 0
    },
    scheduleRound(action, delay) {
      clearTimeout(this._roundTimer)
      this._roundAction = action
      this._roundDeadline = performance.now() + delay
      this._roundTimer = setTimeout(() => {
        if (this.running && !this.paused) action()
      }, delay)
    },
    waitForTarget() {
      this.round = null
      this.roundPct = 0
      this.scheduleRound(this.showTarget, 450 + Math.random() * 450)
    },
    showTarget() {
      const levelChanged = this.pendingLevel !== this.level
      this.level = this.pendingLevel
      const board = buildRound(this.level)
      const color = board.color
      this.round = { ...board, started: performance.now() }
      this.roundPct = 100
      this.scheduleRound(this.roundTimeout, ROUND_TIME_MS)
      if (levelChanged) this.lastAnnouncedColor = null
      if (this.lastAnnouncedColor !== color.key) {
        this.lastAnnouncedColor = color.key
        this.handVoice = playQuestionClip('boxing-' + color.key, this.handVoice)
      }
    },
    roundTimeout() {
      if (!this.round) return
      this.recordAttempt(false)
      this.showPopup(window.innerWidth / 2, window.innerHeight / 2, '⏰ ' + this.t.timeoutTip, 'miss')
      this.waitForTarget()
    },
    onTargetClick(cell, event) {
      if (this.paused || !this.round || cell.hit) return
      const rect = event.currentTarget.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const fromKeyboard = event.detail === 0
      const hitBull = fromKeyboard || Math.hypot(event.clientX - centerX, event.clientY - centerY) <= rect.width * 0.35
      const correct = cell.color === this.round.color && this.round.color.key === this.activeColor.key && hitBull
      this.recordAttempt(correct)
      if (!correct) {
        this.showPopup(centerX, centerY, `✗ ${this.t.wrongTip}`, 'miss')
        this.waitForTarget()
        return
      }
      cell.hit = true
      this.round.remaining--
      if (this.round.remaining > 0) {
        this.showPopup(centerX, centerY, `✓ ${this.t.correctTip}`, 'ok')
        return
      }
      const points = 5 * this.diff.coef
      this.score += points
      this.showPopup(centerX, centerY, `✓ ${this.t.correctTip} +${points}`, 'ok')
      this.waitForTarget()
    },
    recordAttempt(correct) {
      this.total++
      this.winTotal++
      if (!correct) {
        this.fail++
        this.combo = 0
        return
      }
      this.success++
      this.winCorrect++
      this.reactionSum += performance.now() - this.round.started
      this.combo++
    },
    onMouseMove(e) { this.mouse.x = e.clientX; this.mouse.y = e.clientY },
    selectHand(color) {
      if (this.paused) return
      const index = GLOVES.findIndex(glove => glove.key === color)
      if (index >= 0) this.activeColorIdx = index
    },
    onKey(e) {
      if (e.code === 'KeyA' || e.code === 'KeyD') {
        e.preventDefault()
        this.selectHand(e.code === 'KeyA' ? 'blue' : 'red')
      } else if (e.code === 'Escape') this.pause()
    },
    showPopup(x, y, text, kind) {
      const id = ++this.popupSeq
      this.popups.push({ id, x, y, text, kind })
      setTimeout(() => { this.popups = this.popups.filter(p => p.id !== id) }, 900)
    },
    pause() {
      if (this.paused || !this.running) return
      this.paused = true
      this._pausedAt = performance.now()
      this._pausedDelay = Math.max(0, this._roundDeadline - this._pausedAt)
      clearTimeout(this._roundTimer)
      this.handVoice?.pause()
    },
    resume() {
      if (!this.paused) return
      const pausedFor = performance.now() - this._pausedAt
      if (this.round) this.round.started += pausedFor
      this.paused = false
      this.scheduleRound(this._roundAction, this._pausedDelay)
      if (this.handVoice && !this.handVoice.ended) this.handVoice.play().catch(() => {})
    },
    endNow() { this.finish() },
    finish() {
      if (!this.running) return
      this.cleanup()
      const rate = this.total ? Math.round((this.success/this.total)*100) : 0
      const avgReaction = this.success ? Math.round(this.reactionSum/this.success) : 0
      this.$emit('finish', {
        ts: Date.now(), duration: this.duration - this.timeLeft,
        level: this.level,
        total: this.total, success: this.success, fail: this.fail,
        rate, avgReaction, score: this.score,
      })
    },
    cleanup() {
      this.running = false
      clearInterval(this._mainTimer)
      clearTimeout(this._roundTimer)
      cancelAnimationFrame(this._raf)
      if (this.handVoice) { try { this.handVoice.pause() } catch (_) {} this.handVoice = null }
    }
  }
}
</script>

<style scoped>
.game { position: relative; width: 100%; height: 100%; overflow: hidden; cursor: none;
  display: flex; flex-direction: column; color: #492d38;
}
.bg { position: absolute; inset: 0; z-index: 0; overflow: hidden;
  background: radial-gradient(ellipse at 50% 0%, #fff9e9, transparent 66%), linear-gradient(180deg, #fff2f6, #f4dce7);
}
.ceiling {
  position: absolute; top: 0; left: 0; right: 0; height: 15%;
  background:
    repeating-linear-gradient(90deg, rgba(113,61,83,.055) 0 8vmin, transparent 8vmin 10vmin),
    linear-gradient(180deg, rgba(113,61,83,.10), transparent);
}
.spot { position: absolute; top: -5%; left: 50%; transform: translateX(-50%);
  width: 90vmin; height: 90vmin;
  background: radial-gradient(ellipse at top, rgba(255,210,150,.2), transparent 55%);
  filter: blur(2vmin);
}
.crowd { position: absolute; left: 0; right: 0; bottom: 15%; height: 20%;
  background:
    repeating-linear-gradient(90deg, transparent 0 11%, rgba(153,95,116,.12) 11% 12%),
    linear-gradient(180deg, transparent, rgba(153,95,116,.12) 85%);
  opacity: .6;
}
.floor { position: absolute; left: 0; right: 0; bottom: 0; height: 15%;
  background: linear-gradient(180deg, #f3dce6, #ead2de);
  border-top: 0.3vmin solid rgba(255,255,255,.08);
  box-shadow: 0 -2vmin 4vmin rgba(113,61,83,.08) inset;
}
.rope { display: none; }

/* HUD */
.hud-top { position: relative; z-index: 3;
  display: flex; justify-content: space-between; align-items: center;
  padding: 1.5vmin 2vmin; gap: 2vmin;
}
.hud-left { display: flex; gap: 1.5vmin; flex-shrink: 0; }
.hud-right { display: flex; gap: 1.5vmin; align-items: center; flex-shrink: 0; }

/* Task centered inside HUD */
.hud-task { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 1vmin 2.5vmin;
  background: linear-gradient(180deg, rgba(255,60,80,.18), rgba(255,60,80,.04));
  border: 0.2vmin solid rgba(255,60,80,.35);
  border-radius: 1.2vmin;
  box-shadow: 0 0.6vmin 2vmin rgba(0,0,0,.4);
  max-width: 70vw;
}
.hud-task .task-title { color: #8c344f; font-size: 1.2vmin; letter-spacing: 0.5vmin; font-weight: 800; text-align: center; }
.hud-task .task-content { display: flex; align-items: center; justify-content: center; gap: 1.5vmin; margin-top: 0.3vmin; }
.hud-task .task-glove { width: 3.6vmin; height: 4vmin; filter: drop-shadow(0 0.4vmin 0.8vmin var(--tc)); flex-shrink: 0; }
.hud-task .task-txt { color: #492d38; font-size: 2vmin; font-weight: 800; letter-spacing: 0.15vmin;
  font-family: 'Bebas Neue','Impact',sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hud-task .task-target { display: flex; gap: 0.4vmin; flex-shrink: 0; }
.hud-task .chip { width: 1.6vmin; height: 1.6vmin; border-radius: 50%; }
.stat {
  background: #fffafc;
  border: 0.2vmin solid rgba(255,255,255,.12); border-radius: 1.2vmin;
  padding: 1.2vmin 2vmin; backdrop-filter: blur(1vmin);
  min-width: 18vmin;
  box-shadow: 0 0.5vmin 1.5vmin rgba(0,0,0,.4);
}
.stat .lbl { color: #735264; font-size: 1.4vmin; letter-spacing: 0.3vmin; font-weight: 700; text-transform: uppercase; }
.stat .val { margin-top: 0.4vmin; }
.stat .big { font-size: 3.2vmin; font-weight: 900; letter-spacing: 0.1vmin;
  font-family: 'Bebas Neue','Impact',sans-serif; }
.score-num { color: #8b4c16; }
.timer.low { color: #a52640; animation: blink 0.8s infinite; }
@keyframes blink { 50% { opacity: .4; } }
.stars { display: flex; gap: 0.2vmin; margin-top: 0.2vmin; }
.star { color: #c7acbb; font-size: 1.4vmin; }
.star.on { color: #9a5917; }

.combo {
  padding: 1.2vmin 2vmin; border-radius: 99px;
  background: linear-gradient(90deg, #ffd166, #ff8a5b); color: #23150a;
  font-weight: 900; letter-spacing: 0.3vmin;
  display: flex; align-items: center; gap: 0.8vmin;
  animation: comboPop .3s ease;
  box-shadow: 0 0.5vmin 1.5vmin rgba(255,180,80,.5);
}
@keyframes comboPop { from { transform: scale(.5);} to { transform: scale(1);} }
.combo .cx { font-size: 2.8vmin; }
.combo .cl { font-size: 1.6vmin; }

.ret-btn {
  padding: 1.4vmin 2.2vmin; font-size: 2vmin; font-weight: 700; letter-spacing: 0.2vmin;
  background: #fffafc; color: #682f47;
  border: 0.2vmin solid rgba(255,255,255,.15); border-radius: 1vmin; cursor: pointer;
}
.ret-btn:hover { background: rgba(255,80,90,.3); border-color: rgba(255,80,90,.5); }

/* Arena */
.arena { position: relative; z-index: 1; flex: 1; margin: 0 auto;
  width: min(96vw, 150vmin); display: flex; align-items: flex-start; justify-content: center;
  padding: 0.5vmin 2vmin 1vmin;
  min-height: 0;
}
.grid-frame {
  position: relative;
  width: 100%; height: 100%;
  min-height: 0;
  padding: 1.5vmin;
  background: linear-gradient(180deg, rgba(255,255,255,.5), rgba(153,95,116,.08));
  border: 0.3vmin solid rgba(255,255,255,.08); border-radius: 2vmin;
  box-shadow: 0 2vmin 5vmin rgba(0,0,0,.5), 0 0 3vmin rgba(255,60,80,.1) inset;
}
.grid { display: grid; gap: clamp(3px, 1vmin, 9px); width: 100%; height: 100%; }
.cell {
  display: grid; place-items: center; position: relative; min-width: 0; min-height: 0;
  container-type: size; border-radius: 1.5vmin; border: 1px solid #e4c6d5;
  background: rgba(255, 252, 254, .52);
}
.target {
  position: relative; width: min(14vmin, 78%); width: min(78cqw, 78cqh, 20vmin); aspect-ratio: 1;
  padding: 0; border: 0; border-radius: 50%; cursor: none;
  background: transparent; touch-action: manipulation;
}
.target:focus-visible { outline: 3px solid #38223b; outline-offset: 4px; }
.target .face { position: absolute; inset: 0; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, var(--c) 0%, var(--c2) 100%);
  box-shadow:
    0 1vmin 2vmin rgba(0,0,0,.6),
    0 -0.3vmin 0.8vmin rgba(0,0,0,.4) inset,
    0 0.3vmin 0.8vmin rgba(255,255,255,.15) inset;
}
.target .ring { position: absolute; border-radius: 50%;
  background: rgba(255,255,255,.9);
  box-shadow: 0 0.2vmin 0.4vmin rgba(0,0,0,.3) inset;
}
.target .r1 { inset: 12%; }
.target .r2 { inset: 22%; background: var(--c); }
.target .r3 { inset: 32%; background: #fff; }
.target .bull { position: absolute; inset: 42%; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, var(--c) 0%, var(--c2) 100%);
  box-shadow: 0 0.15vmin 0.3vmin rgba(0,0,0,.4);
}
.target .shine { position: absolute; top: 8%; left: 15%; width: 30%; height: 25%;
  background: radial-gradient(ellipse, rgba(255,255,255,.5), transparent 70%);
  border-radius: 50%; pointer-events: none;
}
.target:hover { transform: scale(1.05) translateY(-0.3vmin); }
.target:hover .face { box-shadow:
    0 1.5vmin 2.5vmin rgba(0,0,0,.6),
    0 0 0 0.4vmin rgba(255,255,255,.2),
    0 -0.3vmin 0.8vmin rgba(0,0,0,.4) inset;
}
.round-bar { position: absolute; left: 2vmin; right: 2vmin; bottom: 0.6vmin;
  height: 0.6vmin; background: #ddc3d0; border-radius: 99px; overflow: hidden;
}
.round-fill { height: 100%; transition: width .1s linear;
  box-shadow: 0 0 1vmin currentColor; }

.popup { position: fixed; transform: translate(-50%,-50%); pointer-events: none; z-index: 5;
  font-weight: 900; font-size: 3vmin; letter-spacing: 0.2vmin;
  animation: floatUp .9s forwards;
  font-family: 'Bebas Neue','Impact',sans-serif;
}
.popup.ok { color: #ffd166; text-shadow: 0 0 2vmin #ff8a5b, 0.3vmin 0.3vmin 0 #6b0716; }
.popup.miss { color: #ff5568; text-shadow: 0 0 2vmin #6b0716; }
@keyframes floatUp {
  from { opacity: 0; transform: translate(-50%, 1vmin) scale(.5); }
  20%  { opacity: 1; transform: translate(-50%, 0) scale(1.2); }
  40%  { transform: translate(-50%, 0) scale(1); }
  to   { opacity: 0; transform: translate(-50%, -8vmin) scale(.9); }
}

.glove-cursor { position: fixed; pointer-events: none; z-index: 10;
  width: 10vmin; height: 12vmin;
  transform: translate(-25%, -15%) rotate(-15deg);
  transition: transform .1s;
  filter: drop-shadow(0 1vmin 2vmin rgba(0,0,0,.6));
}
@media (pointer: coarse) { .glove-cursor { display: none; } }

/* Pause */
.mask { position: fixed; inset: 0; z-index: 100; cursor: default;
  background: radial-gradient(ellipse at center, rgba(20,5,15,.85), rgba(0,0,0,.95));
  backdrop-filter: blur(1vmin);
  display: flex; align-items: center; justify-content: center;
}
.paused-modal {
  background: linear-gradient(160deg, #241028, #150818);
  border: 0.3vmin solid rgba(255,60,80,.35); border-radius: 2.5vmin;
  padding: 5vmin 6vmin; text-align: center; color: #fff; max-width: 90vw;
  box-shadow: 0 3vmin 8vmin rgba(0,0,0,.7);
}
.pause-icon { font-size: 8vmin; margin-bottom: 1vmin; }
.paused-modal h2 { font-size: 4vmin; letter-spacing: 0.4vmin; margin-bottom: 1vmin; font-weight: 900; }
.paused-modal p { color: rgba(255,255,255,.65); font-size: 2vmin; margin-bottom: 3vmin; letter-spacing: 0.2vmin; }
.btns { display: flex; gap: 2vmin; justify-content: center; }
.btn { padding: 1.6vmin 3.5vmin; border-radius: 1vmin; border: 0.2vmin solid rgba(255,255,255,.2);
  background: rgba(255,255,255,.06); color: #fff; cursor: pointer;
  font-size: 2.2vmin; font-weight: 700; letter-spacing: 0.3vmin;
}
.btn:hover { background: rgba(255,255,255,.14); transform: translateY(-0.3vmin); }
.btn.danger { background: linear-gradient(135deg, #ff3b4c, #b8102a); border-color: transparent;
  box-shadow: 0 1vmin 2vmin rgba(255,60,80,.5); }
.hand-controls {
  position: relative; z-index: 9; flex-shrink: 0;
  display: flex; justify-content: space-between; gap: 12px; padding: 1vmin 4vmin 2vmin;
}
 .hand { min-width: 84px; min-height: 48px; padding-inline: 14px; border: 2px solid transparent; border-radius: 12px; color: #fff; font-weight: 800; }
 .hand.blue { background: #205aab; } .hand.red { background: #b72035; }
 .hand[aria-pressed="true"] { border-color: #fff; box-shadow: 0 0 0 3px #22304a; }
@media (orientation: portrait) {
  .hud-top { flex-wrap: wrap; justify-content: space-between; }
  .hud-task { order: 1; flex-basis: 100%; max-width: none; }
}
</style>
