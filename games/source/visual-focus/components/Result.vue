<template>
  <section class="flow-panel result-panel">
    <div class="page-heading"><h1>{{ t('result') }}</h1></div>
    <div class="result-score"><strong>{{ result.score }}</strong><span>{{ t('score') }}</span></div>
    <dl class="metrics">
      <div v-for="metric in metrics" :key="metric[0]">
        <dt>{{ t(metric[0]) }}</dt><dd>{{ metric[1] }}</dd>
      </div>
    </dl>
    <p v-if="!saved" class="save-error">{{ t('saveError') }}</p>
    <div class="actions flow-actions">
      <button v-if="!embedded" class="button primary" type="button" @click="$emit('replay')">{{ t('replay') }}</button>
      <button class="button secondary" type="button" @click="$emit('home')">{{ t(embedded ? 'returnTraining' : 'home') }}</button>
    </div>
  </section>
</template>

<script>
import { t } from '../i18n.js'
import { recordMetrics } from '../record.js'

export default {
  name: 'Result',
  props: { lang: String, result: Object, saved: Boolean, embedded: Boolean },
  computed: { metrics() { return recordMetrics(this.lang, this.result) } },
  methods: { t(key) { return t(this.lang, key) } },
}
</script>
