<template>
  <div>
    <div class="detail-topbar">
      <div>
        <h2 class="page-title">玄学日志详情</h2>
        <p class="detail-subtitle">按轮次查看命盘首问、后续追问与 AI 回复</p>
      </div>
      <el-button @click="goBack">返回列表</el-button>
    </div>

    <div class="detail-page" v-loading="loading">
      <template v-if="detail">
        <div class="detail-hero">
          <div class="detail-hero-main">
            <div class="detail-hero-kicker">XUANXUE SESSION</div>
            <div class="detail-hero-title">
              {{ detail.xuanxueLog?.name || '未命名命盘' }}
              <span class="detail-hero-title-sub">的命理问答</span>
            </div>
            <div class="detail-hero-meta">
              <span>{{ detail.user?.nickname || '匿名用户' }}</span>
              <span>{{ detail.xuanxueLog?.birthDate || '-' }}</span>
              <span>{{ formatTime(detail.createdAt) }}</span>
            </div>
          </div>
          <div class="detail-hero-stats">
            <div class="detail-stat">
              <div class="detail-stat-label">追问次数</div>
              <div class="detail-stat-value">{{ detail.xuanxueLog?.followupCount || 0 }}</div>
            </div>
            <div class="detail-stat">
              <div class="detail-stat-label">AI 回复</div>
              <div class="detail-stat-value">{{ detail.xuanxueLog?.aiGenerateCount || 0 }}</div>
            </div>
          </div>
        </div>

        <div class="detail-overview">
          <div class="detail-card">
            <div class="detail-card-label">命盘</div>
            <div class="detail-card-value">{{ detail.xuanxueLog?.name || '未命名命盘' }}</div>
          </div>
          <div class="detail-card">
            <div class="detail-card-label">命盘生日</div>
            <div class="detail-card-value">{{ detail.xuanxueLog?.birthDate || '-' }}</div>
          </div>
          <div class="detail-card full">
            <div class="detail-card-label">命盘八字</div>
            <div class="detail-card-value detail-bazi">{{ detail.xuanxueLog?.bazi || '-' }}</div>
          </div>
        </div>

        <div class="qa-section">
          <div class="qa-section-head">
            <div class="qa-section-title">命理问答</div>
            <div class="qa-section-tip">首问和追问会按保存顺序与 AI 回复配对展示</div>
          </div>
          <div v-if="qaPairs.length" class="qa-timeline">
            <div v-for="item in qaPairs" :key="`${detail.id}_${item.index}`" class="qa-pair">
              <div class="qa-turn-chip">第 {{ item.index }} 轮</div>
              <div class="qa-bubble question">
                <div class="qa-role">问 {{ item.index }}</div>
                <div class="qa-text">{{ item.question }}</div>
              </div>
              <div class="qa-bubble answer">
                <div class="qa-role">答 {{ item.index }}</div>
                <div class="qa-text">{{ item.answer }}</div>
              </div>
            </div>
          </div>
          <div v-else class="detail-empty">暂无问答记录</div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getBaziHistoryDetail, getXuanxueLogDetail } from '../../api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const detail = ref(null)

const formatTime = (t) => {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { hour12: false })
}

const normalizeRoundsFromMessages = (messages = []) => {
  const rounds = []
  let pendingRound = null

  messages.forEach(item => {
    const content = String(item?.content || '').trim()
    if (!content || item?.loading) return

    if (item?.role === 'user') {
      if (pendingRound) rounds.push(pendingRound)
      pendingRound = {
        index: rounds.length + 1,
        question: content,
        answer: '',
      }
      return
    }

    if (item?.role === 'assistant') {
      if (!pendingRound) {
        rounds.push({
          index: rounds.length + 1,
          question: '',
          answer: content,
        })
        return
      }

      pendingRound.answer = pendingRound.answer
        ? `${pendingRound.answer}\n\n${content}`
        : content
    }
  })

  if (pendingRound) rounds.push(pendingRound)
  return rounds
}

const adaptHistoryDetail = (payload) => {
  const data = payload?.data || {}
  const aiSession = data.aiSession || {}
  const displayMessages = Array.isArray(aiSession.displayMessages) ? aiSession.displayMessages : []
  const userMessages = displayMessages.filter(item => item?.role === 'user' && item?.content)
  const assistantMessages = displayMessages.filter(item => item?.role === 'assistant' && item?.content && !item?.loading)
  const hasChartQuestion = userMessages.length > 0 && assistantMessages.length > userMessages.length

  return {
    id: data.id,
    createdAt: data.createdAt,
    user: null,
    xuanxueLog: {
      name: data.name || '',
      birthDate: data.solar
        ? `${data.solar.year}-${String(data.solar.month).padStart(2, '0')}-${String(data.solar.day).padStart(2, '0')}`
        : '-',
      bazi: data.bazi
        ? `${data.bazi.year?.gan || ''}${data.bazi.year?.zhi || ''} ${data.bazi.month?.gan || ''}${data.bazi.month?.zhi || ''} ${data.bazi.day?.gan || ''}${data.bazi.day?.zhi || ''} ${data.bazi.hour?.gan || ''}${data.bazi.hour?.zhi || ''}`.trim()
        : '-',
      followupCount: hasChartQuestion ? Math.max(userMessages.length - 1, 0) : userMessages.length,
      aiGenerateCount: assistantMessages.length,
      conversationRounds: normalizeRoundsFromMessages(displayMessages),
    },
  }
}

const qaPairs = computed(() => {
  const row = detail.value
  const rounds = Array.isArray(row?.xuanxueLog?.conversationRounds) ? row.xuanxueLog.conversationRounds : []
  return rounds.map((item, index) => ({
    index: item?.index || index + 1,
    question: item?.question || '本轮未记录提问内容',
    answer: item?.answer || '本轮未记录 AI 回复内容',
  }))
})

const loadDetail = async () => {
  loading.value = true
  try {
    const res = await getXuanxueLogDetail(route.params.id)
    if (res.code === 200) {
      detail.value = res.data
      return
    }
    ElMessage.error(res.msg || '加载详情失败')
    goBack()
  } catch (error) {
    if (error?.response?.status === 404) {
      try {
        const fallback = await getBaziHistoryDetail(route.params.id)
        if (fallback.code === 200) {
          detail.value = adaptHistoryDetail(fallback)
          return
        }
        ElMessage.error(fallback.msg || '加载详情失败')
      } catch (fallbackError) {
        ElMessage.error(fallbackError.message || '加载详情失败')
      }
    } else {
      ElMessage.error(error.message || '加载详情失败')
    }
    goBack()
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.push('/admin/logs/xuanxue')
}

onMounted(loadDetail)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.detail-topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.detail-subtitle {
  margin: 4px 0 0;
  color: #64748b;
}

.detail-page {
  min-height: 320px;
}

.detail-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 14px;
  margin-bottom: 16px;
  padding: 18px 20px;
  border-radius: 20px;
  background:
    radial-gradient(circle at top right, rgba(251, 191, 36, 0.28), transparent 34%),
    linear-gradient(135deg, #fff7ed 0%, #ffffff 58%, #f8fafc 100%);
  border: 1px solid #fde68a;
}

.detail-hero-kicker {
  display: inline-flex;
  margin-bottom: 10px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
  color: #c2410c;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.detail-hero-title {
  color: #111827;
  font-size: 24px;
  font-weight: 800;
  line-height: 1.25;
}

.detail-hero-title-sub {
  margin-left: 6px;
  color: #92400e;
  font-size: 16px;
  font-weight: 600;
}

.detail-hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.detail-hero-meta span {
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #475569;
  font-size: 12px;
  border: 1px solid #e2e8f0;
}

.detail-hero-stats {
  display: grid;
  gap: 10px;
}

.detail-stat {
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid #e2e8f0;
}

.detail-stat-label {
  margin-bottom: 6px;
  color: #64748b;
  font-size: 12px;
}

.detail-stat-value {
  color: #b45309;
  font-size: 28px;
  font-weight: 800;
  line-height: 1;
}

.detail-overview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.detail-card {
  padding: 15px 16px;
  border-radius: 14px;
  border: 1px solid #e8edf5;
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04);
}

.detail-card.full {
  grid-column: 1 / -1;
}

.detail-card-label {
  margin-bottom: 6px;
  color: #64748b;
  font-size: 12px;
}

.detail-card-value {
  color: #1e293b;
  font-weight: 600;
  line-height: 1.7;
}

.detail-bazi {
  font-family: "Microsoft YaHei UI", "PingFang SC", sans-serif;
  color: #92400e;
  font-weight: 600;
}

.qa-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.qa-section-title {
  color: #92400e;
  font-size: 15px;
  font-weight: 800;
}

.qa-section-tip {
  color: #94a3b8;
  font-size: 12px;
}

.qa-timeline {
  display: grid;
  gap: 16px;
}

.qa-pair {
  display: grid;
  gap: 12px;
}

.qa-turn-chip {
  justify-self: center;
  padding: 4px 12px;
  border-radius: 999px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  color: #92400e;
  font-size: 12px;
  font-weight: 700;
}

.qa-bubble {
  max-width: 88%;
  padding: 14px 16px;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.05);
}

.qa-bubble.question {
  justify-self: start;
  background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
}

.qa-bubble.answer {
  justify-self: end;
  background: linear-gradient(180deg, #fffdf8 0%, #ffffff 100%);
  border-color: #fde68a;
}

.qa-role {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 700;
  color: #6366f1;
}

.qa-bubble.answer .qa-role {
  color: #b45309;
}

.qa-text {
  color: #334155;
  line-height: 1.9;
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-empty {
  color: #94a3b8;
  font-size: 13px;
}

@media (max-width: 900px) {
  .detail-topbar {
    align-items: stretch;
    flex-direction: column;
  }

  .detail-hero {
    grid-template-columns: 1fr;
  }

  .detail-overview {
    grid-template-columns: 1fr;
  }

  .qa-section-head {
    align-items: flex-start;
    flex-direction: column;
  }

  .qa-bubble {
    max-width: 100%;
  }
}
</style>
