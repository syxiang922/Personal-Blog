<template>
  <div class="dashboard">
    <div class="dashboard-header">
      <div>
        <h2 class="page-title">仪表盘</h2>
        <p class="dashboard-subtitle">今天是 {{ todayStr }}</p>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card" style="--card-bg: linear-gradient(135deg, #6366f1, #818cf8);">
        <div class="stat-icon">📄</div>
        <div class="stat-info">
          <span class="stat-value">{{ counts.articles }}</span>
          <span class="stat-label">文章数</span>
        </div>
        <router-link to="/admin/articles" class="stat-link">查看 →</router-link>
      </div>
      <div class="stat-card" style="--card-bg: linear-gradient(135deg, #8b5cf6, #a78bfa);">
        <div class="stat-icon">🔗</div>
        <div class="stat-info">
          <span class="stat-value">{{ counts.apis }}</span>
          <span class="stat-label">接口数</span>
        </div>
        <router-link to="/admin/apis" class="stat-link">查看 →</router-link>
      </div>
      <div class="stat-card" style="--card-bg: linear-gradient(135deg, #06b6d4, #22d3ee);">
        <div class="stat-icon">👥</div>
        <div class="stat-info">
          <span class="stat-value">{{ counts.members }}</span>
          <span class="stat-label">会员数</span>
        </div>
        <router-link to="/admin/members" class="stat-link">查看 →</router-link>
      </div>
      <div class="stat-card highlight-card" style="--card-bg: linear-gradient(135deg, #f59e0b, #fbbf24);">
        <div class="stat-icon">📊</div>
        <div class="stat-info">
          <span class="stat-value">{{ counts.logsToday }}</span>
          <span class="stat-label">今日调用</span>
        </div>
      </div>
    </div>

    <div class="stats-grid stats-grid-secondary">
      <div class="stat-card-sm">
        <span class="stat-sm-icon">💬</span>
        <div class="stat-sm-info">
          <span class="stat-sm-value">{{ counts.comments }}</span>
          <span class="stat-sm-label">评论</span>
        </div>
      </div>
      <div class="stat-card-sm">
        <span class="stat-sm-icon">👤</span>
        <div class="stat-sm-info">
          <span class="stat-sm-value">{{ counts.accounts }}</span>
          <span class="stat-sm-label">账号</span>
        </div>
      </div>
      <div class="stat-card-sm">
        <span class="stat-sm-icon">🤖</span>
        <div class="stat-sm-info">
          <span class="stat-sm-value">{{ counts.aiModels }}</span>
          <span class="stat-sm-label">AI 模型</span>
        </div>
      </div>
      <div class="stat-card-sm">
        <span class="stat-sm-icon">📋</span>
        <div class="stat-sm-info">
          <span class="stat-sm-value">{{ counts.logs }}</span>
          <span class="stat-sm-label">总日志</span>
        </div>
      </div>
    </div>

    <div class="dashboard-bottom">
      <div class="admin-card recent-logs-card">
        <div class="card-header">
          <h3>最近活动</h3>
          <router-link to="/admin/logs/api" class="card-header-link">全部日志 →</router-link>
        </div>
        <div class="log-list" v-loading="loading">
          <div v-for="log in recentLogs" :key="log.id" class="log-item">
            <span class="log-type-tag" :class="'log-type-' + (log.type || 'api')">{{ log.type || 'api' }}</span>
            <span class="log-detail">{{ log.detail || log.api?.name || '-' }}</span>
            <span class="log-meta">
              <span v-if="log.user?.nickname" class="log-user">{{ log.user.nickname }}</span>
              <span class="log-time">{{ formatTime(log.createdAt) }}</span>
            </span>
          </div>
          <el-empty v-if="!loading && recentLogs.length === 0" description="暂无活动记录" :image-size="80" />
        </div>
      </div>

      <div class="admin-card quick-actions-card">
        <h3 class="card-header">快捷操作</h3>
        <div class="actions-grid">
          <router-link to="/admin/articles" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #6366f1, #818cf8);">📄</span>
            <span class="action-label">文章管理</span>
          </router-link>
          <router-link to="/admin/apis" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #8b5cf6, #a78bfa);">🔗</span>
            <span class="action-label">接口管理</span>
          </router-link>
          <router-link to="/admin/ai-models" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #ec4899, #f472b6);">🤖</span>
            <span class="action-label">AI 模型</span>
          </router-link>
          <router-link to="/admin/comments" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #06b6d4, #22d3ee);">💬</span>
            <span class="action-label">评论管理</span>
          </router-link>
          <router-link to="/admin/members" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #10b981, #34d399);">👥</span>
            <span class="action-label">会员管理</span>
          </router-link>
          <router-link to="/admin/accounts" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #f59e0b, #fbbf24);">👤</span>
            <span class="action-label">账号管理</span>
          </router-link>
          <router-link to="/admin/config" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #64748b, #94a3b8);">⚙️</span>
            <span class="action-label">站点配置</span>
          </router-link>
          <router-link to="/admin/logs/api" class="action-item">
            <span class="action-icon" style="background: linear-gradient(135deg, #ef4444, #f87171);">📋</span>
            <span class="action-label">调用日志</span>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getDashboardStats } from '../../api'

const todayStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })

const loading = ref(false)
const counts = ref({
  articles: 0, apis: 0, members: 0, comments: 0,
  accounts: 0, roles: 0, aiModels: 0, logs: 0, logsToday: 0,
})
const recentLogs = ref([])

const formatTime = (t) => {
  if (!t) return ''
  const d = new Date(t)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) + ' ' + d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await getDashboardStats()
    if (res.code === 200) {
      counts.value = res.data.counts
      recentLogs.value = res.data.recentLogs || []
    }
  } catch {}
  loading.value = false
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.dashboard-header {
  margin-bottom: 24px;
}
.dashboard-header .page-title {
  margin-bottom: 4px;
}
.dashboard-subtitle {
  color: var(--text-secondary);
  font-size: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}
.stats-grid-secondary {
  margin-bottom: 24px;
}

.stat-card {
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 20px 24px;
  display: flex;
  align-items: center;
  gap: 14px;
  color: #fff;
  transition: var(--transition);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  position: relative;
  overflow: hidden;
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
}
.stat-card.highlight-card {
  box-shadow: 0 4px 16px rgba(245,158,11,0.3);
}

.stat-icon {
  font-size: 28px;
  width: 50px;
  height: 50px;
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
  flex: 1;
}
.stat-value {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
}
.stat-label {
  font-size: 13px;
  opacity: 0.85;
  margin-top: 2px;
}
.stat-link {
  position: absolute;
  right: 16px;
  top: 16px;
  font-size: 12px;
  color: rgba(255,255,255,0.7);
  text-decoration: none;
  transition: color 0.2s;
}
.stat-link:hover {
  color: #fff;
}

.stat-card-sm {
  background: #fff;
  border-radius: var(--radius);
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--border);
  transition: var(--transition);
}
.stat-card-sm:hover {
  box-shadow: var(--shadow-hover);
  border-color: var(--accent-light);
}
.stat-sm-icon {
  font-size: 24px;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8fafc;
  border-radius: var(--radius-sm);
}
.stat-sm-info {
  display: flex;
  flex-direction: column;
}
.stat-sm-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
  line-height: 1.2;
}
.stat-sm-label {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.dashboard-bottom {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  h3 {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
    margin: 0;
  }
}
.card-header-link {
  font-size: 13px;
  color: var(--primary);
  text-decoration: none;
  &:hover { color: var(--primary-light); }
}

.log-list {
  min-height: 200px;
}
.log-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f1f5f9;
  &:last-child { border-bottom: none; }
}
.log-type-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 500;
  flex-shrink: 0;
}
.log-type-api { background: #eef2ff; color: #6366f1; }
.log-type-xuanxue { background: #fef3c7; color: #92400e; }
.log-type-admin { background: #ecfdf5; color: #065f46; }
.log-type-external { background: #f1f5f9; color: #475569; }

.log-detail {
  flex: 1;
  font-size: 13px;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.log-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.log-user {
  font-size: 12px;
  color: var(--primary);
}
.log-time {
  font-size: 12px;
  color: var(--text-muted);
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}
.action-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  text-decoration: none;
  transition: var(--transition);
  &:hover {
    box-shadow: var(--shadow-hover);
    border-color: var(--accent-light);
    transform: translateY(-1px);
  }
}
.action-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}
.action-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text);
}

@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .dashboard-bottom { grid-template-columns: 1fr; }
  .actions-grid { grid-template-columns: repeat(4, 1fr); }
}
@media (max-width: 640px) {
  .stats-grid { grid-template-columns: 1fr; }
  .stats-grid-secondary { grid-template-columns: repeat(2, 1fr); }
  .actions-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
