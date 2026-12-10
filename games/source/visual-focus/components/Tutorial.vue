<template>
  <dialog
    ref="dialog"
    class="tutorial-panel"
    :data-training-clip="clip"
    aria-labelledby="tutorial-title"
    aria-describedby="tutorial-description"
    @cancel.prevent="$emit('close')"
  >
    <header class="tutorial-header">
      <h1 id="tutorial-title">{{ t('tutorial') }}</h1>
      <slot name="navigation" />
    </header>
    <div class="tutorial-body">
      <Game v-if="running" :lang="lang" :mode="mode" practice @end="endPractice" />
      <OceanBoard v-else-if="ocean" :lang="lang" :creatures="creatures" :sequence="sequence" />
      <Board v-else :lang="lang" :positions="[0, 1]" :targets="[0]" visible />
      <p
        id="tutorial-description"
        class="tutorial-description"
        :class="{ 'practice-outcome': outcome && !running, 'good-text': outcome === 'correct' && !running, 'bad-text': outcome && outcome !== 'correct' && !running }"
        aria-live="polite"
      >
        {{ t(outcome && !running ? outcome : (ocean ? 'oceanTutorial' : 'tutorialIntro')) }}
      </p>
    </div>
    <footer class="tutorial-actions">
      <button class="button small tutorial-skip" :class="outcome && !running ? 'primary' : 'secondary'"
        type="button" @click="$emit('done')">{{ doneLabel }}</button>
      <button v-if="!running" class="button secondary small" type="button" @click="replayInstructions">{{ t('listen') }}</button>
      <button v-if="!running" class="button primary small" type="button" @click="startPractice">
        {{ t(outcome ? 'tryAgain' : 'practice') }}
      </button>
    </footer>
  </dialog>
</template>

<script>
import Board from './Board.vue'
import Game from './Game.vue'
import OceanBoard from './OceanBoard.vue'
import { OCEAN_TYPE, SPECIES } from '../ocean.js'
import { t } from '../i18n.js'
import { endTutorialNarration, replayInstructions } from '@/audio/cues.js'

export default {
  name: 'Tutorial',
  components: { Board, Game, OceanBoard },
  props: { lang: String, mode: String, clip: String, embedded: Boolean },
  data() {
    const creatures = [SPECIES[3], SPECIES[5], SPECIES[8], SPECIES[6]]
    return { running: false, outcome: '', creatures, sequence: [creatures[2], creatures[0]] }
  },
  computed: {
    ocean() { return this.mode === OCEAN_TYPE },
    doneLabel() {
      const completed = this.outcome && !this.running
      if (this.embedded) return this.t(completed ? 'start' : 'skipAndStart')
      return this.t(completed ? 'continue' : 'skip')
    },
  },
  mounted() { this.$refs.dialog.showModal() },
  methods: {
    t(key) { return t(this.lang, key) },
    replayInstructions,
    startPractice() {
      endTutorialNarration()
      this.running = true
    },
    endPractice(outcome) {
      this.running = false
      this.outcome = outcome
    },
  },
}
</script>
