<template>
  <section class="flow-panel tutorial-panel" :data-training-clip="clip">
    <header v-if="!running" class="tutorial-bar">
      <div class="tutorial-instructions">
        <h1>{{ t('tutorial') }}</h1>
        <p v-if="!outcome">{{ t(ocean ? 'oceanTutorial' : 'tutorialIntro') }}</p>
      </div>
      <slot name="navigation" />
    </header>
    <Game v-if="running" :lang="lang" :mode="mode" practice @end="endPractice">
      <template #navigation><slot name="navigation" /></template>
    </Game>
    <OceanBoard v-else-if="ocean" :lang="lang" :creatures="creatures" :sequence="sequence" />
    <Board v-else :lang="lang" :positions="[0, 1]" :targets="[0]" visible />
    <p v-if="outcome" class="practice-outcome" :class="outcome === 'correct' ? 'good-text' : 'bad-text'">{{ t(outcome) }}</p>
    <div class="actions flow-actions">
      <button v-if="!running" class="button" :class="outcome ? 'secondary' : 'primary'" type="button" @click="startPractice">
        {{ t(outcome ? 'tryAgain' : 'practice') }}
      </button>
      <button v-if="!running" class="button secondary" type="button" @click="replayInstructions">{{ t('listen') }}</button>
      <button class="button" :class="outcome ? 'primary' : 'secondary'" type="button" @click="$emit('done')">
        {{ t(embedded ? (outcome ? 'start' : 'skipAndStart') : (outcome ? 'continue' : 'skip')) }}
      </button>
    </div>
  </section>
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
  computed: { ocean() { return this.mode === OCEAN_TYPE } },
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
