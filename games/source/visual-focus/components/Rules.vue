<template>
  <dialog class="dialog wide" ref="dialog" @close="$emit('close')">
    <div class="dialog-heading"><h2>{{ t('rules') }}</h2><button class="button secondary small" @click="$refs.dialog.close()">{{ t('close') }}</button></div>
    <ul class="rules-list">
      <li v-for="rule in rules" :key="rule">{{ t(rule) }}</li>
    </ul>
    <div class="table-scroll">
      <table class="rules-table">
        <thead><tr><th v-for="heading in headings" :key="heading" scope="col">{{ t(heading) }}</th></tr></thead>
        <tbody>
          <tr v-for="(item, index) in levels" :key="index">
            <th scope="row">L{{ index + 1 }}</th>
            <td v-for="(value, column) in item" :key="column">{{ value }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="ocean" class="asset-credits">
      <a href="https://github.com/jdecked/twemoji/tree/v16.0.1" target="_blank" rel="noopener">{{ t('artCredits') }}</a>
      · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>
    </p>
  </dialog>
</template>

<script>
import { LEVELS } from '../game.js'
import { OCEAN_TYPE, OCEAN_LEVELS } from '../ocean.js'
import { t } from '../i18n.js'

export default {
  name: 'Rules',
  props: { lang: String, mode: String },
  computed: {
    ocean() { return this.mode === OCEAN_TYPE },
    levels() {
      return LEVELS.slice(1).map((item, index) => {
        const oceanLevel = OCEAN_LEVELS[index + 1]
        return this.ocean
          ? [oceanLevel.count, oceanLevel.length, item.factor]
          : [item.bowls, item.balls, this.t(item.speed), item.factor]
      })
    },
    rules() {
      return [...(this.ocean ? ['oceanRule', 'oceanRuleTime'] : ['ruleWatch', 'ruleAnswer']), 'ruleAdapt', 'ruleScore']
    },
    headings() {
      return ['level', ...(this.ocean ? ['oceanCount', 'sequenceLength'] : ['bowls', 'balls', 'speed']), 'factor']
    },
  },
  mounted() { this.$refs.dialog.showModal() },
  methods: { t(key) { return t(this.lang, key) } },
}
</script>
