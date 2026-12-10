<template>
  <div id="app" class="site-shell" :class="['scene-' + scene, { 'mode-ocean': mode === 'ocean' }]">
    <header v-if="scene !== 'tutorial' && scene !== 'game'" class="topbar">
      <div class="topbar-inner">
        <div class="brand"><span class="brand-mark" aria-hidden="true"><i></i></span>{{ t('brand') }}</div>
        <nav class="nav">
          <button v-if="scene === 'home' || scene === 'result'" class="button quiet small" type="button" @click="overlay = 'history'">{{ t('history') }}</button>
          <button class="button secondary language small" type="button" @click="toggleLang">{{ t('language') }}</button>
          <button v-if="scene === 'duration'" class="button secondary small" type="button" @click="goHome">{{ t(embedded ? 'returnTraining' : 'home') }}</button>
        </nav>
      </div>
    </header>
    <main class="main-shell">
      <Home v-if="scene === 'home'" :lang="lang" :mode="mode" @start="showTutorial" @rules="overlay = 'rules'" />
      <Tutorial v-else-if="scene === 'tutorial'" ref="tutorial" :lang="lang" :mode="mode" :clip="clip" :embedded="startsScheduledTraining" @done="onTutorialDone" @close="goHome">
        <template #navigation>
          <nav class="nav tutorial-nav">
            <button class="button secondary language small" type="button" @click="toggleLang">{{ t('language') }}</button>
            <button class="button secondary small" type="button" @click="goHome">{{ t(embedded ? 'returnTraining' : 'home') }}</button>
          </nav>
        </template>
      </Tutorial>
      <DurationSelect v-else-if="scene === 'duration'" :lang="lang" :initial-level="initialLevel" @back="showTutorial" @start="startGame" />
      <Game v-else-if="scene === 'game'" :lang="lang" :mode="mode" :duration-min="durationMin" :initial-level="initialLevel" @end="endGame" />
      <Result v-else :lang="lang" :result="lastResult" :saved="saved" :embedded="embedded" @home="goHome" @replay="scene = 'duration'" />
    </main>
    <Rules v-if="overlay === 'rules'" :lang="lang" :mode="mode" @close="overlay = null" />
    <History v-if="overlay === 'history'" :lang="lang" :mode="mode" @close="overlay = null" />
  </div>
</template>

<script>
import Home from './components/Home.vue'
import Tutorial from './components/Tutorial.vue'
import DurationSelect from './components/DurationSelect.vue'
import Game from './components/Game.vue'
import Result from './components/Result.vue'
import Rules from './components/Rules.vue'
import History from './components/History.vue'
import { saveHistoryEntry } from './game.js'
import { OCEAN_TYPE } from './ocean.js'
import { t } from './i18n.js'
import { applyBatchTutorialEntry, afterBatchTutorial, isActiveBatchGame } from '@/utils/pbGameBatchEntry'
import { submitPbGameEndRecord, msToPbGameSeconds } from '@/views/game/utils/pbGameAppHelper'
import { openTutorialNarration, endTutorialNarration, replayInstructions } from '@/audio/cues.js'
import { leave, usesOriginalGameFlow } from '@/session.js'

export default {
  name: 'FocusActivity',
  components: { Home, Tutorial, DurationSelect, Game, Result, Rules, History },
  props: {
    mode: String,
    gameType: String,
  },
  data() {
    return { lang: 'zh', scene: 'home', overlay: null, initialLevel: 1, durationMin: 3, lastResult: null, saved: true }
  },
  computed: {
    embedded() { return isActiveBatchGame(this.gameType) },
    startsScheduledTraining() { return this.embedded && !usesOriginalGameFlow },
    clip() { return this.mode === OCEAN_TYPE ? 'newG54' : 'newG53' },
  },
  mounted() {
    this.updateTitle()
    applyBatchTutorialEntry(this.gameType, {
      setDuration: seconds => { this.durationMin = seconds / 60 },
      setStartDifficulty: level => { this.initialLevel = level },
      openTutorial: () => { this.scene = 'tutorial' },
    })
  },
  methods: {
    t(key) { return t(this.lang, key) },
    toggleLang() {
      this.lang = this.lang === 'zh' ? 'en' : 'zh'
      document.documentElement.lang = this.lang === 'zh' ? 'zh-CN' : 'en'
      this.updateTitle()
      if (this.scene === 'tutorial' && !this.$refs.tutorial?.running) replayInstructions()
    },
    updateTitle() {
      document.title = this.t(this.mode === OCEAN_TYPE ? 'oceanTitle' : 'title')
    },
    showTutorial() {
      this.scene = 'tutorial'
      openTutorialNarration()
    },
    onTutorialDone() {
      if (afterBatchTutorial(this.gameType, (seconds, level) => this.startGame(seconds / 60, level))) return
      endTutorialNarration()
      this.scene = 'duration'
    },
    goHome() {
      endTutorialNarration()
      if (this.embedded) leave()
      else this.scene = 'home'
    },
    startGame(minutes, level) {
      this.initialLevel = level
      this.durationMin = minutes
      this.scene = 'game'
    },
    endGame(result) {
      this.lastResult = result
      this.saved = saveHistoryEntry(result)
      submitPbGameEndRecord(null, this.gameType, {
        avgTime: msToPbGameSeconds(result.avgRt),
        score: result.score,
        successCount: result.success,
        failCount: result.fail,
        trainDuration: Math.round(this.durationMin * 60),
        difficultyLevel: result.level,
      })
      this.scene = 'result'
    },
  },
}
</script>

<style src="./style.css"></style>
