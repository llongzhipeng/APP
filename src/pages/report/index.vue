<script setup>
import { computed, ref } from 'vue'
import { onBackPress, onLoad, onUnload } from '@dcloudio/uni-app'
import Brand from '../../components/Brand.vue'
import { getTrainingLanguage } from '../../services/language'
import { normalizeHistory, normalizeReport } from '../../services/reports'
import { englishGameTitles } from '../../services/today-copy'
import { dayKey, getDailyReport, getReportHistory, getSession, isDemoSession, logout } from '../../services/training'

const english = getTrainingLanguage() === 'en'
const labels = english ? {
  history: 'Tablet Training Reports', title: 'Cognitive Rehabilitation Training Report',
  list: ['No.', 'Report Date', 'Training Count', 'Actions'],
  info: ['Name', 'Sex', 'Training Date', 'Outpatient No.', 'Age', 'Phone'],
  columns: ['Training Activity', 'Duration', 'Successes', 'Failures', 'Success Rate', 'Level', 'Score'],
  backHome: 'Back to Today’s Training', backHistory: 'Back to Reports',
  open: 'View Report', today: 'View Today’s Report', refresh: 'Refresh', download: 'Download Report',
  loading: 'Loading reports…', empty: 'No training reports yet', emptyReport: 'No training results for this date',
  failed: 'Could not load the report. Refresh to try again.',
  historyFailed: 'Report history is unavailable. You can still open today’s report.',
  denied: 'This session does not have permission to view reports.',
  unavailable: 'Print or PDF export is unavailable in this environment.',
  results: 'Training Results', minutes: 'min', male: 'Male', female: 'Female', demo: 'Demo User',
  note: 'This report is for clinical reference and should be interpreted with other clinical information.',
} : {
  history: '平板训练报告', title: '认知康复训练报告',
  list: ['序号', '报告时间', '训练数量', '操作'],
  info: ['姓名', '性别', '训练时间', '门诊号', '年龄', '手机号'],
  columns: ['训练项目', '训练时长', '成功次数', '失败次数', '成功率', '难度等级', '分数'],
  backHome: '返回今日训练', backHistory: '返回报告列表',
  open: '查看报告', today: '查看今日报告', refresh: '刷新', download: '下载报告',
  loading: '正在加载报告…', empty: '暂无训练报告', emptyReport: '该日期暂无训练结果',
  failed: '报告详情加载失败，请刷新后重试。',
  historyFailed: '历史报告暂时无法加载，可打开今日报告。', denied: '当前登录会话无权查看报告。',
  unavailable: '当前环境不支持打印或导出 PDF。',
  results: '训练结果', minutes: '分钟', male: '男', female: '女', demo: '演示用户',
  note: '本报告供辅助参考，需结合其他临床资料解读。',
}

const history = ref([])
const selected = ref('')
const report = ref(null)
const busy = ref(false)
const error = ref('')
const historyError = ref('')
const printable = computed(() => Boolean(selected.value && report.value && !busy.value && !error.value))
let session
let requestId = 0
let historyChecked = false

const info = computed(() => {
  const patient = report.value?.patient
  if (!patient) return []
  const gender = String(patient.gender ?? '').trim().toLowerCase()
  const genderLabel = ['male', '男'].includes(gender) ? labels.male : ['female', '女'].includes(gender) ? labels.female : patient.gender
  return [
    isDemoSession(session) ? labels.demo : patient.name, genderLabel, selected.value,
    patient.storeNo, patient.age, patient.phone,
  ]
})

onLoad(() => {
  session = getSession()
  if (!session) {
    logout()
    return
  }
  // #ifdef H5
  window.addEventListener('training-native-back', goBack)
  // #endif
  refresh()
})

onUnload(() => {
  requestId++
  // #ifdef H5
  window.removeEventListener('training-native-back', goBack)
  // #endif
})

onBackPress(({ from }) => {
  if (from === 'navigateBack' || !selected.value) return false
  goBack()
  return true
})

function percent(rate) {
  return rate == null ? '—' : Math.round(rate * 100) + '%'
}

function open(date) {
  selected.value = date
  report.value = null
  uni.pageScrollTo({ scrollTop: 0, duration: 0 })
  refresh()
}

function openToday() {
  open(dayKey())
}

function goBack() {
  if (selected.value) {
    requestId++
    selected.value = ''
    report.value = null
    error.value = ''
    busy.value = false
    if (!historyChecked) refresh()
    return
  }
  uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/today/index' }) })
}

async function refresh() {
  if (!session) return
  const id = ++requestId
  const date = selected.value
  busy.value = true
  if (!date) historyChecked = false
  const requestError = date ? error : historyError
  requestError.value = ''
  try {
    const response = await (date ? getDailyReport(session, date) : getReportHistory(session))
    if (id !== requestId) return
    if (date) report.value = normalizeReport(response, session.patient, date)
    else history.value = normalizeHistory(response)
  } catch (cause) {
    if (id === requestId) {
      if (!date) requestError.value = labels.historyFailed
      else requestError.value = cause.message === 'REPORT_ACCESS_DENIED' ? labels.denied : labels.failed
    }
  } finally {
    if (id === requestId) {
      busy.value = false
      if (!date) historyChecked = true
    }
  }
}

function download() {
  if (!printable.value) return
  // #ifdef H5
  if (window.location.origin === 'https://appassets.androidplatform.net') {
    window.location.assign('/__print-report')
  } else {
    window.print()
  }
  return
  // #endif
  // #ifndef H5
  uni.showToast({ title: labels.unavailable, icon: 'none' })
  // #endif
}
</script>

<template>
  <view class="report-page" :class="{ 'detail-page': selected }">
    <view class="report-toolbar">
      <button class="secondary" @click="goBack">{{ selected ? labels.backHistory : labels.backHome }}</button>
      <button v-if="!selected || !printable" class="secondary" :disabled="busy" @click="refresh">{{ labels.refresh }}</button>
      <button v-if="!selected" class="primary" @click="openToday">{{ labels.today }}</button>
    </view>

    <view v-if="!selected" class="sheet history">
      <view class="history-title" role="heading" aria-level="1">{{ labels.history }}</view>
      <view v-if="busy || historyError || !history.length" class="state" role="status">
        {{ busy ? labels.loading : historyError || labels.empty }}
      </view>
      <view v-else role="table" :aria-label="labels.history">
        <view class="history-row table-head" role="row">
          <text v-for="label in labels.list" :key="label" role="columnheader">{{ label }}</text>
        </view>
        <view v-for="(item, index) in history" :key="index" class="history-row" role="row">
          <text role="cell">{{ index + 1 }}</text>
          <text role="cell">{{ item.date }}</text>
          <text role="cell">{{ item.count ?? '—' }}</text>
          <view role="cell"><button class="report-link" @click="open(item.date)">{{ labels.open }}</button></view>
        </view>
      </view>
    </view>

    <view v-else-if="!printable" class="sheet state" role="status">{{ error || labels.loading }}</view>
    <template v-else>
      <view class="sheet report-detail">
        <Brand compact />
        <view class="report-titles">
          <text v-if="report.hospitalName" class="hospital">{{ report.hospitalName }}</text>
          <text class="report-heading" role="heading" aria-level="1">{{ labels.title }}</text>
        </view>
        <view class="patient-grid">
          <view v-for="(label, index) in labels.info" :key="label">
            <text class="patient-label">{{ label }}</text>
            <text>{{ info[index] === '' ? '—' : (info[index] ?? '—') }}</text>
          </view>
        </view>
        <view class="subheading" role="heading" aria-level="2">{{ labels.results }}</view>
        <view v-if="!report.rows.length" class="state" role="status">{{ labels.emptyReport }}</view>
        <view v-else class="table-scroll">
          <view class="results-table" role="table" :aria-label="labels.results">
            <view class="result-row table-head" role="row">
              <text v-for="label in labels.columns" :key="label" role="columnheader">{{ label }}</text>
            </view>
            <view v-for="(row, index) in report.rows" :key="index" class="result-row" role="row">
              <text role="cell">{{ (english && englishGameTitles[row.key]) || row.title || '—' }}</text>
              <text role="cell">{{ row.duration == null ? '—' : row.duration + ' ' + labels.minutes }}</text>
              <text role="cell">{{ row.success ?? '—' }}</text>
              <text role="cell">{{ row.fail ?? '—' }}</text>
              <text role="cell">{{ percent(row.rate) }}</text>
              <text role="cell">{{ row.difficulty ?? '—' }}</text>
              <text role="cell">{{ row.score ?? '—' }}</text>
            </view>
          </view>
        </view>
        <text class="report-note">{{ labels.note }}</text>
      </view>
      <view class="report-actions">
        <button class="primary" @click="download">{{ labels.download }}</button>
        <button class="secondary" @click="refresh">{{ labels.refresh }}</button>
      </view>
    </template>
  </view>
</template>

<style scoped>
.report-page { min-height: 100vh; padding: 20px max(14px, calc((100% - 1200px) / 2)); background: #f1f5fc; color: #182a49; }
.detail-page { padding-inline: max(14px, calc((100% - 880px) / 2)); }
.report-toolbar, .report-actions { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.report-actions { margin-top: 16px; }
.report-toolbar button, .report-actions button { min-height: 44px; margin: 0; font-size: 15px; }
.sheet { border: 1px solid #dbe5f6; border-radius: 10px; background: white; }
.history { padding: 18px 22px; }
.history-title { margin-bottom: 20px; font-size: 22px; font-weight: 750; }
.history-row { display: grid; grid-template-columns: .5fr 1.6fr 1fr 1.1fr; align-items: center; border-bottom: 1px solid #e3ebf8; }
.history-row > * { padding: 12px 9px; }
.history-row > uni-view { padding: 2px 0; }
.table-head { background: #d6e3fc; color: #243958; font-weight: 700; }
.report-link { margin: 0; padding: 6px 9px; min-height: 44px; text-align: left; color: #254db6; background: transparent; font-size: 15px; font-weight: 700; line-height: 1.35; }
.state { padding: 28px 16px; text-align: center; color: #485d7e; }
.report-detail { padding: 22px 26px; }
.report-titles { display: flex; align-items: center; flex-direction: column; gap: 5px; margin: 4px 0 18px; text-align: center; }
.hospital { font-size: 23px; font-weight: 750; }
.report-heading { font-size: 22px; font-weight: 800; }
.patient-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 16px; border: 1px solid #6d7e99; padding: 13px; font-size: 15px; overflow-wrap: anywhere; }
.patient-label { font-weight: 700; margin-right: 8px; }
.subheading { margin: 16px 0 10px; font-size: 17px; font-weight: 750; }
.table-scroll { overflow-x: auto; }
.results-table { min-width: 535px; border-top: 1px solid #dce5f3; border-left: 1px solid #dce5f3; }
.result-row { display: grid; grid-template-columns: minmax(110px, 2.3fr) repeat(6, minmax(62px, 1fr)); background: #f8faff; }
.result-row.table-head { background: #d6e3fc; }
.result-row > * { padding: 10px 7px; border-right: 1px solid #dce5f3; border-bottom: 1px solid #dce5f3; font-size: 14px; overflow-wrap: anywhere; }
.report-note { display: block; margin-top: 12px; color: #485d7e; font-size: 13px; line-height: 1.5; }
@media (max-width: 620px) {
  .report-detail, .history { padding: 15px 12px; }
  .patient-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .history-row > * { padding-inline: 5px; }
  .report-link { padding-inline: 5px; }
}
@media print {
  .report-page { background: white; min-height: 0; padding: 0; }
  .report-toolbar, .report-actions { display: none; }
  .sheet { border: 0; padding: 0; }
  .results-table { min-width: 0; }
  .table-scroll { overflow: visible; }
  .result-row, .patient-grid { break-inside: avoid; }
  .result-row { grid-template-columns: minmax(80px, 2fr) repeat(6, minmax(0, 1fr)); }
  .table-head, .result-row { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
</style>
