<template>
  <section class="flow-panel duration-panel">
    <div class="page-heading"><h1>{{ t('chooseDuration') }}</h1></div>
    <label class="start-level">
      <span>{{ t('initialLevel') }}</span>
      <select v-model.number="level">
        <option v-for="item in levels" :key="item" :value="item">L{{ item }}</option>
      </select>
    </label>
    <div class="duration-grid">
      <button v-for="minutes in durations" :key="minutes" class="duration-option" type="button" @click="$emit('start', minutes, level)">
        <strong>{{ minutes }}</strong><span>{{ t('minute') }}</span>
      </button>
    </div>
    <div class="actions flow-actions">
      <button class="button secondary" type="button" @click="$emit('back')">{{ t('back') }}</button>
    </div>
  </section>
</template>

<script>
import { DURATIONS, LEVELS } from '../game.js'
import { t } from '../i18n.js'

export default {
  name: 'DurationSelect',
  props: { lang: String, initialLevel: { type: Number, default: 1 } },
  data() {
    return { durations: DURATIONS, level: this.initialLevel, levels: LEVELS.slice(1).map((_, index) => index + 1) }
  },
  methods: { t(key) { return t(this.lang, key) } },
}
</script>
