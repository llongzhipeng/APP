<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getTrainingLanguage } from '../../services/language'
import { defaultApiBaseUrl, getApiBaseUrl, getSession, isDemoSession, saveApiBaseUrl } from '../../services/training'

const copy = getTrainingLanguage() === 'en' ? {
  title: 'Server Settings', back: 'Back', address: 'API base URL',
  instructions: 'Enter the full HTTPS address, including the service path if there is one.',
  default: 'Default server', save: 'Save', reset: 'Restore Default',
  saved: 'Server address saved',
  invalid: 'Enter a valid HTTPS address without credentials, a query, or a fragment.',
  failed: 'Could not save the server address.',
} : {
  title: '服务器设置', back: '返回', address: 'API 地址',
  instructions: '请输入完整的 HTTPS 地址。如果后台有服务路径，也要一并填写。',
  default: '默认服务器', save: '保存', reset: '恢复默认',
  saved: '服务器地址已保存',
  invalid: '请输入有效的 HTTPS 地址，地址中不要包含账号、密码、查询参数或片段。',
  failed: '服务器地址保存失败',
}

const address = ref('')
const error = ref('')
const visible = ref(false)

onLoad(() => {
  const session = getSession()
  if (!isDemoSession(session)) {
    uni.reLaunch({ url: session ? '/pages/today/index' : '/pages/login/index' })
    return
  }
  address.value = getApiBaseUrl()
  visible.value = true
})

function back() {
  uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/today/index' }) })
}

function save(value) {
  error.value = ''
  try {
    address.value = saveApiBaseUrl(value)
    uni.showToast({ title: copy.saved, icon: 'none' })
    back()
  } catch (cause) {
    error.value = cause.message === 'INVALID_API_URL' ? copy.invalid : copy.failed
  }
}
</script>

<template>
  <view v-if="visible" class="settings">
    <view class="settings-heading">
      <text class="settings-title">{{ copy.title }}</text>
      <button class="secondary" @click="back">{{ copy.back }}</button>
    </view>
    <view class="settings-card">
      <text class="label">{{ copy.address }}</text>
      <input v-model="address" class="server-input" :aria-label="copy.address"
        :placeholder="defaultApiBaseUrl" maxlength="512" confirm-type="done"
        @input="error = ''" @confirm="save(address)" />
      <text class="help">{{ copy.instructions }}</text>
      <text class="help">{{ copy.default }} · {{ defaultApiBaseUrl }}</text>
      <text v-if="error" class="error" role="alert">{{ error }}</text>
      <view class="settings-actions">
        <button class="primary" @click="save(address)">{{ copy.save }}</button>
        <button class="secondary" @click="save(null)">{{ copy.reset }}</button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.settings { width: calc(100% - 32px); max-width: 650px; margin: 0 auto; padding: 24px 0; color: #233b75; }
.settings-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
.settings-title { font-size: 26px; font-weight: 750; }
.settings-card { display: grid; gap: 10px; padding: 18px; background: #fff; border: 1px solid #dce5f2; border-radius: 13px; }
.label { font-weight: 700; }
.server-input { min-height: 48px; padding: 0 12px; border: 1px solid #c6dbe6; border-radius: 8px; font-size: 16px; }
.help { color: #536686; font-size: 14px; overflow-wrap: anywhere; }
.settings-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 6px; }
.settings button { margin: 0; min-height: 44px; }
</style>
