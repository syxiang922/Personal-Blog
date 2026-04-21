<template>
  <div class="dashboard">
    <h2 class="page-title">仪表盘</h2>
    <div class="stats-grid">
      <div class="stat-card" style="--card-color: #6366f1; --card-bg: linear-gradient(135deg, #6366f1, #818cf8);">
        <div class="stat-icon">📄</div>
        <div class="stat-info">
          <span class="stat-value">{{ articleCount }}</span>
          <span class="stat-label">文章数</span>
        </div>
      </div>
      <div class="stat-card" style="--card-color: #8b5cf6; --card-bg: linear-gradient(135deg, #8b5cf6, #a78bfa);">
        <div class="stat-icon">🔗</div>
        <div class="stat-info">
          <span class="stat-value">{{ apiCount }}</span>
          <span class="stat-label">接口数</span>
        </div>
      </div>
      <div class="stat-card" style="--card-color: #06b6d4; --card-bg: linear-gradient(135deg, #06b6d4, #22d3ee);">
        <div class="stat-icon">📊</div>
        <div class="stat-info">
          <span class="stat-value">{{ todayCalls }}</span>
          <span class="stat-label">今日调用</span>
        </div>
      </div>
      <div class="stat-card" style="--card-color: #10b981; --card-bg: linear-gradient(135deg, #10b981, #34d399);">
        <div class="stat-icon">📈</div>
        <div class="stat-info">
          <span class="stat-value">{{ totalCalls }}</span>
          <span class="stat-label">总调用</span>
        </div>
      </div>
    </div>

    <div class="welcome-card">
      <div class="welcome-content">
        <h3>👋 欢迎回来，管理员</h3>
        <p>今天是 {{ new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getArticles, getAdminApis, getLogStats } from '../../api'

const articleCount = ref(0)
const apiCount = ref(0)
const todayCalls = ref(0)
const totalCalls = ref(0)

onMounted(async () => {
  const [articles, apis, stats] = await Promise.all([
    getArticles({ pageSize: 1 }),
    getAdminApis({ pageSize: 1 }),
    getLogStats().catch(() => ({ data: {} })),
  ])
  if (articles.code === 200) articleCount.value = articles.data.total
  if (apis.code === 200) apiCount.value = apis.data.total
  if (stats.code === 200) {
    todayCalls.value = stats.data.today || 0
    totalCalls.value = stats.data.total || 0
  }
})
</script>

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 24px;
  color: var(--text);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  color: #fff;
  transition: var(--transition);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
}

.stat-icon {
  font-size: 32px;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.2);
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}

.stat-info {
  display: flex;
  flex-direction: column;
}
.stat-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}
.stat-label {
  font-size: 13px;
  opacity: 0.85;
  margin-top: 2px;
}

.welcome-card {
  background: #fff;
  border-radius: var(--radius);
  padding: 28px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}
.welcome-content h3 {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 6px;
  color: var(--text);
}
.welcome-content p {
  color: var(--text-secondary);
  font-size: 14px;
}

@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 640px) {
  .stats-grid { grid-template-columns: 1fr; }
}
</style>
