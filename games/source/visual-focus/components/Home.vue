<template>
  <section class="activities">
    <div class="home-layout">
    <div class="home-copy">
      <p class="eyebrow objective"><span class="focus-dot"></span>{{ t(ocean ? 'oceanObjective' : 'objective') }}</p>
      <h1>{{ t(ocean ? 'oceanTitle' : 'title') }}</h1>
      <p class="home-intro">{{ t(ocean ? 'oceanIntro' : 'intro') }}</p>
      <div class="actions">
        <button class="button primary" type="button" @click="$emit('start')">{{ t('start') }}</button>
        <button class="button secondary" type="button" @click="$emit('rules')">{{ t('rules') }}</button>
      </div>
    </div>
    <OceanBoard v-if="ocean" :lang="lang" :creatures="creatures" preview />
    <Board v-else :lang="lang" :positions="[0, 1, 2]" :targets="[1]" visible preview />
    </div>
  </section>
</template>

<script>
import Board from './Board.vue'
import OceanBoard from './OceanBoard.vue'
import { OCEAN_TYPE, SPECIES } from '../ocean.js'
import { t } from '../i18n.js'

export default {
  name: 'Home',
  components: { Board, OceanBoard },
  props: { lang: String, mode: String },
  data() {
    return {
      creatures: [SPECIES[3], SPECIES[1], SPECIES[5], SPECIES[8], SPECIES[6], SPECIES[13]],
    }
  },
  computed: { ocean() { return this.mode === OCEAN_TYPE } },
  methods: { t(key) { return t(this.lang, key) } },
}
</script>
