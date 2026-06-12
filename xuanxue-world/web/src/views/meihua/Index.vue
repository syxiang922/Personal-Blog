<template>
  <div class="meihua-page" v-loading="loading">
    <section class="meihua-shell">
      <section class="meihua-hero">
        <div class="meihua-hero__main">
          <div class="meihua-hero__icon">梅</div>
          <div class="meihua-hero__copy">
            <span class="eyebrow">MEIHUA YISHU</span>
            <h1>梅花易数卦卷</h1>
            <p>探寻命运的轨迹，聆听梅花的启示。先问一事，再看卦象与判词，续问也只沿本卦展开。</p>
          </div>
        </div>

        <div class="meihua-hero__switch">
          <button
            type="button"
            :class="['mode-btn', { 'mode-btn--active': displayMode === 'standard' }]"
            @click="displayMode = 'standard'"
          >
            标准版
          </button>
          <button
            type="button"
            :class="['mode-btn', { 'mode-btn--active': displayMode === 'master' }]"
            @click="displayMode = 'master'"
          >
            大师版
          </button>
        </div>
      </section>

      <section class="meihua-layout">
        <article class="panel-card main-panel">
          <div class="panel-head">
            <div class="panel-head__title">
              <span class="panel-icon">卦</span>
              <div>
                <h2>开始占卜</h2>
                <p>一事一问，问题越具体，卦意越好读。</p>
              </div>
            </div>

            <div class="method-tabs">
              <button
                type="button"
                :class="['method-tab', { 'method-tab--active': formMode === 'time' }]"
                @click="formMode = 'time'"
              >
                时间起卦
              </button>
              <button
                type="button"
                :class="['method-tab', { 'method-tab--active': formMode === 'numbers' }]"
                @click="formMode = 'numbers'"
              >
                数字起卦
              </button>
            </div>
          </div>

          <div class="question-box">
            <el-input
              v-model="question"
              type="textarea"
              :rows="5"
              resize="none"
              placeholder="请输入你想占卜的问题..."
            />
          </div>

          <div v-if="formMode === 'numbers'" class="number-grid">
            <label class="field-block">
              <span>上卦数</span>
              <el-input-number v-model="numbers.upper" :min="1" :max="999" size="large" style="width: 100%" />
            </label>
            <label class="field-block">
              <span>下卦数</span>
              <el-input-number v-model="numbers.lower" :min="1" :max="999" size="large" style="width: 100%" />
            </label>
            <label class="field-block">
              <span>动爻数</span>
              <el-input-number v-model="numbers.moving" :min="1" :max="999" size="large" style="width: 100%" />
            </label>
          </div>

          <div class="action-row">
            <div class="action-hint">
              <span class="action-hint__icon">时</span>
              <span>{{ formMode === 'time' ? '以当前的空起卦' : '以数字映射卦象与动爻' }}</span>
            </div>

            <button type="button" class="start-btn" :disabled="loading || !question.trim()" @click="handleSubmit">
              {{ loading ? '起卦中...' : '开始占卜' }}
            </button>
          </div>

          <div class="disclaimer">
            本测算仅供娱乐参考，不构成任何建议；重大决定仍请以专业判断与个人情况为准。
          </div>
        </article>

        <aside class="panel-card side-panel">
          <div class="panel-head panel-head--side">
            <div class="panel-head__title panel-head__title--compact">
              <span class="panel-icon">簿</span>
              <div>
                <h2>卦簿</h2>
                <p>{{ historyList.length }} 条记录</p>
              </div>
            </div>
            <button type="button" class="ghost-icon-btn" @click="clearHistory">+</button>
          </div>

          <div v-if="historyList.length" class="history-list">
            <button
              v-for="item in historyList"
              :key="item.id"
              type="button"
              class="history-item"
              @click="restoreHistory(item)"
            >
              <div class="history-item__question">{{ item.question }}</div>
              <div class="history-item__meta">{{ item.methodLabel }} · {{ formatDate(item.generatedAt) }}</div>
            </button>
          </div>
          <div v-else class="history-empty">
            <div class="history-empty__icon">卜</div>
            <div class="history-empty__title">暂无问答记录</div>
            <p>开始您的第一次占卜吧</p>
          </div>
        </aside>
      </section>

      <section v-if="result" class="result-stack">
        <article class="panel-card result-card">
          <div class="result-card__head">
            <div>
              <h2>{{ result.question }}</h2>
              <p>{{ result.method }} · 动爻 {{ result.movingLine }} · {{ formatDate(result.generatedAt) }}</p>
            </div>
            <div class="seed-badges">
              <span>上 {{ result.seed.upperSeed }}</span>
              <span>下 {{ result.seed.lowerSeed }}</span>
              <span>动 {{ result.seed.movingSeed }}</span>
            </div>
          </div>

          <div class="hexagram-grid">
            <div class="hexagram-card">
              <small>本卦</small>
              <strong>{{ result.original.name }}</strong>
              <p>{{ result.original.upper.name }}上 {{ result.original.lower.name }}下</p>
              <pre>{{ result.charts.original }}</pre>
            </div>
            <div class="hexagram-card">
              <small>互卦</small>
              <strong>{{ result.mutual.name }}</strong>
              <p>{{ result.mutual.upper.name }}上 {{ result.mutual.lower.name }}下</p>
              <pre>{{ result.charts.mutual }}</pre>
            </div>
            <div class="hexagram-card">
              <small>变卦</small>
              <strong>{{ result.changed.name }}</strong>
              <p>{{ result.changed.upper.name }}上 {{ result.changed.lower.name }}下</p>
              <pre>{{ result.charts.changed }}</pre>
            </div>
          </div>
        </article>

        <article class="panel-card result-card">
          <div class="panel-head panel-head--plain">
            <div class="panel-head__title">
              <span class="panel-icon">解</span>
              <div>
                <h2>卦象解读</h2>
                <p>{{ displayMode === 'master' ? '大师版会保留更长段落，方便细读。' : '标准版呈现核心判断，便于快速阅读。' }}</p>
              </div>
            </div>
          </div>

          <div class="analysis-content" v-html="renderAnalysis(displayMode === 'master' ? result.analysis : condensedAnalysis)"></div>
        </article>
      </section>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { calculateMeihua } from '../../api'
import { showQuotaDialog as openQuotaShopDialog } from '../../utils/quotaDialog'

const HISTORY_KEY = 'xuanxue-meihua-history'

const loading = ref(false)
const displayMode = ref('standard')
const formMode = ref('time')
const question = ref('')
const numbers = ref({
  upper: 12,
  lower: 27,
  moving: 9,
})
const result = ref(null)
const historyList = ref([])

const condensedAnalysis = computed(() => {
  const raw = result.value?.analysis || ''
  if (!raw) return ''
  return raw.split('\n').slice(0, 18).join('\n')
})

function renderAnalysis(text) {
  if (!text) return ''
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  return escaped
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
    .replace(/\n/g, '<br>')
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : '--'
}

function loadHistory() {
  try {
    historyList.value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch {
    historyList.value = []
  }
}

function saveHistory(entry) {
  const next = [entry, ...historyList.value.filter(item => item.id !== entry.id)].slice(0, 8)
  historyList.value = next
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
}

function clearHistory() {
  historyList.value = []
  localStorage.removeItem(HISTORY_KEY)
}

function restoreHistory(item) {
  result.value = item.result
  question.value = item.question
  formMode.value = item.method === '数字起卦' ? 'numbers' : 'time'
  if (item.numbers) {
    numbers.value = { ...item.numbers }
  }
}

async function handleSubmit() {
  const trimmed = question.value.trim()
  if (!trimmed) {
    ElMessage.warning('请输入要占问的问题')
    return
  }

  loading.value = true
  try {
    const payload = { question: trimmed }
    if (formMode.value === 'numbers') {
      payload.numbers = [numbers.value.upper, numbers.value.lower, numbers.value.moving]
    }

    const res = await calculateMeihua(payload)
    if (res.code === 200) {
      result.value = res.data
      const entry = {
        id: `${Date.now()}`,
        question: trimmed,
        method: res.data.method,
        methodLabel: res.data.method,
        generatedAt: res.data.generatedAt,
        numbers: formMode.value === 'numbers' ? { ...numbers.value } : null,
        result: res.data,
      }
      saveHistory(entry)
      ElMessage.success('起卦完成')
    } else if (/额度|429|上限/.test(res.msg)) {
      openQuotaShopDialog(res.msg)
    } else {
      ElMessage.error(res.msg || '起卦失败')
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadHistory)
</script>

<style scoped>
.meihua-page {
  min-height: 100%;
  background:
    radial-gradient(circle at top, rgba(246, 218, 241, 0.32), transparent 30%),
    linear-gradient(180deg, rgba(252, 249, 252, 0.98), #fff);
}

.meihua-shell {
  max-width: 1380px;
  margin: 0 auto;
  padding: 10px 20px 38px;
}

.meihua-hero,
.panel-card {
  border-radius: 26px;
  border: 1px solid rgba(238, 218, 238, 0.95);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(252, 248, 253, 0.98)),
    linear-gradient(135deg, rgba(250, 233, 244, 0.45), rgba(239, 232, 251, 0.2));
  box-shadow: 0 24px 50px rgba(218, 184, 221, 0.12);
}

.meihua-hero {
  padding: 22px 28px;
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: center;
}

.meihua-hero__main {
  display: flex;
  align-items: center;
  gap: 20px;
}

.meihua-hero__icon {
  width: 88px;
  height: 88px;
  border-radius: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #ffd3e8, #ffe8f4);
  color: #eb6b9a;
  font-size: 38px;
  font-weight: 700;
  box-shadow: inset 0 0 0 1px rgba(235, 107, 154, 0.16);
}

.eyebrow {
  display: block;
  color: #d45f8b;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.meihua-hero__copy h1 {
  margin: 8px 0 10px;
  color: #2d2238;
  font-size: 28px;
}

.meihua-hero__copy p {
  margin: 0;
  color: #7d647f;
  line-height: 1.8;
}

.meihua-hero__switch {
  display: flex;
  gap: 8px;
  padding: 5px;
  border-radius: 14px;
  border: 1px solid #edcce0;
  background: rgba(255, 255, 255, 0.9);
}

.mode-btn,
.method-tab,
.ghost-icon-btn,
.history-item,
.start-btn {
  transition: 0.22s ease;
}

.mode-btn,
.method-tab {
  height: 38px;
  padding: 0 16px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: #8b6077;
  font-weight: 700;
  cursor: pointer;
}

.mode-btn--active,
.method-tab--active {
  background: linear-gradient(135deg, #e85b93, #d95288);
  color: #fff;
  box-shadow: 0 10px 22px rgba(232, 91, 147, 0.22);
}

.meihua-layout {
  margin-top: 18px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 292px;
  gap: 18px;
}

.panel-card {
  overflow: hidden;
}

.main-panel {
  padding: 0 0 18px;
}

.side-panel {
  padding: 0 0 12px;
}

.panel-head {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid #f1deec;
  background: linear-gradient(180deg, rgba(248, 238, 247, 0.7), rgba(255, 255, 255, 0.88));
}

.panel-head--plain {
  background: none;
  border-bottom: none;
  padding-bottom: 6px;
}

.panel-head--side {
  border-top: 4px solid #c54b7f;
}

.panel-head__title {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.panel-head__title--compact h2 {
  font-size: 18px;
}

.panel-icon {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #fde4ef;
  color: #db5b8c;
  font-size: 14px;
  font-weight: 800;
}

.panel-head h2 {
  margin: 0;
  color: #34243b;
  font-size: 24px;
}

.panel-head p {
  margin: 6px 0 0;
  color: #896b86;
}

.method-tabs {
  display: flex;
  gap: 8px;
}

.question-box {
  padding: 18px 20px 0;
}

.number-grid {
  padding: 14px 20px 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-block span {
  color: #8a687d;
  font-size: 14px;
  font-weight: 700;
}

.action-row {
  padding: 18px 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.action-hint {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #946f83;
}

.action-hint__icon {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fde7f0;
  color: #d9598a;
  font-size: 12px;
}

.start-btn {
  min-width: 280px;
  height: 42px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #f0a9ca, #ea7fb0);
  color: #fff;
  font-size: 24px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 16px 28px rgba(232, 91, 147, 0.18);
}

.start-btn:disabled {
  opacity: 0.7;
  cursor: wait;
}

.disclaimer {
  margin: 18px 20px 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f8eef7;
  color: #966f87;
  font-size: 13px;
}

.ghost-icon-btn {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 10px;
  background: #fff0f6;
  color: #d55588;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.history-list {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-item {
  width: 100%;
  padding: 14px;
  border: 1px solid #f1deec;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.86);
  text-align: left;
  cursor: pointer;
}

.history-item__question {
  color: #37263d;
  font-weight: 700;
  line-height: 1.6;
}

.history-item__meta {
  margin-top: 8px;
  color: #9d8199;
  font-size: 12px;
}

.history-empty {
  min-height: 264px;
  padding: 28px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.history-empty__icon {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 2px solid #e5c5d7;
  color: #cb638d;
  font-size: 22px;
}

.history-empty__title {
  margin-top: 18px;
  color: #7d617b;
  font-size: 20px;
  font-weight: 700;
}

.history-empty p {
  margin: 10px 0 0;
  color: #a5889f;
}

.result-stack {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.result-card {
  padding: 20px 22px 24px;
}

.result-card__head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.result-card__head h2 {
  margin: 0;
  color: #33233a;
  font-size: 30px;
}

.result-card__head p {
  margin: 8px 0 0;
  color: #8b6d87;
}

.seed-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.seed-badges span {
  min-height: 30px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: #fdeaf3;
  color: #d55a8b;
  font-weight: 700;
}

.hexagram-grid {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.hexagram-card {
  padding: 18px;
  border-radius: 20px;
  border: 1px solid #f1deec;
  background: rgba(255, 255, 255, 0.84);
}

.hexagram-card small {
  display: block;
  color: #9c7f98;
}

.hexagram-card strong {
  display: block;
  margin-top: 8px;
  color: #33233a;
  font-size: 22px;
}

.hexagram-card p {
  margin: 8px 0 0;
  color: #8b6d87;
}

.hexagram-card pre {
  margin: 14px 0 0;
  padding: 14px;
  border-radius: 14px;
  background: #fcf4fa;
  color: #5d465d;
  font-family: 'Cascadia Mono', 'SFMono-Regular', Consolas, monospace;
  white-space: pre-wrap;
}

.analysis-content {
  color: #4c3850;
  line-height: 1.9;
}

.analysis-content :deep(h2),
.analysis-content :deep(h3),
.analysis-content :deep(h4) {
  color: #2f2338;
  margin: 14px 0 8px;
}

.analysis-content :deep(li) {
  margin-left: 18px;
}

:deep(.el-textarea__inner),
:deep(.el-input__wrapper),
:deep(.el-input-number .el-input__wrapper) {
  border-radius: 16px;
  box-shadow: 0 0 0 1px #efcfe1 inset !important;
  background: rgba(255, 255, 255, 0.92);
}

:deep(.el-textarea__inner) {
  min-height: 136px !important;
  padding: 16px;
}

:deep(.el-textarea__inner:focus),
:deep(.el-input__wrapper.is-focus),
:deep(.el-input-number .el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #dd5f8f inset !important;
}

@media (max-width: 1180px) {
  .meihua-layout,
  .hexagram-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .meihua-hero,
  .panel-head,
  .action-row,
  .result-card__head {
    flex-direction: column;
    align-items: stretch;
  }

  .number-grid {
    grid-template-columns: 1fr;
  }

  .start-btn {
    width: 100%;
    min-width: 0;
  }
}

@media (max-width: 768px) {
  .meihua-shell {
    padding: 10px 12px 28px;
  }

  .meihua-hero {
    padding: 18px 16px;
  }

  .meihua-hero__main {
    flex-direction: column;
    align-items: flex-start;
  }

  .meihua-hero__icon {
    width: 68px;
    height: 68px;
    font-size: 28px;
  }
}
</style>
