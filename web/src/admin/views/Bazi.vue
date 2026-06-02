<template>
  <div class="bazi-page">
    <section class="page-hero">
      <div>
        <p class="eyebrow">玄学世界 / 八字解析</p>
        <h1>单次建盘，围绕同一命盘继续追问</h1>
        <p class="hero-desc">
          每次先录入一份出生信息生成当前命盘，然后可以围绕这一次命盘继续追问，但不会再开启第二个独立命理会话。
        </p>
      </div>
      <div class="hero-actions">
        <el-button type="primary" @click="formVisible = true">新建八字解析</el-button>
      </div>
    </section>

    <div class="content-grid">
      <section class="panel result-panel">
        <div class="panel-head">
          <div>
            <h2>当前解析</h2>
            <p>{{ currentSummary }}</p>
          </div>
          <el-tag v-if="analysisSession" type="warning" effect="light">当前会话</el-tag>
        </div>

        <div v-if="analysisSession" class="result-stack">
          <div class="chart-card">
            <div class="pillars">
              <div v-for="item in pillarItems" :key="item.key" class="pillar">
                <span class="pillar-label">{{ item.label }}</span>
                <strong>{{ analysisSession.pillars?.[item.key] || '--' }}</strong>
                <small>{{ analysisSession.nayin?.[item.key] || 'AI 未补充纳音' }}</small>
              </div>
            </div>

            <div class="meta-grid">
              <div class="meta-card">
                <span>日主</span>
                <strong>{{ analysisSession.dayMaster || '-' }}</strong>
              </div>
              <div class="meta-card">
                <span>格局</span>
                <strong>{{ analysisSession.pattern || '-' }}</strong>
              </div>
              <div class="meta-card">
                <span>用神</span>
                <strong>{{ analysisSession.usefulGod || '-' }}</strong>
              </div>
              <div class="meta-card">
                <span>忌神</span>
                <strong>{{ analysisSession.avoidGod || '-' }}</strong>
              </div>
            </div>

            <div v-if="analysisSession.wuxingSummary?.length" class="summary-tags">
              <el-tag v-for="(item, index) in analysisSession.wuxingSummary" :key="index" round>
                {{ item }}
              </el-tag>
            </div>
          </div>

          <div class="message-card">
            <div class="message-head">
              <strong>命理对话</strong>
              <span>{{ analysisSession.createdAt ? formatDate(analysisSession.createdAt) : '' }}</span>
            </div>

            <div class="messages">
              <div
                v-for="(message, index) in visibleMessages"
                :key="index"
                :class="['message', message.role === 'user' ? 'message-user' : 'message-assistant']"
              >
                <div class="avatar">{{ message.role === 'user' ? '问' : '析' }}</div>
                <div class="bubble">
                  <div v-if="message.loading" class="loading-dots">
                    <span></span><span></span><span></span>
                  </div>
                  <div v-else class="message-body" v-html="renderMarkdown(message.content)"></div>
                </div>
              </div>
            </div>

            <div class="composer">
              <el-input
                v-model="followupText"
                type="textarea"
                :rows="3"
                resize="none"
                placeholder="继续追问，比如：这个八字未来两年的财运重点是什么？"
                @keydown="handleComposerKeydown"
              />
              <div class="composer-actions">
                <span class="tip">Enter 发送，Shift + Enter 换行</span>
                <el-button type="primary" :loading="sending" @click="sendFollowup">继续追问</el-button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="empty-card">
          <div class="empty-title">还没有命理结果</div>
          <p>点击“新建八字解析”，先生成当前命盘与首条命理解读，随后就可以在下方继续追问。</p>
        </div>
      </section>

      <section class="panel history-panel">
        <div class="panel-head">
          <div>
            <h2>历史排盘</h2>
            <p>点击历史记录只恢复基础命盘展示，不会自动重新发起新的命理会话。</p>
          </div>
          <el-button link type="danger" v-if="historyList.length" @click="clearHistory">清空</el-button>
        </div>

        <div v-if="historyList.length" class="history-list">
          <button
            v-for="item in historyList"
            :key="item.id"
            class="history-item"
            @click="loadHistory(item)"
          >
            <div class="history-top">
              <strong>{{ item.name || '未命名' }}</strong>
              <span>{{ item.gender }}</span>
            </div>
            <div class="history-bazi">{{ item.bazi }}</div>
            <div class="history-time">{{ formatDate(item.createdAt) }}</div>
          </button>
        </div>

        <div v-else class="history-empty">暂无历史排盘</div>
      </section>
    </div>

    <el-dialog
      v-model="formVisible"
      title="新建八字解析"
      width="680px"
      destroy-on-close
      class="bazi-form-dialog"
    >
      <div class="dialog-intro">
        <div class="intro-badge">Single Reading</div>
        <h3>录入一次出生信息，生成当前命盘</h3>
        <p>首条结果会作为当前命理会话的起点，之后的追问都围绕这一份命盘继续展开。</p>
      </div>

      <el-form :model="form" label-width="80px" class="bazi-form">
        <div class="form-card">
          <div class="form-card-head">
            <strong>基础信息</strong>
            <span>确定命主身份与历法类型</span>
          </div>

          <el-form-item label="姓名">
            <el-input v-model="form.name" placeholder="可选，用于区分不同命盘" />
          </el-form-item>

          <div class="inline-grid inline-grid--two">
            <el-form-item label="性别">
              <el-radio-group v-model="form.gender" class="wide-radio-group">
                <el-radio-button value="男">男</el-radio-button>
                <el-radio-button value="女">女</el-radio-button>
              </el-radio-group>
            </el-form-item>

            <el-form-item label="历法">
              <el-radio-group v-model="form.birthType" class="wide-radio-group">
                <el-radio-button value="solar">阳历</el-radio-button>
                <el-radio-button value="lunar">农历</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </div>

          <el-form-item label="闰月" v-if="form.birthType === 'lunar'">
            <el-switch v-model="form.isLeapMonth" inline-prompt active-text="是" inactive-text="否" />
          </el-form-item>
        </div>

        <div class="form-card">
          <div class="form-card-head">
            <strong>出生日期</strong>
            <span>按实际出生年月日时录入</span>
          </div>

          <div class="inline-grid inline-grid--three">
            <el-form-item label="年">
              <el-select v-model="form.year" filterable>
                <el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" />
              </el-select>
            </el-form-item>

            <el-form-item label="月">
              <el-select v-model="form.month">
                <el-option v-for="month in 12" :key="month" :label="`${month}月`" :value="month" />
              </el-select>
            </el-form-item>

            <el-form-item label="日">
              <el-select v-model="form.day">
                <el-option v-for="day in 31" :key="day" :label="`${day}日`" :value="day" />
              </el-select>
            </el-form-item>
          </div>

          <div class="inline-grid inline-grid--two">
            <el-form-item label="时">
              <el-select v-model="form.hour">
                <el-option
                  v-for="hour in 24"
                  :key="hour - 1"
                  :label="`${String(hour - 1).padStart(2, '0')}时`"
                  :value="hour - 1"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="分">
              <el-select v-model="form.minute">
                <el-option
                  v-for="minute in 60"
                  :key="minute - 1"
                  :label="`${String(minute - 1).padStart(2, '0')}分`"
                  :value="minute - 1"
                />
              </el-select>
            </el-form-item>
          </div>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAnalyze">生成命理解读</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { calculateBazi, deleteBaziHistory, getAiApiKeys, getBaziHistory, getBaziHistoryDetail } from '../../api'

const pillarItems = [
  { key: 'year', label: '年柱' },
  { key: 'month', label: '月柱' },
  { key: 'day', label: '日柱' },
  { key: 'hour', label: '时柱' },
]

const formVisible = ref(false)
const submitting = ref(false)
const sending = ref(false)
const historyList = ref([])
const analysisSession = ref(null)
const followupText = ref('')
const externalApiKey = ref('')
const XUANXUE_MODEL = 'deepseek-v4-flash'
const XUANXUE_API_KEY_NAME = '玄学世界'

const now = new Date()
const form = ref({
  name: '',
  gender: '男',
  birthType: 'solar',
  year: now.getFullYear(),
  month: now.getMonth() + 1,
  day: now.getDate(),
  hour: now.getHours(),
  minute: 0,
  isLeapMonth: false,
})

const yearOptions = computed(() => {
  const options = []
  for (let year = 2100; year >= 1900; year -= 1) options.push(year)
  return options
})

const currentSummary = computed(() => {
  if (!analysisSession.value) return '还没有解析记录，先录入出生信息。'
  return `${analysisSession.value.name || '未命名'} / ${analysisSession.value.gender || '-'} / ${analysisSession.value.birthText || ''}`
})

const visibleMessages = computed(() => analysisSession.value?.displayMessages || [])

const formatDate = value => (value ? new Date(value).toLocaleString('zh-CN') : '')

const renderMarkdown = (text = '') =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/\n/g, '<br>')

const buildBirthText = data =>
  `${data.solar?.year || form.value.year}-${String(data.solar?.month || form.value.month).padStart(2, '0')}-${String(data.solar?.day || form.value.day).padStart(2, '0')} ${String(data.solar?.hour ?? form.value.hour).padStart(2, '0')}:${String(data.solar?.minute ?? form.value.minute).padStart(2, '0')}`

const buildInitialPrompt = data => {
  const bazi = data.bazi || {}
  const wuxing = data.wuxing || {}
  return [
    '请你作为八字命理分析师，只返回一个 JSON 对象，不要输出 Markdown 代码块，不要额外解释。',
    'JSON 结构必须如下：',
    '{"pillars":{"year":"甲子","month":"乙丑","day":"丙寅","hour":"丁卯"},"nayin":{"year":"海中金","month":"...","day":"...","hour":"..."},"dayMaster":"丙火","pattern":"...","usefulGod":"...","avoidGod":"...","wuxingSummary":["...","..."],"analysisMarkdown":"多段 Markdown 命理解读"}',
    '要求：',
    '1. pillars / nayin 必须完整给出年柱、月柱、日柱、时柱。',
    '2. analysisMarkdown 里重点分析性格、事业、财运、婚恋、健康和未来三年建议。',
    '3. 结尾必须提醒“仅供娱乐参考，不构成现实决策依据”。',
    '4. 不要把命理结论写成绝对事实。',
    '',
    '以下是用户出生资料与参考命盘：',
    `姓名：${data.name || '未命名'}`,
    `性别：${data.gender || '未知'}`,
    `历法：${form.value.birthType === 'lunar' ? '农历' : '阳历'}`,
    `出生时间：${buildBirthText(data)}`,
    `参考四柱：${bazi.year?.gan || ''}${bazi.year?.zhi || ''} ${bazi.month?.gan || ''}${bazi.month?.zhi || ''} ${bazi.day?.gan || ''}${bazi.day?.zhi || ''} ${bazi.hour?.gan || ''}${bazi.hour?.zhi || ''}`,
    `参考纳音：${bazi.year?.nayin || '-'} / ${bazi.month?.nayin || '-'} / ${bazi.day?.nayin || '-'} / ${bazi.hour?.nayin || '-'}`,
    `参考五行：金${wuxing.count?.金 ?? 0} 木${wuxing.count?.木 ?? 0} 水${wuxing.count?.水 ?? 0} 火${wuxing.count?.火 ?? 0} 土${wuxing.count?.土 ?? 0}`,
    `参考日主：${wuxing.dayWx || '-'}，格局：${wuxing.pattern || '-'}，用神：${wuxing.yongShen || '-'}，忌神：${wuxing.jiShen || '-'}`,
  ].join('\n')
}

const buildChartContext = session => {
  const pillars = session.pillars || {}
  const nayin = session.nayin || {}
  return [
    '以下是当前固定命盘，请你在后续回答里始终围绕这同一份命盘继续分析，不要重新虚构另一份命盘：',
    `姓名：${session.name || '未命名'}`,
    `性别：${session.gender || '未知'}`,
    `出生时间：${session.birthText || '-'}`,
    `四柱：${pillars.year || '-'} ${pillars.month || '-'} ${pillars.day || '-'} ${pillars.hour || '-'}`,
    `纳音：${nayin.year || '-'} / ${nayin.month || '-'} / ${nayin.day || '-'} / ${nayin.hour || '-'}`,
    `日主：${session.dayMaster || '-'}，格局：${session.pattern || '-'}，用神：${session.usefulGod || '-'}，忌神：${session.avoidGod || '-'}`,
    `五行摘要：${(session.wuxingSummary || []).join('；') || '-'}`,
  ].join('\n')
}

const extractAiText = payload => {
  if (typeof payload === 'string') return payload
  if (payload?.data?.choices?.[0]?.message?.content) return payload.data.choices[0].message.content
  if (payload?.choices?.[0]?.message?.content) return payload.choices[0].message.content
  if (payload?.data?.content?.[0]?.text) return payload.data.content[0].text
  if (payload?.content?.[0]?.text) return payload.content[0].text
  return ''
}

const parseAiJson = text => {
  const trimmed = text.trim()
  const clean = trimmed.startsWith('```')
    ? trimmed.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim()
    : trimmed
  const jsonText = clean.match(/\{[\s\S]*\}/)?.[0] || clean
  return JSON.parse(jsonText)
}

const createAssistantLoader = () => ({ role: 'assistant', content: '', loading: true })

const fetchHistory = async () => {
  try {
    const res = await getBaziHistory({ page: 1, pageSize: 20 })
    if (res.code === 200) historyList.value = res.data.list || []
  } catch {}
}

const loadExternalApiKey = async () => {
  try {
    const res = await getAiApiKeys()
    if (res.code !== 200) return
    const matched = (res.data || []).find(item =>
      item.name === XUANXUE_API_KEY_NAME &&
      item.is_active &&
      item.plain_key_available &&
      item.plain_key &&
      (!item.allowed_models || !item.allowed_models.length || item.allowed_models.includes(XUANXUE_MODEL))
    )
    externalApiKey.value = matched?.plain_key || ''
  } catch {}
}

const callAi = async messages => {
  if (!externalApiKey.value) {
    throw new Error(`未找到名为“${XUANXUE_API_KEY_NAME}”且允许 ${XUANXUE_MODEL} 的启用对外 API 密钥`)
  }
  const response = await fetch('/api/ai/external/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': externalApiKey.value,
    },
    body: JSON.stringify({
      model: XUANXUE_MODEL,
      context_type: 'bazi',
      stream: false,
      messages,
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ msg: `请求失败：${response.status}` }))
    throw new Error(errorData.msg || `请求失败：${response.status}`)
  }

  return response.json()
}

const handleAnalyze = async () => {
  submitting.value = true
  try {
    const calcRes = await calculateBazi(form.value)
    if (calcRes.code !== 200 || !calcRes.data) {
      throw new Error(calcRes.msg || '排盘失败')
    }

    const initialPrompt = buildInitialPrompt(calcRes.data)
    const aiPayload = await callAi([{ role: 'user', content: initialPrompt }])
    const aiText = extractAiText(aiPayload)
    const parsed = parseAiJson(aiText)

    analysisSession.value = {
      name: calcRes.data.name,
      gender: calcRes.data.gender,
      birthText: buildBirthText(calcRes.data),
      createdAt: new Date().toISOString(),
      historyId: calcRes.data.historyId,
      sourcePrompt: initialPrompt,
      pillars: parsed.pillars || {},
      nayin: parsed.nayin || {},
      dayMaster: parsed.dayMaster || '',
      pattern: parsed.pattern || '',
      usefulGod: parsed.usefulGod || '',
      avoidGod: parsed.avoidGod || '',
      wuxingSummary: parsed.wuxingSummary || [],
      displayMessages: [{ role: 'assistant', content: parsed.analysisMarkdown || '' }],
    }

    followupText.value = ''
    formVisible.value = false
    await fetchHistory()
  } catch (error) {
    ElMessage.error(error.message || '生成命理解读失败')
  } finally {
    submitting.value = false
  }
}

const sendFollowup = async () => {
  const text = followupText.value.trim()
  if (!text || !analysisSession.value || sending.value) return

  const session = analysisSession.value
  session.displayMessages.push({ role: 'user', content: text })
  const loader = createAssistantLoader()
  session.displayMessages.push(loader)
  const previousAssistant = session.displayMessages
    .filter(item => item.role === 'assistant' && !item.loading)
    .map(item => item.content)

  followupText.value = ''
  sending.value = true

  try {
    const payloadMessages = [
      { role: 'user', content: session.sourcePrompt },
      { role: 'assistant', content: previousAssistant[0] || '' },
      { role: 'system', content: buildChartContext(session) },
      ...session.displayMessages
        .filter(item => !item.loading)
        .slice(1)
        .map(item => ({ role: item.role, content: item.content })),
    ]

    const aiPayload = await callAi(payloadMessages)
    loader.content = extractAiText(aiPayload) || 'AI 没有返回内容，请稍后重试。'
  } catch (error) {
    loader.content = `请求出错：${error.message}`
  } finally {
    loader.loading = false
    sending.value = false
  }
}

const handleComposerKeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    sendFollowup()
  }
}

const loadHistory = async item => {
  try {
    const res = await getBaziHistoryDetail(item.id)
    if (res.code === 200 && res.data) {
      analysisSession.value = {
        name: res.data.name,
        gender: res.data.gender,
        birthText: buildBirthText(res.data),
        createdAt: res.data.createdAt,
        historyId: res.data.id,
        sourcePrompt: '',
        pillars: {
          year: `${res.data.bazi?.year?.gan || ''}${res.data.bazi?.year?.zhi || ''}`,
          month: `${res.data.bazi?.month?.gan || ''}${res.data.bazi?.month?.zhi || ''}`,
          day: `${res.data.bazi?.day?.gan || ''}${res.data.bazi?.day?.zhi || ''}`,
          hour: `${res.data.bazi?.hour?.gan || ''}${res.data.bazi?.hour?.zhi || ''}`,
        },
        nayin: {},
        dayMaster: res.data.bazi?.day?.gan || '-',
        pattern: '历史记录未保存',
        usefulGod: '-',
        avoidGod: '-',
        wuxingSummary: ['历史记录只恢复基础命盘', '如需继续追问，请重新新建一次八字解析'],
        displayMessages: [
          {
            role: 'assistant',
            content: '这条历史排盘只保留了基础命盘信息，没有保存当时的 AI 命理消息。为了保持会话一致性，历史记录不会直接恢复为可追问状态；如需继续深入分析，请重新新建一次八字解析。',
          },
        ],
      }
      followupText.value = ''
    }
  } catch {
    ElMessage.error('历史记录加载失败')
  }
}

const clearHistory = async () => {
  try {
    await ElMessageBox.confirm('确定清空八字排盘历史吗？', '提示', { type: 'warning' })
    await Promise.all(historyList.value.map(item => deleteBaziHistory(item.id)))
    historyList.value = []
    analysisSession.value = null
    followupText.value = ''
    ElMessage.success('历史已清空')
  } catch {}
}

onMounted(() => {
  fetchHistory()
  loadExternalApiKey()
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.bazi-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.page-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  align-items: flex-start;
  padding: 22px 24px;
  border-radius: 20px;
  background:
    radial-gradient(circle at top left, rgba(249, 115, 22, 0.2), transparent 34%),
    linear-gradient(135deg, #fff9f2, #fff 58%, #fef3c7);
  border: 1px solid #fed7aa;
  box-shadow: 0 16px 40px rgba(120, 53, 15, 0.08);
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #c2410c;
  text-transform: uppercase;
}

.page-hero h1 {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
  color: #7c2d12;
}

.hero-desc {
  margin: 10px 0 0;
  max-width: 720px;
  color: #9a3412;
  line-height: 1.7;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(320px, 0.9fr);
  gap: 16px;
}

.panel {
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 18px;
  box-shadow: var(--shadow);
  padding: 20px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 18px;
}

.panel-head h2 {
  margin: 0;
  font-size: 18px;
}

.panel-head p {
  margin: 6px 0 0;
  color: var(--text-muted);
  line-height: 1.6;
}

.result-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chart-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pillars {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.pillar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 12px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fff7ed, #fff);
  border: 1px solid #fdba74;
  text-align: center;
}

.pillar-label {
  font-size: 12px;
  color: #9a3412;
}

.pillar strong {
  font-size: 28px;
  color: #1f2937;
}

.pillar small {
  color: #78716c;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.meta-card {
  padding: 12px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.meta-card span {
  display: block;
  color: var(--text-muted);
  font-size: 12px;
}

.meta-card strong {
  display: block;
  margin-top: 4px;
  font-size: 18px;
}

.summary-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.message-card {
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #fff, #f8fafc);
  padding: 18px 20px;
}

.message-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  color: var(--text-muted);
  font-size: 12px;
}

.messages {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.message {
  display: flex;
  gap: 12px;
}

.message-user {
  flex-direction: row-reverse;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #f97316, #fb7185);
  flex-shrink: 0;
}

.message-user .avatar {
  background: linear-gradient(135deg, #2563eb, #38bdf8);
}

.bubble {
  max-width: min(760px, 84%);
  padding: 14px 16px;
  border-radius: 16px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.message-user .bubble {
  background: linear-gradient(135deg, #eff6ff, #e0f2fe);
}

.message-body {
  line-height: 1.75;

  :deep(h2) {
    margin: 12px 0 8px;
    font-size: 18px;
  }

  :deep(h3) {
    margin: 10px 0 6px;
    font-size: 16px;
  }

  :deep(h4) {
    margin: 8px 0 4px;
    font-size: 15px;
  }

  :deep(li) {
    margin-left: 18px;
  }

  :deep(code) {
    padding: 2px 6px;
    border-radius: 6px;
    background: rgba(15, 23, 42, 0.08);
  }
}

.loading-dots {
  display: inline-flex;
  gap: 6px;
}

.loading-dots span {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #f97316;
  animation: bounce 1.2s infinite ease-in-out;
}

.loading-dots span:nth-child(2) {
  animation-delay: 0.15s;
}

.loading-dots span:nth-child(3) {
  animation-delay: 0.3s;
}

.composer {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #e5e7eb;
}

.composer-actions {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-top: 10px;
}

.tip {
  color: var(--text-muted);
  font-size: 12px;
}

.empty-card,
.history-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  padding: 20px;
  border-radius: 16px;
  background: #fffaf5;
  border: 1px dashed #fdba74;
  text-align: center;
  color: var(--text-muted);
}

.empty-title {
  font-size: 18px;
  font-weight: 700;
  color: #7c2d12;
  margin-bottom: 8px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-item {
  width: 100%;
  padding: 14px;
  text-align: left;
  border-radius: 14px;
  border: 1px solid #e5e7eb;
  background: linear-gradient(180deg, #fff, #f8fafc);
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.history-item:hover {
  transform: translateY(-2px);
  border-color: #fdba74;
  box-shadow: 0 10px 24px rgba(120, 53, 15, 0.08);
}

.history-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.history-top span,
.history-time {
  color: var(--text-muted);
  font-size: 12px;
}

.history-bazi {
  margin-top: 8px;
  color: #b45309;
  font-weight: 600;
}

.dialog-intro {
  margin-bottom: 18px;
  padding: 18px 20px;
  border-radius: 18px;
  background:
    radial-gradient(circle at top right, rgba(251, 191, 36, 0.18), transparent 30%),
    linear-gradient(135deg, #fff8ef, #fff4e6 56%, #fff);
  border: 1px solid #fed7aa;
}

.dialog-intro h3 {
  margin: 10px 0 6px;
  font-size: 22px;
  color: #7c2d12;
}

.dialog-intro p {
  margin: 0;
  color: #9a3412;
  line-height: 1.7;
}

.intro-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(249, 115, 22, 0.1);
  color: #c2410c;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.bazi-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form-card {
  padding: 18px 18px 8px;
  border-radius: 18px;
  background: #fcfcfd;
  border: 1px solid #e5e7eb;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.form-card-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
  margin-bottom: 14px;
}

.form-card-head strong {
  color: #111827;
  font-size: 16px;
}

.form-card-head span {
  color: var(--text-muted);
  font-size: 12px;
}

.inline-grid {
  display: grid;
  gap: 12px;
}

.inline-grid--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.inline-grid--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.wide-radio-group {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
}

.wide-radio-group :deep(.el-radio-button__inner) {
  width: 100%;
}

.bazi-form :deep(.el-form-item) {
  margin-bottom: 16px;
}

.bazi-form :deep(.el-input__wrapper),
.bazi-form :deep(.el-select__wrapper) {
  border-radius: 12px;
}

.bazi-form-dialog :deep(.el-dialog) {
  border-radius: 24px;
  overflow: hidden;
}

.bazi-form-dialog :deep(.el-dialog__header) {
  margin-right: 0;
  padding: 22px 24px 0;
}

.bazi-form-dialog :deep(.el-dialog__body) {
  padding: 16px 24px 10px;
}

.bazi-form-dialog :deep(.el-dialog__footer) {
  padding: 12px 24px 24px;
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.5;
  }
  40% {
    transform: translateY(-6px);
    opacity: 1;
  }
}

@media (max-width: 1100px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .page-hero,
  .panel-head,
  .message-head,
  .composer-actions,
  .form-card-head {
    flex-direction: column;
    align-items: stretch;
  }

  .pillars,
  .meta-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .inline-grid--two,
  .inline-grid--three,
  .wide-radio-group {
    grid-template-columns: 1fr;
  }

  .bubble {
    max-width: 88%;
  }
}
</style>
