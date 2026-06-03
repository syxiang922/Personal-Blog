<template>
  <div class="bazi-page">
    <section class="page-hero">
      <div class="hero-body">
        <div class="hero-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20M2 12h20"/></svg>
        </div>
        <div class="hero-text">
          <span class="eyebrow">玄学世界 · 八字解析</span>
          <h1>单次建盘，围绕同一命盘继续追问</h1>
          <p>录入出生信息生成命盘，即可在同一会话内持续追问，所有解读始终围绕同一份命盘。</p>
        </div>
      </div>
      <el-button type="primary" round @click="formVisible = true" class="hero-btn">
        <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14"><path d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"/></svg>
        新建排盘解析
      </el-button>
    </section>

    <div class="content-grid">
      <section class="panel result-panel">
        <div v-if="analysisSession" class="result-stack">
          <div class="chart-card">
            <div class="chart-header">
              <div class="chart-header-main">
                <span class="chart-badge">命盘</span>
                <div class="chart-overview">
                  <strong>{{ analysisSession.name || '未命名命盘' }}</strong>
                  <span>{{ formatBaziGender(analysisSession.gender) }} · {{ analysisSession.birthText || '-' }}</span>
                </div>
              </div>
              <span class="chart-badge">命盘</span>
              <span class="chart-time">{{ analysisSession.createdAt ? formatDate(analysisSession.createdAt) : '' }}</span>
            </div>

            <div class="chart-row">
              <div class="pillars">
                <div v-for="item in pillarItems" :key="item.key" class="pillar">
                  <span class="pillar-label">{{ item.label }}</span>
                  <span class="pillar-shishen-gan" :style="{ color: wxColor(analysisSession.pillars?.[item.key]?.[0]) }">{{ item.key === 'day' ? '日主' : (analysisSession.shishen?.[item.key]?.gan || '') }}</span>
                  <span class="pillar-gan" :style="{ color: wxColor(analysisSession.pillars?.[item.key]?.[0]) }">{{ analysisSession.pillars?.[item.key]?.[0] || '-' }}</span>
                  <span class="pillar-zhi" :style="{ color: wxColor(analysisSession.pillars?.[item.key]?.[1]) }">{{ analysisSession.pillars?.[item.key]?.[1] || '-' }}</span>
                  <span class="pillar-shishen-zhi">{{ analysisSession.shishen?.[item.key]?.zhi || '' }}</span>
                  <span class="pillar-nayin">{{ analysisSession.nayin?.[item.key] || '待补充' }}</span>
                </div>
              </div>

              <div class="meta-col">
                <div class="meta-chip">
                  <span class="meta-chip-label">日主</span>
                  <span class="meta-chip-value" :style="{ color: wxColor(analysisSession.dayMaster) }">{{ analysisSession.dayMaster || '-' }}</span>
                </div>
                <div class="meta-chip">
                  <span class="meta-chip-label">格局</span>
                  <span class="meta-chip-value">{{ analysisSession.pattern || '-' }}</span>
                </div>
                <div class="meta-chip">
                  <span class="meta-chip-label">用神</span>
                  <span class="meta-chip-value" :style="{ color: godColor(analysisSession.usefulGod) }">{{ analysisSession.usefulGod || '-' }}</span>
                </div>
                <div class="meta-chip">
                  <span class="meta-chip-label">忌神</span>
                  <span class="meta-chip-value" :style="{ color: godColor(analysisSession.avoidGod) }">{{ analysisSession.avoidGod || '-' }}</span>
                </div>
              </div>
            </div>

            <div v-if="analysisSession.wuxingSummary?.length" class="summary-tags">
              <el-tag v-for="(item, index) in analysisSession.wuxingSummary" :key="index" round type="warning" effect="plain" size="small">
                {{ item }}
              </el-tag>
            </div>
          </div>

          <div class="message-card">
            <div class="message-head">
              <div class="message-head-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
                <strong>命理对话</strong>
              </div>
              <span class="message-time">{{ analysisSession.createdAt ? formatDate(analysisSession.createdAt) : '' }}</span>
            </div>

            <div v-if="isAnalyzing" class="analysis-progress">
              <div class="progress-head">
                <div class="progress-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4m0 12v4m-7.071-15.071l2.828 2.828m8.486 8.486l2.828 2.828M2 12h4m12 0h4M4.929 19.071l2.828-2.828m8.486-8.486l2.828-2.828"/></svg>
                </div>
                <div class="progress-info">
                  <strong>{{ analysisProgressLabel }}</strong>
                  <span>{{ analyzingPercent }}%</span>
                </div>
              </div>
              <el-progress :percentage="analyzingPercent" :stroke-width="6" :show-text="false" color="#f97316" />
            </div>

            <div class="messages">
              <div
                v-for="(message, index) in visibleMessages"
                :key="index"
                :class="['message', message.role === 'user' ? 'message-user' : 'message-assistant']"
              >
                <div :class="['avatar', message.role === 'user' ? 'avatar--user' : 'avatar--ai']">
                  <template v-if="message.role === 'user'">问</template>
                  <template v-else>
                    <img src="/ai-avatar.jpg" alt="AI" class="avatar-img" />
                  </template>
                </div>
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
                :disabled="!canSendFollowup"
                placeholder="继续追问，比如：这个八字未来两年的财运重点是什么？"
                @keydown="handleComposerKeydownStream"
              />
              <div class="composer-actions">
                <span class="tip">{{ canSendFollowup ? 'Enter 发送，Shift + Enter 换行' : '请先等待首轮命理解读完成后再继续追问' }}</span>
                <el-button type="primary" :loading="sending" :disabled="!canSendFollowup" @click="sendFollowupStream">
                  <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"/></svg>
                  继续追问
                </el-button>
              </div>
            </div>
          </div>
        </div>

<div v-else class="empty-card">
          <div class="empty-icon">
            <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="32" cy="32" r="28" stroke-dasharray="4 3"/><path d="M32 16v32M16 32h32" stroke-width="2"/><circle cx="32" cy="32" r="6" fill="currentColor" opacity="0.15"/></svg>
          </div>
          <div class="empty-title">还没有命理结果</div>
          <p>可以点击上方“新建排盘解析”生成新的命盘，也可以从右侧“历史排盘”中选择已有记录继续查看。</p>
        </div>
      </section>

      <section class="panel history-panel">
        <div class="panel-head">
          <div class="panel-head-left">
            <div class="panel-icon panel-icon--history">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
            </div>
            <div>
              <h2>历史排盘</h2>
              <p>点击恢复基础命盘展示，不会自动开启新会话。</p>
            </div>
          </div>
          <el-button link type="danger" v-if="historyList.length" @click="clearHistory">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14"><path d="M6 2l1-1h6l1 1h4v2H2V2h4zM3 5h14l-1 13a2 2 0 01-2 2H6a2 2 0 01-2-2L3 5z"/></svg>
            清空
          </el-button>
        </div>

        <div v-if="historyList.length" class="history-list">
          <button
            v-for="item in historyList"
            :key="item.id"
            :class="['history-item', { 'history-item--active': analysisSession?.historyId === item.id }]"
            @click="loadHistorySession(item)"
          >
            <span class="history-delete" @click.stop.prevent="removeHistoryItem(item)">×</span>
            <div class="history-top">
              <span class="history-name">{{ item.name || '未命名' }}<span :class="['history-gender', item.gender === '男' ? 'history-gender--qian' : 'history-gender--kun']">{{ item.gender === '男' ? '乾造' : '坤造' }}</span></span>
            </div>
            <div class="history-bazi">{{ item.bazi }}</div>
            <div v-if="item.latestQuestion" class="history-preview">最近提问：{{ item.latestQuestion }}</div>
            <div class="history-meta">
              <span>{{ item.messageCount || 0 }} 条消息</span>
              <span>{{ formatDate(item.createdAt) }}</span>
            </div>
          </button>
        </div>

        <div v-else class="history-empty">
          <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" width="40" height="40"><circle cx="24" cy="24" r="18"/><path d="M24 14v12l6 4"/></svg>
          <span>暂无历史排盘</span>
        </div>
      </section>
    </div>

    <el-dialog
      v-model="formVisible"
      width="680px"
      destroy-on-close
      class="bazi-form-dialog"
    >
      <template #header>
        <div class="dialog-header">
          <div class="dialog-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 3a15 15 0 0 1 0 20M12 3a15 15 0 0 0 0 20M2 12h20"/></svg>
          </div>
          <div>
            <h3>新建八字解析</h3>
            <p>录入出生信息，生成命盘与首条解读</p>
          </div>
        </div>
      </template>

      <el-form :model="form" label-width="80px" class="bazi-form">
        <div class="form-card">
          <div class="form-card-head">
            <div class="form-card-dot form-card-dot--blue"></div>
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
            <div class="form-card-dot form-card-dot--orange"></div>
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
        <el-button type="primary" :loading="submitting" @click="handleAnalyzeStream">生成命理解读</el-button>
      </template>
</el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { calculateBazi, structureBazi, deleteBaziHistory, getBaziHistory, getBaziHistoryDetail, saveBaziSession } from '../../api'

const GAN_COLOR_MAP = { 甲: '#16a34a', 乙: '#16a34a', 丙: '#dc2626', 丁: '#dc2626', 戊: '#78350f', 己: '#78350f', 庚: '#ca8a04', 辛: '#ca8a04', 壬: '#2563eb', 癸: '#2563eb' }
const ZHI_COLOR_MAP = { 子: '#2563eb', 丑: '#78350f', 寅: '#16a34a', 卯: '#16a34a', 辰: '#78350f', 巳: '#dc2626', 午: '#dc2626', 未: '#78350f', 申: '#ca8a04', 酉: '#ca8a04', 戌: '#78350f', 亥: '#2563eb' }
const WUXING_COLOR_MAP = { 金: '#ca8a04', 木: '#16a34a', 水: '#2563eb', 火: '#dc2626', 土: '#78350f' }

const CARD_SHOP_URL = 'https://www.kufaka.com/shop/U94VUKO5'

const showQuotaDialog = (msg) => {
  ElMessageBox.alert(
    `<p style="margin:0 0 12px;font-size:15px;color:#1e293b">${msg || '您的额度积分用完啦'}</p>
     <p style="margin:0 0 8px;font-size:14px;color:#64748b">如需继续使用，请前往购买兑换卡密：</p>
     <a href="${CARD_SHOP_URL}" target="_blank" rel="noopener"
        style="display:inline-block;padding:10px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-top:4px">
       前往购买卡密
     </a>`,
    '额度不足',
    { dangerouslyUseHTMLString: true, confirmButtonText: '我知道了' }
  )
}

const wxColor = (char) => GAN_COLOR_MAP[char] || ZHI_COLOR_MAP[char] || '#374151'

const formatBaziGender = (value) => {
  if (value === '男') return '乾造'
  if (value === '女') return '坤造'
  return value || '-'
}

const godColor = (god) => {
  if (!god || god === '-') return '#374151'
  const last = god[god.length - 1]
  return WUXING_COLOR_MAP[last] || GAN_COLOR_MAP[last] || ZHI_COLOR_MAP[last] || '#374151'
}

const readField = (source, keys = []) => {
  if (!source || typeof source !== 'object') return ''
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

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
const analyzingStage = ref('')
const streamCompleted = ref(false)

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

const insightCards = computed(() => {
  const session = analysisSession.value
  const userCount = (session?.displayMessages || []).filter(item => item.role === 'user').length
  const assistantCount = (session?.displayMessages || []).filter(item => item.role === 'assistant' && !item.loading).length
  return [
    { label: '历史排盘', value: `${historyList.value.length} 条`, tip: '仅显示当前账号的记录' },
    { label: '当前会话', value: session ? `${userCount + assistantCount} 条消息` : '未开始', tip: session ? '围绕同一命盘继续追问' : '新建后进入分析' },
    { label: '解读状态', value: isAnalyzing.value ? '生成中' : (session ? '可追问' : '待生成'), tip: isAnalyzing.value ? '正在流式写入命理解读' : '支持继续追问' },
  ]
})

const visibleMessages = computed(() => analysisSession.value?.displayMessages || [])
const isAnalyzing = computed(() => ['calculating', 'structuring', 'streaming'].includes(analyzingStage.value) || visibleMessages.value.some(message => message.loading))
const canSendFollowup = computed(() => {
  if (!analysisSession.value || sending.value || isAnalyzing.value) return false
  return visibleMessages.value.some(message => message.role === 'assistant' && !message.loading && String(message.content || '').trim())
})
const analyzingPercent = computed(() => {
  if (analyzingStage.value === 'calculating') return 22
  if (analyzingStage.value === 'structuring') return 48
  if (analyzingStage.value === 'streaming') return streamCompleted.value ? 100 : 82
  return 100
})
const analysisProgressLabel = computed(() => {
  if (analyzingStage.value === 'calculating') return '正在获取排盘信息'
  if (analyzingStage.value === 'structuring') return '正在整理命盘要点'
  if (analyzingStage.value === 'streaming') return 'AI 正在生成命理解读'
  return ''
})
const analyzingLabel = computed(() => {
  if (analyzingStage.value === 'calculating') return '正在排盘并准备命理解读'
  if (analyzingStage.value === 'streaming') return 'AI 正在生成命理解读'
  return ''
})

const formatDate = value => (value ? new Date(value).toLocaleString('zh-CN') : '')

const renderMarkdown = (text = '') =>
  text
    .replace(/^\s*---+\s*$/gm, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/\n/g, '<br>')

const buildBirthText = data =>
  `${data.solar?.year || form.value.year}-${String(data.solar?.month || form.value.month).padStart(2, '0')}-${String(data.solar?.day || form.value.day).padStart(2, '0')} ${String(data.solar?.hour ?? form.value.hour).padStart(2, '0')}:${String(data.solar?.minute ?? form.value.minute).padStart(2, '0')}`

const BAZI_OUTPUT_GUARD = [
  '当前页面已经单独展示了基本信息与排盘结果。',
  '回答时不要重复“基本信息与前提”与“排盘结果”两大部分。',
  '请直接从“命盘技法解读”开始写，再继续事项解读、流年走势、建议与免责声明。',
  '不要输出 --- 分隔线。',
  '不要整段重复抄写四柱、纳音、日元、月令等卡片字段。',
].join('\n')

const buildStructuredPrompt = data => {
  const bazi = data.bazi || {}
  const wuxing = data.wuxing || {}
  const thisYear = new Date().getFullYear()
  return [
    '请只返回 JSON，不要输出 Markdown、不要输出代码块、不要输出额外解释。',
    'JSON 字段必须包含：pillars、shishen、nayin、dayMaster、pattern、usefulGod、avoidGod、wuxingSummary。',
    'pillars 必须返回 year/month/day/hour 四个字段。',
    'shishen 必须返回 year/month/day/hour 四个字段，每个字段包含 gan（天干十神）和 zhi（地支十神）。',
    'nayin 必须返回 year/month/day/hour 四个字段。',
    'wuxingSummary 返回 2 到 4 条简短摘要数组。',
    '',
    `当前时间：${thisYear}年`,
    '',
    '以下是用户出生资料与参考命盘：',
    `姓名：${data.name || '未命名'}`,
    `性别：${data.gender || '未知'}`,
    `历法：${form.value.birthType === 'lunar' ? '农历' : '阳历'}`,
    `出生时间：${buildBirthText(data)}`,
    `四柱：${bazi.year?.gan || ''}${bazi.year?.zhi || ''} ${bazi.month?.gan || ''}${bazi.month?.zhi || ''} ${bazi.day?.gan || ''}${bazi.day?.zhi || ''} ${bazi.hour?.gan || ''}${bazi.hour?.zhi || ''}`,
    `十神：年干${data.shiShen?.year?.gan || '-'} 年支${data.shiShen?.year?.zhi || '-'} 月干${data.shiShen?.month?.gan || '-'} 月支${data.shiShen?.month?.zhi || '-'} 日干${data.shiShen?.day?.gan || '-'} 日支${data.shiShen?.day?.zhi || '-'} 时干${data.shiShen?.hour?.gan || '-'} 时支${data.shiShen?.hour?.zhi || '-'}`,
    `纳音：${bazi.year?.nayin || '-'} / ${bazi.month?.nayin || '-'} / ${bazi.day?.nayin || '-'} / ${bazi.hour?.nayin || '-'}`,
    `五行数量：金${wuxing.count?.金 ?? 0} 木${wuxing.count?.木 ?? 0} 水${wuxing.count?.水 ?? 0} 火${wuxing.count?.火 ?? 0} 土${wuxing.count?.土 ?? 0}`,
    `参考结论：日主${wuxing.dayWx || '-'}，格局${wuxing.pattern || '-'}，用神${wuxing.yongShen || '-'}，忌神${wuxing.jiShen || '-'}`,
  ].join('\n')
}

const buildInitialMarkdownPrompt = (data, structured) => {
  const reference = structured || {}
  const pillars = reference.pillars || {}
  const nayin = reference.nayin || {}
  const thisYear = new Date().getFullYear()
  return [
    '请基于下面这份已经确定好的八字命盘，输出自然、易读的 Markdown 解读。',
    '不要返回 JSON，不要重复改写这份命盘字段，保持四柱、纳音、格局、用神结论一致。',
    '请至少覆盖：整体格局、性格气质、事业、财运、感情、健康、未来三年建议。',
    '请保持语气专业、克制，不要把命理判断写成绝对事实。',
    '最后必须提醒：仅供娱乐参考，不构成现实决策依据。',
    '',
    `当前是${thisYear}年，在提到流年、大运、未来时间时请以${thisYear}年为基准计算。`,
    '',
    '以下是已经确定的命盘摘要：',
    `姓名：${data.name || '未命名'}`,
    `性别：${data.gender || '未知'}`,
    `历法：${form.value.birthType === 'lunar' ? '农历' : '阳历'}`,
    `出生时间：${buildBirthText(data)}`,
    `四柱：${pillars.year || '-'} ${pillars.month || '-'} ${pillars.day || '-'} ${pillars.hour || '-'}`,
    `纳音：${nayin.year || '-'} / ${nayin.month || '-'} / ${nayin.day || '-'} / ${nayin.hour || '-'}`,
    `日主：${reference.dayMaster || '-'}`,
    `格局：${reference.pattern || '-'}`,
    `用神：${reference.usefulGod || '-'}`,
    `忌神：${reference.avoidGod || '-'}`,
    `五行摘要：${(reference.wuxingSummary || []).join('；') || '-'}`,
  ].join('\n')
}

const buildChartContext = session => {
  const pillars = session.pillars || {}
  const nayin = session.nayin || {}
  const thisYear = new Date().getFullYear()
  return [
    `当前时间：${thisYear}年`,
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

const normalizeStructuredResult = (parsed, fallbackData) => {
  const aiShishen = parsed?.shishen || parsed?.shiShen || {}
  const fbShishen = fallbackData?.shiShen || {}
  const shishen = {}
  pillarItems.forEach(({ key }) => {
    const aiItem = aiShishen?.[key] || {}
    const fbItem = fbShishen?.[key] || {}
    shishen[key] = {
      gan: readField(aiItem, ['gan', 'tiangan', 'stem', '天干', '天干十神']) || readField(fbItem, ['gan', 'tiangan', 'stem']),
      zhi: readField(aiItem, ['zhi', 'dizhi', 'branch', '地支', '地支十神']) || readField(fbItem, ['zhi', 'dizhi', 'branch']),
    }
  })
  return {
  pillars: parsed?.pillars || {},
  shishen,
  nayin: parsed?.nayin || {},
  dayMaster: parsed?.dayMaster || '-',
  pattern: parsed?.pattern || '-',
  usefulGod: parsed?.usefulGod || '-',
  avoidGod: parsed?.avoidGod || '-',
  wuxingSummary: Array.isArray(parsed?.wuxingSummary) ? parsed.wuxingSummary : [],
  }
}

const createAssistantLoader = () => ({ role: 'assistant', content: '', loading: true })

const persistSession = async () => {
  const session = analysisSession.value
  if (!session?.historyId) return
const payload = {
    sourcePrompt: session.sourcePrompt,
    pillars: session.pillars,
    shishen: session.shishen,
    nayin: session.nayin,
    dayMaster: session.dayMaster,
    pattern: session.pattern,
    usefulGod: session.usefulGod,
    avoidGod: session.avoidGod,
    wuxingSummary: session.wuxingSummary,
    displayMessages: (session.displayMessages || [])
      .filter(item => !item.loading)
      .map(item => ({ role: item.role, content: item.content })),
  }
  try {
    await saveBaziSession(session.historyId, payload)
  } catch {}
}

const fetchHistory = async () => {
  try {
    const res = await getBaziHistory({ page: 1, pageSize: 20 })
    if (res.code === 200) historyList.value = res.data.list || []
  } catch {}
}

const callAi = async (messages, contextType = 'bazi_interpretation') => {
  const token = localStorage.getItem('token')
  if (!token) {
    throw new Error('登录状态已失效，请重新登录后再试')
  }
  const response = await fetch('/api/ai/external/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      context_type: contextType,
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

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const buildStreamingSession = (data, structured) => ({
  name: data.name,
  gender: data.gender,
  birthText: buildBirthText(data),
  createdAt: new Date().toISOString(),
  historyId: data.historyId,
  sourcePrompt: `${buildInitialMarkdownPrompt(data, structured)}\n\n${BAZI_OUTPUT_GUARD}`,
  pillars: structured.pillars,
  shishen: structured.shishen,
  nayin: structured.nayin,
  dayMaster: structured.dayMaster,
  pattern: structured.pattern,
  usefulGod: structured.usefulGod,
  avoidGod: structured.avoidGod,
  wuxingSummary: structured.wuxingSummary,
  displayMessages: [createAssistantLoader()],
})

const buildPendingSession = data => ({
  name: data.name,
  gender: data.gender,
  birthText: buildBirthText(data),
  createdAt: new Date().toISOString(),
  historyId: null,
  sourcePrompt: '',
  pillars: {},
  shishen: {},
  nayin: {},
  dayMaster: '',
  pattern: '',
  usefulGod: '',
  avoidGod: '',
  wuxingSummary: [],
  displayMessages: [createAssistantLoader()],
})

const buildFollowupContextPrompt = session => {
  const pillars = session.pillars || {}
  const nayin = session.nayin || {}
  const thisYear = new Date().getFullYear()
  return [
    `当前时间：${thisYear}年`,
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

const callAiStream = async (messages, onDelta, contextType = 'bazi_interpretation') => {
  const token = localStorage.getItem('token')
  if (!token) {
    throw new Error('登录状态已失效，请重新登录后再试')
  }

  const response = await fetch('/api/ai/external/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      context_type: contextType,
      stream: true,
      messages,
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ msg: `请求失败：${response.status}` }))
    throw new Error(errorData.msg || `请求失败：${response.status}`)
  }

  const contentType = response.headers.get('content-type') || ''
  let fullContent = ''

  if ((contentType.includes('text/event-stream') || response.body) && response.body) {
    const decoder = new TextDecoder()
    let buffer = ''

    for await (const chunk of response.body) {
      buffer += decoder.decode(chunk, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data:')) continue
        const data = trimmed.slice(5).trim()
        if (!data || data === '[DONE]') continue
        try {
          const json = JSON.parse(data)
          const delta = json.choices?.[0]?.delta?.content
          if (delta) {
            fullContent += delta
            onDelta(fullContent)
          }
        } catch {}
      }
    }

    const tail = buffer.trim()
    if (tail.startsWith('data:')) {
      const data = tail.slice(5).trim()
      if (data && data !== '[DONE]') {
        try {
          const json = JSON.parse(data)
          const delta = json.choices?.[0]?.delta?.content
          if (delta) {
            fullContent += delta
            onDelta(fullContent)
          }
        } catch {}
      }
    }
  }

  if (!fullContent) {
    const payload = await callAi(messages)
    fullContent = extractAiText(payload) || ''
    onDelta(fullContent)
  }

  return fullContent
}

const calculateBaziWithRetry = async payload => {
  let lastError
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await calculateBazi(payload)
    } catch (error) {
      lastError = error
      if (attempt === 0 && (!error?.response || /network error/i.test(error?.message || ''))) {
        await sleep(600)
        continue
      }
      throw error
    }
  }
  throw lastError
}

const handleAnalyzeStream = async () => {
  submitting.value = true
  formVisible.value = false
  analyzingStage.value = 'calculating'
  streamCompleted.value = false
  analysisSession.value = buildPendingSession(form.value)
  followupText.value = ''
  try {
    const calcRes = await calculateBaziWithRetry(form.value)
    if (calcRes.code !== 200 || !calcRes.data) {
      throw new Error(calcRes.msg || '排盘失败')
    }

    analyzingStage.value = 'structuring'
    const structuredPayload = await structureBazi(calcRes.data)
    if (structuredPayload.code !== 200 || !structuredPayload.data?.structured) {
      throw new Error(structuredPayload.msg || '命盘结构化失败')
    }
    const structured = normalizeStructuredResult(structuredPayload.data.structured, calcRes.data)

    analysisSession.value = buildStreamingSession(calcRes.data, structured)
    analyzingStage.value = 'streaming'

    const loader = analysisSession.value.displayMessages[0]
    await callAiStream([
      { role: 'system', content: BAZI_OUTPUT_GUARD },
      { role: 'user', content: analysisSession.value.sourcePrompt },
    ], content => {
      loader.content = content
      loader.loading = false
    }, 'bazi_interpretation')
    streamCompleted.value = true
} catch (error) {
    const msg = error.message || '生成命理解读失败'
    if (/额度|429|上限/.test(msg)) {
      showQuotaDialog(msg)
      if (analysisSession.value?.displayMessages?.[0]?.loading) {
        analysisSession.value.displayMessages[0].loading = false
      }
    } else if (analysisSession.value?.displayMessages?.[0]?.loading) {
      analysisSession.value.displayMessages[0].loading = false
      analysisSession.value.displayMessages[0].content = `请求出错：${msg}`
    } else {
      ElMessage.error(msg)
    }
} finally {
    analyzingStage.value = ''
    await persistSession()
    await fetchHistory()
    submitting.value = false
  }
}

const getPillarShishen = (key, type) => {
  const item = analysisSession.value?.shishen?.[key] || {}
  return readField(item, [type, type === 'gan' ? 'tiangan' : 'dizhi', type === 'gan' ? 'stem' : 'branch']) || ''
}

const sendFollowupStream = async () => {
  const text = followupText.value.trim()
  if (!text || !analysisSession.value || sending.value || !canSendFollowup.value) return

  const session = analysisSession.value
  session.displayMessages.push({ role: 'user', content: text })
  const loader = createAssistantLoader()
  session.displayMessages.push(loader)
  const previousAssistant = session.displayMessages
    .filter(item => item.role === 'assistant' && !item.loading)
    .map(item => item.content)

  followupText.value = ''
  sending.value = true
  analyzingStage.value = 'streaming'
  streamCompleted.value = false

  try {
    const payloadMessages = [
      { role: 'system', content: BAZI_OUTPUT_GUARD },
      { role: 'user', content: session.sourcePrompt },
      { role: 'assistant', content: previousAssistant[0] || '' },
      { role: 'system', content: buildFollowupContextPrompt(session) },
      ...session.displayMessages
        .filter(item => !item.loading)
        .slice(1)
        .map(item => ({ role: item.role, content: item.content })),
    ]

    await callAiStream(payloadMessages, content => {
      loader.content = content || 'AI 没有返回内容，请稍后重试。'
      loader.loading = false
    }, 'bazi_interpretation')
    streamCompleted.value = true
  } catch (error) {
    loader.content = `请求出错：${error.message}`
  } finally {
    loader.loading = false
    analyzingStage.value = ''
    await persistSession()
    await fetchHistory()
    sending.value = false
  }
}

const handleComposerKeydownStream = event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    sendFollowupStream()
  }
}

const loadHistorySession = async item => {
  try {
    const res = await getBaziHistoryDetail(item.id)
    if (res.code === 200 && res.data) {
      const savedSession = res.data.aiSession
const structured = normalizeStructuredResult(savedSession)
      analysisSession.value = {
        name: res.data.name,
        gender: res.data.gender,
        birthText: buildBirthText(res.data),
        createdAt: res.data.createdAt,
        historyId: res.data.id,
        sourcePrompt: savedSession?.sourcePrompt || buildInitialMarkdownPrompt(res.data, structured),
        pillars: structured.pillars,
        shishen: structured.shishen,
        nayin: structured.nayin,
        dayMaster: structured.dayMaster,
        pattern: structured.pattern,
        usefulGod: structured.usefulGod,
        avoidGod: structured.avoidGod,
        wuxingSummary: structured.wuxingSummary,
        displayMessages: savedSession?.displayMessages?.length
          ? savedSession.displayMessages
          : [
              {
                role: 'assistant',
                content: '这条历史排盘只保留了基础命盘信息，没有保存当时的 AI 对话内容。如需继续追问，建议新建一条已保存会话的解析记录。',
              },
            ],
      }
      followupText.value = ''
    }
  } catch {
    ElMessage.error('历史记录加载失败')
  }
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

    await persistSession()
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
    const msg = error.message || '请求出错'
    if (/额度|429|上限/.test(msg)) {
      showQuotaDialog(msg)
    } else {
      loader.content = `请求出错：${msg}`
    }
  } finally {
    loader.loading = false
    await persistSession()
    await fetchHistory()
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
      const savedSession = res.data.aiSession
      analysisSession.value = {
        name: res.data.name,
        gender: res.data.gender,
        birthText: buildBirthText(res.data),
        createdAt: res.data.createdAt,
        historyId: res.data.id,
        sourcePrompt: savedSession?.sourcePrompt || '',
        pillars: savedSession?.pillars || {
          year: `${res.data.bazi?.year?.gan || ''}${res.data.bazi?.year?.zhi || ''}`,
          month: `${res.data.bazi?.month?.gan || ''}${res.data.bazi?.month?.zhi || ''}`,
          day: `${res.data.bazi?.day?.gan || ''}${res.data.bazi?.day?.zhi || ''}`,
          hour: `${res.data.bazi?.hour?.gan || ''}${res.data.bazi?.hour?.zhi || ''}`,
        },
        nayin: savedSession?.nayin || {},
        dayMaster: savedSession?.dayMaster || res.data.bazi?.day?.gan || '-',
        pattern: savedSession?.pattern || '历史记录未保存',
        usefulGod: savedSession?.usefulGod || '-',
        avoidGod: savedSession?.avoidGod || '-',
        wuxingSummary: savedSession?.wuxingSummary || ['历史记录只恢复基础命盘'],
        displayMessages: savedSession?.displayMessages?.length
          ? savedSession.displayMessages
          : [
            {
              role: 'assistant',
              content: '这条历史排盘只保留了基础命盘信息，没有保存当时的 AI 命理消息。如需继续追问，请先新建一条会话已保存的解析记录。',
            },
          ],
      }
      followupText.value = ''
    }
  } catch {
    ElMessage.error('历史记录加载失败')
  }
}

const removeHistoryItem = async item => {
  try {
    await ElMessageBox.confirm(`确定删除“${item.name || '未命名'}”这条历史排盘吗？`, '提示', { type: 'warning' })
    const res = await deleteBaziHistory(item.id)
    if (res.code !== 200) return ElMessage.error(res.msg || '删除失败')
    if (analysisSession.value?.historyId === item.id) {
      analysisSession.value = null
      followupText.value = ''
    }
    historyList.value = historyList.value.filter(entry => entry.id !== item.id)
    ElMessage.success('删除成功')
  } catch {}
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
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.bazi-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-hero {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  padding: 12px 18px;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(135deg, #7c2d12 0%, #9a3412 40%, #c2410c 100%);
  box-shadow: 0 12px 32px rgba(120, 53, 15, 0.18);
}

.page-hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 10% 30%, rgba(251, 191, 36, 0.25), transparent 50%),
    radial-gradient(circle at 90% 80%, rgba(251, 146, 60, 0.2), transparent 40%);
  pointer-events: none;
}

.hero-body {
  position: relative;
  display: flex;
  gap: 14px;
  align-items: center;
  z-index: 1;
}

.hero-icon {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  svg {
    width: 16px;
    height: 16px;
    color: rgba(255, 255, 255, 0.9);
  }
}

.hero-text {
  position: relative;
  z-index: 1;
}

.eyebrow {
  display: inline-block;
  margin: 0 0 2px;
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(4px);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.85);
}

.page-hero h1 {
  margin: 0;
  font-size: 16px;
  line-height: 1.25;
  color: #fff;
}

.hero-desc,
.hero-text p {
  margin: 2px 0 0;
  max-width: 640px;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.35;
  font-size: 12px;
}

.hero-btn {
  flex-shrink: 0;
  align-self: center;
  background: rgba(255, 255, 255, 0.2) !important;
  border: 1px solid rgba(255, 255, 255, 0.35) !important;
  color: #fff !important;
  backdrop-filter: blur(4px);
  min-height: 34px;
  padding: 0 14px !important;
  font-size: 13px;
}
.hero-btn:hover {
  background: rgba(255, 255, 255, 0.3) !important;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(260px, 320px);
  gap: 18px;
}

.panel {
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
  padding: 24px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 20px;
}

.panel-head-left {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}

.panel-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  svg {
    width: 20px;
    height: 20px;
    color: #c2410c;
  }
}

.panel-icon--history {
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  svg {
    color: #16a34a;
  }
}

.panel-head h2 {
  margin: 0;
  font-size: 18px;
  color: #111827;
}

.panel-head p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.result-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.chart-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 18px;
  background: linear-gradient(180deg, #fffdf8, #fff);
  border: 1px solid #fde6b6;
  box-shadow: 0 4px 16px rgba(253, 230, 102, 0.08);
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.chart-header-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.chart-overview {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 10px;
  min-width: 0;
}

.chart-overview strong {
  font-size: 15px;
  line-height: 1.2;
  color: #111827;
}

.chart-overview span {
  font-size: 12px;
  line-height: 1.2;
  color: var(--text-muted);
  white-space: nowrap;
}

.chart-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, #9a3412, #c2410c);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.chart-time {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.2;
}

.chart-header > .chart-badge {
  display: none;
}

.chart-row {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(240px, 0.95fr);
  gap: 10px;
  align-items: stretch;
}

.pillars {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.pillar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 10px 8px 9px;
  border-radius: 14px;
  background: linear-gradient(180deg, #ffffff, #fff8ec);
  border: 1px solid rgba(245, 158, 11, 0.22);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(251, 191, 36, 0.14);
  }
}

.pillar-label {
  font-size: 10px;
  color: #b45309;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.pillar-shishen-gan {
  display: block;
  font-size: 11px;
  color: #92400e;
  font-weight: 600;
  line-height: 1.25;
  min-height: 14px;
}

.pillar-gan {
  display: block;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.08;
}

.pillar-zhi {
  display: block;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.08;
}

.pillar-shishen-zhi {
  display: block;
  font-size: 11px;
  color: #92400e;
  font-weight: 600;
  line-height: 1.25;
  min-height: 14px;
}

.pillar-nayin {
  color: #57534e;
  font-size: 10px;
  text-align: center;
  line-height: 1.4;
  margin-top: 1px;
}

.meta-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.meta-chip {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 12px;
  background: linear-gradient(180deg, #fff, #fffaf2);
  border: 1px solid #f3e1bf;
}

.meta-chip-label {
  font-size: 11px;
  color: #a16207;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.meta-chip-value {
  font-size: 16px;
  font-weight: 700;
  color: #111827;
  line-height: 1.3;
}

.summary-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.history-panel {
  position: sticky;
  top: 16px;
  align-self: start;
  max-height: calc(100vh - 32px);
  display: flex;
  flex-direction: column;
  padding: 16px;
}

.message-card {
  border-radius: 20px;
  border: 1px solid #e5e7eb;
  background: linear-gradient(180deg, #fff, #fafafa);
  padding: 20px 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
}

.message-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f0f0f0;
}

.message-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  strong {
    font-size: 15px;
    color: #111827;
  }
  svg {
    color: #9a3412;
    flex-shrink: 0;
  }
}

.message-time {
  color: var(--text-muted);
  font-size: 12px;
}

.analysis-progress {
  margin-bottom: 16px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid #fed7aa;
  background: linear-gradient(135deg, #fff7ed, #fffaf5);
}

.progress-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 13px;
  color: #9a3412;
}

.progress-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(249, 115, 22, 0.12);
  svg {
    width: 18px;
    height: 18px;
    animation: spin 2s linear infinite;
  }
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
  strong {
    font-weight: 600;
  }
  span {
    font-variant-numeric: tabular-nums;
  }
}

.messages {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 520px;
  overflow-y: auto;
  padding-right: 6px;
}

.message {
  display: flex;
  gap: 12px;
}

.message-user {
  flex-direction: row-reverse;
}

.avatar {
  width: 55px;
  height: 55px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 17px;
  color: #fff;
  flex-shrink: 0;
}

.avatar--ai {
  background: linear-gradient(135deg, #f97316, #fb923c);
  overflow: hidden;
  padding: 0;
}

.avatar--user {
  background: linear-gradient(135deg, #2563eb, #38bdf8);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}

.bubble {
  max-width: min(900px, 92%);
  padding: 14px 18px;
  border-radius: 16px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
}

.message-user .bubble {
  background: linear-gradient(135deg, #eff6ff, #dbeafe);
  border-color: #bfdbfe;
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
  padding: 4px 0;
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
  position: relative;
  margin-top: 18px;
  padding-top: 18px;
  padding-right: 132px;
  border-top: 1px solid #f0f0f0;
}

.composer-actions {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 12px;
  align-items: stretch;
  margin-top: 0;
  position: absolute;
  top: 18px;
  right: 0;
  bottom: 0;
  width: 116px;
}

.tip {
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.45;
  text-align: right;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  padding: 40px 24px;
  border-radius: 20px;
  background:
    radial-gradient(circle at 50% 30%, rgba(251, 191, 36, 0.06), transparent 50%),
    linear-gradient(180deg, #fffdf8, #fff);
  border: 1px dashed #fdba74;
  text-align: center;
  color: var(--text-muted);
}

.empty-icon {
  width: 64px;
  height: 64px;
  color: #fdba74;
  margin-bottom: 16px;
}

.empty-title {
  font-size: 20px;
  font-weight: 700;
  color: #7c2d12;
  margin-bottom: 8px;
}

.empty-card > p {
  max-width: 320px;
  line-height: 1.6;
  margin: 0 0 4px;
}

.history-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 160px;
  border-radius: 16px;
  background: #fafafa;
  border: 1px dashed #e5e7eb;
  color: var(--text-muted);
  font-size: 13px;
  svg {
    color: #d1d5db;
  }
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}

.history-item {
  width: 100%;
  padding: 10px 12px;
  text-align: left;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  background: #fff;
  cursor: pointer;
  transition: all 0.18s ease;
  position: relative;
}

.history-item:hover {
  transform: translateY(-2px);
  border-color: #fdba74;
  box-shadow: 0 8px 24px rgba(120, 53, 15, 0.08);
}

.history-item--active {
  border-color: #f97316;
  background: linear-gradient(180deg, #fff7ed, #fff);
  box-shadow: 0 4px 16px rgba(249, 115, 22, 0.12);
}

.history-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.history-name {
  font-size: 14px;
  color: #111827;
}

.history-gender {
  display: inline-flex;
  align-items: center;
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  vertical-align: middle;
}

.history-gender--qian {
  background: #eff6ff;
  color: #2563eb;
}

.history-gender--kun {
  background: #fdf2f8;
  color: #db2777;
}

.history-delete {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 24px;
  height: 24px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
  color: #94a3b8;
  background: transparent;
  border: 1px solid transparent;
  transition: all 0.18s ease;
}

.history-delete:hover {
  color: #dc2626;
  border-color: #fecaca;
  background: #fef2f2;
}

.history-bazi {
  margin-top: 8px;
  color: #b45309;
  font-weight: 600;
  font-size: 14px;
}

.history-preview {
  margin-top: 8px;
  color: #475569;
  font-size: 13px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.history-meta {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--text-muted);
  font-size: 12px;
}

.dialog-header {
  display: flex;
  gap: 16px;
  align-items: center;
}

.dialog-header-icon {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: linear-gradient(135deg, #9a3412, #c2410c);
  svg {
    width: 24px;
    height: 24px;
    color: #fff;
  }
}

.dialog-header h3 {
  margin: 0;
  font-size: 20px;
  color: #111827;
}

.dialog-header p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 13px;
}

.bazi-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-card {
  padding: 20px 20px 10px;
  border-radius: 18px;
  background: #fafafa;
  border: 1px solid #e5e7eb;
}

.form-card-head {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 16px;
}

.form-card-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.form-card-dot--blue {
  background: #2563eb;
}

.form-card-dot--orange {
  background: #f97316;
}

.form-card-head strong {
  color: #111827;
  font-size: 15px;
}

.form-card-head span {
  color: var(--text-muted);
  font-size: 12px;
  margin-left: auto;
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
  padding: 24px 24px 0;
}

.bazi-form-dialog :deep(.el-dialog__body) {
  padding: 20px 24px 10px;
}

.bazi-form-dialog :deep(.el-dialog__footer) {
  padding: 12px 24px 24px;
}

@keyframes bounce {
  0%, 80%, 100% {
    transform: translateY(0);
    opacity: 0.5;
  }
  40% {
    transform: translateY(-6px);
    opacity: 1;
  }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 1100px) {
  .content-grid {
    grid-template-columns: 1fr;
  }

  .history-panel {
    position: static;
    max-height: none;
  }
}

@media (max-width: 768px) {
  .page-hero {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-body {
    flex-direction: column;
  }

  .panel-head {
    flex-direction: column;
  }

  .panel-head-left {
    flex-direction: column;
  }

  .message-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .composer {
    padding-right: 0;
  }

  .composer-actions {
    position: static;
    width: auto;
    margin-top: 10px;
    flex-direction: column-reverse;
    align-items: stretch;
  }

  .form-card-head {
    flex-wrap: wrap;
  }

  .chart-header {
    flex-direction: column;
    align-items: stretch;
  }

  .chart-overview {
    align-items: flex-start;
  }

  .chart-row {
    grid-template-columns: 1fr;
  }

  .pillars {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .meta-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chart-header-main {
    align-items: flex-start;
  }

  .pillar-gan,
  .pillar-zhi {
    font-size: 22px;
  }

  .inline-grid--two,
  .inline-grid--three,
  .wide-radio-group {
    grid-template-columns: 1fr;
  }

  .bubble {
    max-width: 90%;
  }
}
</style>
