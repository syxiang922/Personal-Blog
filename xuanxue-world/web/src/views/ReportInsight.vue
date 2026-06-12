<template>
  <div class="report-insight-page" v-loading="loading">
    <section class="report-insight-shell" v-if="insight">
      <header class="insight-hero">
        <div class="insight-hero__copy">
          <span class="insight-kicker">AI 命理解析</span>
          <h1>{{ insight.title }}</h1>
          <p>{{ insight.summary }}</p>

          <div class="insight-meta">
            <span>{{ insight.subjectName }}</span>
            <span>{{ insight.typeLabel }}</span>
            <span>{{ insight.birthDate }} {{ insight.birthHour }}</span>
          </div>
        </div>

        <div class="insight-hero__side">
          <div class="side-label">档案主人</div>
          <strong>{{ insight.ownerName }}</strong>
          <span>生成于 {{ formatDateTime(insight.createdAt) }}</span>
        </div>
      </header>

      <section class="insight-body">
        <article v-for="section in insight.sections" :key="section.title" class="insight-card">
          <div class="insight-card__rail"></div>
          <div class="insight-card__content">
            <h2>{{ section.title }}</h2>
            <p>{{ section.content }}</p>
          </div>
        </article>
      </section>

      <footer class="insight-footer">
        本页内容基于已生成的命理数据整理，仅供文化研究与娱乐参考，请勿将其视为现实决策的唯一依据。
      </footer>
    </section>

    <section v-else class="insight-empty">
      <div class="insight-empty__icon">◎</div>
      <h2>这份命理解析暂时不存在</h2>
      <p>可能还没有生成，或分享链接已经失效。</p>
      <router-link to="/admin/reports" class="back-btn">返回报告一览</router-link>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getInsightById, getStoredShares, markShareReceived } from '../utils/reportInsight'

const route = useRoute()
const loading = ref(false)
const insight = ref(null)

const formatDateTime = value => (value ? new Date(value).toLocaleString('zh-CN') : '--')

onMounted(() => {
  loading.value = true
  try {
    insight.value = getInsightById(route.params.id)
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    const shareId = route.query.share
    if (shareId && user?.id && insight.value) {
      const shareMap = getStoredShares()
      const shareRecord = shareMap[shareId]
      if (shareRecord && String(shareRecord.ownerId || '') !== String(user.id)) {
        markShareReceived(shareId, String(user.id))
      }
    }
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.report-insight-page {
  min-height: calc(100vh - 64px);
  padding: 36px 0 56px;
  background:
    radial-gradient(circle at top left, rgba(122, 92, 255, 0.08), transparent 24%),
    linear-gradient(180deg, #fdfcff 0%, #f8f6ff 100%);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.report-insight-shell,
.insight-empty {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 20px;
}

.insight-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 18px;
  margin-bottom: 22px;
  padding: 28px 30px;
  border-radius: 18px;
  border: 1px solid #eadffb;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 30px rgba(122, 92, 255, 0.06);
}

.insight-kicker {
  display: inline-flex;
  color: #7a5cff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.insight-hero h1 {
  margin: 10px 0 12px;
  color: #2f2458;
  font-size: 34px;
  line-height: 1.2;
}

.insight-hero p,
.insight-footer,
.insight-empty p {
  margin: 0;
  color: #7f789b;
  line-height: 1.9;
  font-size: 14px;
}

.insight-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.insight-meta span,
.insight-hero__side span {
  height: 32px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: #f4f0ff;
  color: #766c97;
  font-size: 12px;
}

.insight-hero__side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(250, 247, 255, 0.95), rgba(255, 255, 255, 0.9));
  border: 1px solid #eadffb;
}

.side-label {
  color: #b08a70;
  font-size: 12px;
  font-weight: 700;
}

.insight-hero__side strong {
  color: #2f2458;
  font-size: 24px;
}

.insight-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.insight-card {
  display: grid;
  grid-template-columns: 4px minmax(0, 1fr);
  overflow: hidden;
  border-radius: 16px;
  border: 1px solid #eadffb;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 26px rgba(122, 92, 255, 0.04);
}

.insight-card__rail {
  background: linear-gradient(180deg, #7a5cff, #bb9aff);
}

.insight-card__content {
  padding: 22px 24px;
}

.insight-card h2 {
  margin: 0 0 10px;
  color: #2f2458;
  font-size: 22px;
}

.insight-card p {
  margin: 0;
  color: #5e5876;
  line-height: 1.95;
  font-size: 14px;
}

.insight-footer {
  padding: 20px 6px 0;
  text-align: center;
}

.insight-empty {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.insight-empty__icon {
  width: 60px;
  height: 60px;
  margin-bottom: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 18px;
  border: 1px solid #e4d9f8;
  color: #a99ccf;
  font-size: 26px;
}

.insight-empty h2 {
  margin: 0 0 10px;
  color: #2f2458;
  font-size: 26px;
}

.back-btn {
  margin-top: 16px;
  min-width: 132px;
  height: 40px;
  padding: 0 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #7a5cff;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
}

@media (max-width: 768px) {
  .insight-hero {
    grid-template-columns: 1fr;
    padding: 22px 18px;
  }

  .insight-hero h1 {
    font-size: 28px;
  }

  .insight-card__content {
    padding: 18px;
  }
}
</style>
