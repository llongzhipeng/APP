<template>
  <section class="game-panel">
    <header class="game-header">
      <progress v-if="!practice" class="timer-bar session-progress" :aria-label="t('trainingProgress')"
        :value="sessionDuration - sessionLeft" :max="sessionDuration"></progress>
      <div class="hud" :class="{ 'practice-hud': practice }">
        <div v-if="!practice" class="hud-stats">
          <div><span>{{ t('level') }}</span><strong>L{{ level }}</strong></div>
          <div><span>{{ t('score') }}</span><strong>{{ score }}</strong></div>
          <div><span>{{ t('remaining') }}</span><strong :class="{ 'time-low': sessionLeft <= 10000 }">{{ time(sessionLeft) }}</strong></div>
        </div>
        <div class="round-heading">
          <div class="round-heading-line">
            <span v-if="!practice" class="round-label">{{ t('round', { n: round }) }}</span>
            <h2 aria-live="polite" :class="{ 'good-text': outcome === 'correct', 'bad-text': outcome === 'wrong' || outcome === 'timeout' }">{{ prompt }}</h2>
          </div>
          <div v-if="phase === 'answer'" class="round-meta">
            <span>{{ answerHint }}</span>
            <span v-if="!ocean && config.balls === 2">{{ t('selection', { n: selected.length }) }}</span>
            <span class="answer-clock">{{ t('answerRemaining') }} <strong>{{ (answerLeft / 1000).toFixed(1) }} {{ t('seconds') }}</strong></span>
            <progress class="timer-bar answer-progress" :aria-label="t('answerRemaining')" :value="answerLeft" :max="answerMs"></progress>
          </div>
          <p v-else-if="phase === 'feedback' && feedbackDetail" class="round-meta">{{ feedbackDetail }}</p>
        </div>
        <slot v-if="practice" name="navigation" />
        <div v-else class="game-controls">
          <button v-if="!ocean && config.balls === 2" class="button primary small" type="button"
            :disabled="phase !== 'answer' || selected.length !== config.balls" @click="submit">{{ t('confirm') }}</button>
          <button class="button secondary small" type="button" @click="pause" ref="pauseButton"><span aria-hidden="true">Ⅱ</span>{{ t('pause') }}</button>
        </div>
      </div>
    </header>
    <div class="playfield">
      <OceanBoard v-if="ocean" :lang="lang" :creatures="creatures" :sequence="sequence"
        :found="found" :wrong-id="wrongId" :active="phase === 'answer'" :feedback="phase === 'feedback'"
        :paused="paused" @pick="chooseCreature" />
      <Board v-else
        :lang="lang" :positions="positions" :targets="targets" :selected="selected"
        :visible="phase === 'watch' || phase === 'feedback'" :active="phase === 'answer'"
        :feedback="phase === 'feedback'" :paused="paused" :swap="swap" :swap-ms="config.swapMs"
        @pick="choose"
      />
    </div>
    <dialog ref="pauseDialog" class="dialog" @cancel.prevent="resume">
      <h2>{{ t('paused') }}</h2>
      <p>{{ t('pauseHint') }}</p>
      <div class="actions">
        <button class="button primary" type="button" autofocus @click="resume">{{ t('resume') }}</button>
        <button class="button secondary" type="button" @click="finish">{{ t('end') }}</button>
      </div>
    </dialog>
  </section>
</template>

<script>
import Board from './Board.vue'
import OceanBoard from './OceanBoard.vue'
import { buildOceanRound, OCEAN_ANSWER_MS, OCEAN_TYPE } from '../ocean.js'
import { t } from '../i18n.js'
import { trainingOutcome, trainingMutation } from '@/audio/cues.js'
import { ANSWER_MS, LEVELS, WINDOW_MS, adaptLevel, baseScoreFor, buildRound, clockText, matchesAnswer } from '../game.js'

export default {
  name: 'Game',
  components: { Board, OceanBoard },
  props: {
    lang: String,
    durationMin: { type: Number, default: 1 },
    practice: Boolean,
    mode: String,
    initialLevel: { type: Number, default: 1 },
  },
  data() {
    return {
      level: this.initialLevel, nextLevel: this.initialLevel, round: 0, score: 0, positions: [0, 1], targets: [], moves: [],
      moveIndex: 0, swap: null, selected: [], phase: 'idle', outcome: '', roundPoints: 0,
      sessionLeft: 0, answerLeft: 0, paused: false,
      creatures: [], sequence: [], found: 0, wrongId: '',
    }
  },
  computed: {
    ocean() { return this.mode === OCEAN_TYPE },
    sessionDuration() { return this.durationMin * WINDOW_MS },
    answerMs() { return this.ocean ? OCEAN_ANSWER_MS : ANSWER_MS },
    answerHint() {
      if (this.ocean) return this.t('oceanChoose', { n: this.found, total: this.sequence.length })
      return this.t(this.config.balls === 1 ? 'choose' : 'chooseTwo')
    },
    feedbackDetail() {
      if (!this.ocean) return this.t('correctSlots', { slots: this.answerSlots })
      const next = this.sequence[this.found]
      return next ? this.t('oceanNext', { name: next[this.lang] }) : ''
    },
    config() { return LEVELS[this.level] },
    prompt() {
      if (this.phase === 'feedback') return this.t(this.outcome) + (this.roundPoints ? ' +' + this.roundPoints : '')
      if (this.phase === 'answer') {
        if (this.ocean) return this.t('oceanAnswer')
        return this.t(this.config.balls === 1 ? 'answer' : 'answerTwo')
      }
      return this.t(this.phase === 'idle' ? 'ready' : this.phase)
    },
    answerSlots() {
      return this.targets.map(id => this.positions[id] + 1).sort((a, b) => a - b).join(this.lang === 'zh' ? '、' : ', ')
    },
  },
  mounted() {
    this.startedAt = performance.now()
    this.recordedAt = Date.now()
    this.pausedTotal = 0
    this.sessionMs = this.sessionDuration
    this.sessionLeft = this.sessionMs
    this.windowEnd = WINDOW_MS
    this.windowStats = { success: 0, fail: 0 }
    this.stats = { success: 0, fail: 0, reactionTimes: [] }
    this.startRound(0)
    this.ticker = setInterval(this.tick, 25)
    window.addEventListener('keydown', this.onKey)
    document.addEventListener('visibilitychange', this.onVisibility)
  },
  beforeDestroy() {
    clearInterval(this.ticker)
    window.removeEventListener('keydown', this.onKey)
    document.removeEventListener('visibilitychange', this.onVisibility)
  },
  methods: {
    t(key, args) { return t(this.lang, key, args) },
    time: clockText,
    now() { return (this.paused ? this.pausedAt : performance.now()) - this.startedAt - this.pausedTotal },
    startRound(now) {
      const previousLevel = this.level
      this.level = this.nextLevel
      trainingMutation('level', previousLevel, this.level, this.level)
      this.round++
      if (this.ocean) {
        const { creatures, sequence } = buildOceanRound(this.level)
        Object.assign(this, { creatures, sequence, found: 0, wrongId: '', outcome: '', roundPoints: 0 })
        this.startAnswer(now)
        return
      }
      const { positions, targets, moves } = buildRound(this.level)
      Object.assign(this, { positions, targets, moves, moveIndex: 0, swap: null, selected: [], outcome: '', roundPoints: 0 })
      this.setPhase('watch', now, 1500)
    },
    setPhase(phase, now, duration) {
      this.phase = phase
      this.deadline = now + duration
    },
    applyWindows(now) {
      while (!this.practice && now >= this.windowEnd) {
        this.nextLevel = adaptLevel(this.nextLevel, this.windowStats.success, this.windowStats.fail)
        this.windowStats = { success: 0, fail: 0 }
        this.windowEnd += WINDOW_MS
      }
    },
    tick() {
      if (this.paused || this.finished) return
      const now = this.now()
      const cutoff = this.practice ? now : Math.min(now, this.sessionMs)
      this.sessionLeft = Math.max(0, this.sessionMs - now)
      if (this.phase === 'answer') {
        this.answerLeft = Math.max(0, this.deadline - cutoff)
        if (cutoff >= this.deadline) this.record('timeout', this.deadline)
      }
      if (!this.practice && now >= this.sessionMs) {
        this.finish()
        return
      }
      this.applyWindows(now)
      if (now < this.deadline) return
      if (this.phase === 'watch') this.setPhase('cover', now, 300)
      else if (this.phase === 'cover' || this.phase === 'shuffle') this.advanceShuffle(now)
      else if (this.phase === 'feedback') {
        if (this.practice) this.finish()
        else this.startRound(now)
      }
    },
    advanceShuffle(now) {
      if (this.swap) {
        const [left, right] = this.swap
        const leftId = this.positions.indexOf(left)
        const rightId = this.positions.indexOf(right)
        const positions = this.positions.slice()
        positions[leftId] = right
        positions[rightId] = left
        this.positions = positions
        this.swap = null
        // Paint the last swap's final positions before starting another animation.
        this.deadline = now + 65
        return
      }
      if (this.moveIndex < this.moves.length) {
        this.swap = this.moves[this.moveIndex++]
        this.setPhase('shuffle', now, this.config.swapMs)
        return
      }
      this.startAnswer(now)
    },
    startAnswer(now) {
      this.answerStarted = now
      this.answerLeft = this.answerMs
      this.setPhase('answer', now, this.answerMs)
    },
    chooseCreature(creature) {
      if (this.paused || this.phase !== 'answer' || !this.validAnswerTime()) return
      if (creature !== this.sequence[this.found]) {
        this.wrongId = creature.id
        this.record('wrong', this.now())
        return
      }
      this.found++
      if (this.found === this.sequence.length) this.record('correct', this.now())
    },
    choose(index) {
      if (this.paused || this.phase !== 'answer' || !this.validAnswerTime()) return
      if (this.selected.includes(index)) {
        this.selected = this.selected.filter(slot => slot !== index)
      } else if (this.selected.length < this.config.balls) {
        this.selected = [...this.selected, index]
      }
      if (this.config.balls === 1) this.submit()
    },
    validAnswerTime() {
      const now = this.now()
      if (now >= this.deadline || (!this.practice && now >= this.sessionMs)) {
        this.tick()
        return false
      }
      return true
    },
    submit() {
      if (this.paused || this.phase !== 'answer' || this.selected.length !== this.config.balls || !this.validAnswerTime()) return
      const correct = matchesAnswer(this.positions, this.targets, this.selected)
      this.record(correct ? 'correct' : 'wrong', this.now())
    },
    record(outcome, now) {
      this.applyWindows(now)
      const key = outcome === 'correct' ? 'success' : 'fail'
      this.stats[key]++
      this.windowStats[key]++
      if (outcome !== 'timeout') this.stats.reactionTimes.push(now - this.answerStarted)
      this.outcome = outcome
      this.roundPoints = outcome === 'correct' ? baseScoreFor(this.level) : 0
      this.score += this.roundPoints
      trainingOutcome(outcome === 'correct')
      this.setPhase('feedback', now, this.practice ? 1000 : 1150)
    },
    pause() {
      if (this.practice || this.paused || this.finished) return
      this.tick()
      if (this.finished) return
      this.pausedAt = performance.now()
      this.paused = true
      this.$refs.pauseDialog.showModal()
    },
    resume() {
      if (!this.paused) return
      this.pausedTotal += performance.now() - this.pausedAt
      this.paused = false
      this.$refs.pauseDialog.close()
      this.$refs.pauseButton.focus()
    },
    onVisibility() {
      if (document.hidden) this.pause()
    },
    onKey(event) {
      if (this.paused || event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key === 'Escape' && !this.practice) {
        this.pause()
      } else if (!this.ocean && this.phase === 'answer') {
        const digit = Number(event.key)
        if (/^[1-6]$/.test(event.key) && digit <= this.positions.length) {
          event.preventDefault()
          this.choose(digit - 1)
        }
      }
    },
    finish() {
      if (this.finished) return
      this.finished = true
      clearInterval(this.ticker)
      if (this.practice) {
        this.$emit('end', this.outcome)
        return
      }
      const { success, fail, reactionTimes } = this.stats
      const total = success + fail
      this.$emit('end', {
        timestamp: this.recordedAt, gameType: this.mode || 'bowl-ball', level: this.level,
        duration: this.durationMin, elapsedMs: Math.min(this.sessionMs, this.now()),
        total, success, fail, accuracy: total ? success / total : null, score: this.score,
        avgRt: reactionTimes.length ? reactionTimes.reduce((sum, ms) => sum + ms, 0) / reactionTimes.length : null,
      })
    },
  },
}
</script>
