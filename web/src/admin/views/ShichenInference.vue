<template>
  <div class="shichen-page">
    <header class="mobile-create-topbar">
      <button type="button" class="mobile-create-topbar__back" @click="goBack">‹</button>
      <span>时辰反推</span>
      <div class="mobile-create-topbar__spacer"></div>
    </header>

    <section class="shichen-hero">
      <h1>时辰反推</h1>
      <p>通过人生重大事件，反推最可能的出生时辰。事件越多，结果越准确。</p>
    </section>

    <section v-if="birthInfo" class="shichen-birth-card">
      <div class="shichen-birth-card__title">
        <span class="shichen-birth-card__bar"></span>
        <strong>出生信息</strong>
      </div>
      <div class="shichen-birth-info">
        <span>{{ birthInfo.name || '未命名' }}</span>
        <span class="shichen-birth-info__dot">·</span>
        <span>{{ birthInfo.gender }}</span>
        <span class="shichen-birth-info__dot">·</span>
        <span>{{ birthInfo.year }}年{{ birthInfo.month }}月{{ birthInfo.day }}日</span>
      </div>
    </section>

    <section v-if="!result" class="shichen-form-card">
      <div class="shichen-form-card__title">
        <span class="shichen-form-card__bar"></span>
        <strong>人生事件</strong>
      </div>

      <p class="shichen-desc">请回忆您人生中的重要事件，建议至少提供 3 个以上以提高准确度。</p>

      <div v-if="events.length" class="shichen-events">
        <div v-for="(evt, idx) in events" :key="idx" class="shichen-event-item">
          <span class="shichen-event-year">{{ evt.year }}年</span>
          <span class="shichen-event-desc">{{ evt.description }}</span>
          <button type="button" class="shichen-event-remove" @click="removeEvent(idx)">×</button>
        </div>
      </div>

      <div class="shichen-add">
        <el-input-number v-model="newEvent.year" :min="1900" :max="2100" :step="1" size="default" style="width:120px" />
        <el-input v-model="newEvent.description" placeholder="事件描述（如：换工作、结婚）" @keyup.enter="addEvent" style="flex:1" />
        <el-button type="button" @click="addEvent" :disabled="!newEvent.description">添加</el-button>
      </div>

      <button v-if="!loading" type="button" class="shichen-submit" :disabled="!events.length" @click="submitInfer">
        <span>◔</span>
        开始反推
      </button>

      <div v-else class="shichen-thinking">
        <div class="shichen-thinking__header">
          <div class="shichen-thinking__spinner"></div>
          <span class="shichen-thinking__elapsed">已用时 {{ elapsedText }}</span>
        </div>
        <div class="shichen-thinking__bar">
          <div class="shichen-thinking__bar-fill"></div>
        </div>
        <p class="shichen-thinking__stage">AI 正在逐个推算 12 个时辰的命盘，与您提供的事件逐一比对…</p>
        <p class="shichen-thinking__hint">预计需要 1~3 分钟，请耐心等待</p>
      </div>
    </section>

    <section v-else class="shichen-result-card">
      <div class="shichen-result-card__title">
        <span class="shichen-result-card__bar"></span>
        <strong>推断结果</strong>
      </div>

      <p class="shichen-result-desc">根据您提供的 {{ events.length }} 个事件，最可能的时辰是：</p>

      <div v-for="(c, idx) in result.candidates" :key="idx" class="shichen-candidate" :class="{ 'shichen-candidate--top': idx === 0 }">
        <div class="shichen-candidate__header">
          <span class="shichen-candidate__name">{{ c.shichen }}（{{ c.timeRange }}）</span>
          <span class="shichen-candidate__score">匹配度 {{ c.score }}%</span>
        </div>
        <div class="shichen-candidate__bar">
          <div class="shichen-candidate__bar-fill" :style="{ width: c.score + '%' }"></div>
        </div>
        <p class="shichen-candidate__reason">{{ c.reason }}</p>
        <button v-if="idx === 0" type="button" class="shichen-candidate__use" @click="selectShichen(c.shichenIdx)">
          使用此时辰排盘
        </button>
      </div>

      <p v-if="result.analysis" class="shichen-analysis">{{ result.analysis }}</p>

      <button type="button" class="shichen-retry" @click="resetResult">重新反推</button>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { inferShichen } from '../../api'

const SHICHEN_BIRTH_KEY = 'shichen-infer-birth-info'
const SHICHEN_RESULT_KEY = 'shichen-infer-result-hour'

const router = useRouter()
const loading = ref(false)
const result = ref(null)
const events = ref([])
const newEvent = ref({ year: new Date().getFullYear(), description: '' })
const birthInfo = ref(null)

const elapsed = ref(0)
let elapsedTimer = null

const elapsedText = computed(() => {
  const m = Math.floor(elapsed.value / 60)
  const s = elapsed.value % 60
  return m > 0 ? `${m}分${s}秒` : `${s}秒`
})

const startTimers = () => {
  elapsed.value = 0
  elapsedTimer = setInterval(() => { elapsed.value++ }, 1000)
}

const stopTimers = () => {
  clearInterval(elapsedTimer)
  elapsedTimer = null
}

onUnmounted(() => { stopTimers() })

onMounted(() => {
  try {
    const raw = sessionStorage.getItem(SHICHEN_BIRTH_KEY)
    if (raw) {
      birthInfo.value = JSON.parse(raw)
    }
  } catch {}
  if (!birthInfo.value) {
    ElMessage.warning('缺少出生信息，请返回重新填写')
  }
})

const addEvent = () => {
  if (!newEvent.value.description) return
  events.value.push({ ...newEvent.value })
  newEvent.value = { year: new Date().getFullYear(), description: '' }
}

const removeEvent = (idx) => {
  events.value.splice(idx, 1)
}

const submitInfer = async () => {
  if (!events.value.length) {
    ElMessage.warning('请至少添加一个历史事件')
    return
  }
  if (!birthInfo.value) {
    ElMessage.warning('缺少出生信息')
    return
  }
  loading.value = true
  startTimers()
  try {
    const res = await inferShichen({
      name: birthInfo.value.name,
      gender: birthInfo.value.gender,
      birthType: birthInfo.value.birthType || 'solar',
      year: birthInfo.value.year,
      month: birthInfo.value.month,
      day: birthInfo.value.day,
      events: events.value,
    })
    if (res.code === 200) {
      result.value = res.data
    } else {
      ElMessage.error(res.msg || '反推失败')
    }
  } catch (e) {
    const msg = e?.response?.data?.msg || e?.message || '反推请求失败'
    ElMessage.error(msg)
  } finally {
    stopTimers()
    loading.value = false
  }
}

const selectShichen = (shichenIdx) => {
  sessionStorage.setItem(SHICHEN_RESULT_KEY, String(shichenIdx))
  router.push('/admin/bazi')
}

const resetResult = () => {
  result.value = null
}

const goBack = () => {
  router.push('/admin/bazi')
}
</script>

<style scoped>
.shichen-page {
  padding-bottom: 40px;
  color: #1c1917;
}

.mobile-create-topbar {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  height: 48px;
  margin-bottom: 18px;
}

.mobile-create-topbar span {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1c1917;
}

.mobile-create-topbar__back,
.mobile-create-topbar__spacer {
  width: 40px;
  height: 40px;
}

.mobile-create-topbar__back {
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #78716c;
  font-size: 28px;
  line-height: 1;
}

.shichen-hero {
  margin-bottom: 22px;
}

.shichen-hero h1 {
  margin: 0;
  font-size: 26px;
  line-height: 1.15;
  font-weight: 700;
  color: #1c1917;
}

.shichen-hero p {
  margin: 12px 0 0;
  max-width: 320px;
  font-size: 15px;
  line-height: 1.75;
  color: #78716c;
}

.shichen-birth-card,
.shichen-form-card,
.shichen-result-card {
  padding: 22px 18px 20px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  margin-bottom: 16px;
}

.shichen-birth-card__title,
.shichen-form-card__title,
.shichen-result-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  color: #1c1917;
  font-size: 18px;
}

.shichen-birth-card__bar,
.shichen-form-card__bar {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}

.shichen-result-card__bar {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #16a34a 0%, #15803d 100%);
}

.shichen-birth-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  color: #57534e;
  flex-wrap: wrap;
}

.shichen-birth-info__dot {
  color: #d6d3d1;
}

.shichen-desc {
  font-size: 14px;
  color: #57534e;
  line-height: 1.6;
  margin: 0 0 16px;
}

.shichen-events {
  margin-bottom: 14px;
}

.shichen-event-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 6px;
  border-radius: 10px;
  background: #fffbf5;
  border: 1px solid #f0e6d6;
}

.shichen-event-year {
  font-size: 14px;
  font-weight: 600;
  color: #b45309;
  white-space: nowrap;
}

.shichen-event-desc {
  flex: 1;
  font-size: 14px;
  color: #1c1917;
}

.shichen-event-remove {
  border: none;
  background: transparent;
  color: #a8a29e;
  font-size: 18px;
  cursor: pointer;
  padding: 0 4px;
}

.shichen-event-remove:hover {
  color: #dc2626;
}

.shichen-add {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 18px;
}

.shichen-submit {
  width: 100%;
  height: 56px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-shadow: 0 8px 20px rgba(180, 83, 9, 0.2);
  transition: all 0.2s ease;
  cursor: pointer;
}

.shichen-submit:active {
  transform: scale(0.98);
}

.shichen-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.shichen-thinking {
  padding: 20px;
  border-radius: 16px;
  background: #fffbf5;
  border: 1px solid #f0e6d6;
}

.shichen-thinking__header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.shichen-thinking__spinner {
  width: 20px;
  height: 20px;
  border: 2.5px solid #e7e0d6;
  border-top-color: #d97706;
  border-radius: 50%;
  animation: shichen-spin 0.8s linear infinite;
}

@keyframes shichen-spin {
  to { transform: rotate(360deg); }
}

.shichen-thinking__elapsed {
  font-size: 15px;
  font-weight: 600;
  color: #b45309;
}

.shichen-thinking__bar {
  height: 4px;
  border-radius: 2px;
  background: #f0e6d6;
  overflow: hidden;
  margin-bottom: 14px;
}

.shichen-thinking__bar-fill {
  height: 100%;
  border-radius: 2px;
  background: linear-gradient(90deg, #d97706, #f59e0b, #d97706);
  background-size: 200% 100%;
  animation: shichen-bar-move 2s linear infinite;
  width: 100%;
}

@keyframes shichen-bar-move {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.shichen-thinking__stage {
  font-size: 14px;
  color: #78716c;
  margin: 0;
  line-height: 1.5;
}

.shichen-thinking__hint {
  font-size: 12px;
  color: #a8a29e;
  margin: 8px 0 0;
}

.shichen-result-desc {
  font-size: 14px;
  color: #57534e;
  line-height: 1.6;
  margin: 0 0 16px;
}

.shichen-candidate {
  padding: 16px;
  margin-bottom: 12px;
  border-radius: 12px;
  border: 1px solid #e7e0d6;
  background: #fff;
}

.shichen-candidate--top {
  border-color: #d97706;
  background: rgba(217, 119, 6, 0.04);
}

.shichen-candidate__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.shichen-candidate__name {
  font-size: 16px;
  font-weight: 700;
  color: #1c1917;
}

.shichen-candidate__score {
  font-size: 14px;
  font-weight: 600;
  color: #b45309;
}

.shichen-candidate__bar {
  height: 6px;
  border-radius: 3px;
  background: #f0e6d6;
  margin-bottom: 8px;
}

.shichen-candidate__bar-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, #d97706, #b45309);
  transition: width 0.3s;
}

.shichen-candidate__reason {
  font-size: 13px;
  color: #57534e;
  line-height: 1.6;
  margin: 0;
}

.shichen-candidate__use {
  margin-top: 10px;
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #d97706, #b45309);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s;
}

.shichen-candidate__use:active {
  opacity: 0.8;
}

.shichen-analysis {
  font-size: 13px;
  color: #78716c;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0e6d6;
  line-height: 1.6;
}

.shichen-retry {
  width: 100%;
  height: 48px;
  margin-top: 16px;
  border: 1px solid #e7e0d6;
  border-radius: 14px;
  background: #fffbf5;
  color: #78716c;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.shichen-retry:active {
  opacity: 0.8;
}

.shichen-page :deep(.el-input__wrapper),
.shichen-page :deep(.el-select__wrapper) {
  min-height: 44px;
  border-radius: 10px;
  background: #fffbf5;
  box-shadow: 0 0 0 1px #e7e0d6 inset !important;
}

.shichen-page :deep(.el-input__inner),
.shichen-page :deep(.el-select__placeholder),
.shichen-page :deep(.el-select__selected-item) {
  color: #1c1917;
  font-size: 14px;
}
</style>
