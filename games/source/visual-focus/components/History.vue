<template>
  <dialog class="dialog wide" ref="dialog" @close="$emit('close')">
    <div class="dialog-heading"><h2>{{ t('history') }}</h2><button class="button secondary small" @click="$refs.dialog.close()">{{ t('close') }}</button></div>
    <p v-if="!records.length">{{ t('empty') }}</p>
    <template v-else>
      <p>{{ t('localHistory') }}</p>
      <details v-for="(record, index) in records" :key="index" class="history-entry">
        <summary><span>{{ identity(record) }}</span><span class="history-score">L{{ record.level }} · {{ t('score') }} {{ record.score }}</span></summary>
        <dl class="metrics">
          <div v-for="metric in metrics(record)" :key="metric[0]">
            <dt>{{ t(metric[0]) }}</dt><dd>{{ metric[1] }}</dd>
          </div>
        </dl>
      </details>
    </template>
  </dialog>
</template>

<script>
import { loadHistory } from '../game.js'
import { recordMetrics } from '../record.js'
import { t } from '../i18n.js'

export default {
  name: 'History',
  props: { lang: String, mode: String },
  data() { return { records: loadHistory().filter(record => record.gameType === this.mode) } },
  mounted() { this.$refs.dialog.showModal() },
  methods: {
    t(key) { return t(this.lang, key) },
    identity(record) {
      const [date, project] = recordMetrics(this.lang, record)
      return project[1] + ' · ' + date[1]
    },
    metrics(record) { return recordMetrics(this.lang, record).slice(1) },
  },
}
</script>
