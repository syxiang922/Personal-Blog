<template>
  <div class="monitor-page">
    <div class="page-header">
      <h2>系统监控</h2>
      <p class="page-desc">服务器状态、API响应时间和错误率监控</p>
    </div>

    <div class="stats-grid">
      <div class="stat-card" :class="{ 'stat-danger': systemStatus.cpu > 80 }">
        <div class="stat-icon">💻</div>
        <div class="stat-info">
          <span class="stat-value">{{ systemStatus.cpu }}%</span>
          <span class="stat-label">CPU 使用率</span>
        </div>
        <div class="stat-bar">
          <div class="stat-bar__fill" :style="{ width: systemStatus.cpu + '%' }"></div>
        </div>
      </div>
      <div class="stat-card" :class="{ 'stat-danger': systemStatus.memory > 80 }">
        <div class="stat-icon">🧠</div>
        <div class="stat-info">
          <span class="stat-value">{{ systemStatus.memory }}%</span>
          <span class="stat-label">内存使用率</span>
        </div>
        <div class="stat-bar">
          <div class="stat-bar__fill" :style="{ width: systemStatus.memory + '%' }"></div>
        </div>
      </div>
      <div class="stat-card" :class="{ 'stat-danger': systemStatus.disk > 90 }">
        <div class="stat-icon">💾</div>
        <div class="stat-info">
          <span class="stat-value">{{ systemStatus.disk }}%</span>
          <span class="stat-label">磁盘使用率</span>
        </div>
        <div class="stat-bar">
          <div class="stat-bar__fill" :style="{ width: systemStatus.disk + '%' }"></div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">⏱️</div>
        <div class="stat-info">
          <span class="stat-value">{{ systemStatus.uptime }}</span>
          <span class="stat-label">运行时间</span>
        </div>
      </div>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="API 监控" name="api">
        <div class="toolbar">
          <el-button @click="loadApiStats">
            <el-icon><Refresh /></el-icon> 刷新
          </el-button>
          <el-select v-model="apiTimeRange" style="width: 120px">
            <el-option label="最近1小时" value="1h" />
            <el-option label="最近24小时" value="24h" />
            <el-option label="最近7天" value="7d" />
          </el-select>
        </div>

        <div class="api-stats-grid">
          <div class="api-stat-card">
            <div class="api-stat-title">总请求数</div>
            <div class="api-stat-value">{{ apiStats.totalRequests }}</div>
          </div>
          <div class="api-stat-card">
            <div class="api-stat-title">成功率</div>
            <div class="api-stat-value success">{{ apiStats.successRate }}%</div>
          </div>
          <div class="api-stat-card">
            <div class="api-stat-title">平均响应时间</div>
            <div class="api-stat-value">{{ apiStats.avgResponseTime }}ms</div>
          </div>
          <div class="api-stat-card">
            <div class="api-stat-title">错误数</div>
            <div class="api-stat-value danger">{{ apiStats.errorCount }}</div>
          </div>
        </div>

        <el-table :data="apiEndpoints" stripe v-loading="loading" class="admin-table">
          <el-table-column prop="endpoint" label="接口路径" min-width="200" />
          <el-table-column prop="method" label="方法" width="80">
            <template #default="{ row }">
              <el-tag :type="methodTag(row.method)" size="small">{{ row.method }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="requests" label="请求数" width="100" align="center" />
          <el-table-column prop="avgTime" label="平均耗时" width="100" align="center">
            <template #default="{ row }">
              <span :class="{ 'text-danger': row.avgTime > 1000 }">{{ row.avgTime }}ms</span>
            </template>
          </el-table-column>
          <el-table-column prop="errorRate" label="错误率" width="100" align="center">
            <template #default="{ row }">
              <span :class="{ 'text-danger': row.errorRate > 5 }">{{ row.errorRate }}%</span>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'normal' ? 'success' : 'danger'" size="small">
                {{ row.status === 'normal' ? '正常' : '异常' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="错误日志" name="errors">
        <el-table :data="errorLogs" stripe v-loading="loading" class="admin-table">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="level" label="级别" width="100">
            <template #default="{ row }">
              <el-tag :type="levelTag(row.level)" size="small">{{ row.level }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="message" label="错误信息" min-width="300" show-overflow-tooltip />
          <el-table-column prop="source" label="来源" width="150" />
          <el-table-column prop="count" label="出现次数" width="100" align="center" />
          <el-table-column prop="lastSeen" label="最近出现" width="180">
            <template #default="{ row }">{{ formatDate(row.lastSeen) }}</template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="服务状态" name="services">
        <el-table :data="services" stripe v-loading="loading" class="admin-table">
          <el-table-column prop="name" label="服务名称" min-width="150" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'running' ? 'success' : 'danger'" size="small">
                {{ row.status === 'running' ? '运行中' : '已停止' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="port" label="端口" width="100" />
          <el-table-column prop="uptime" label="运行时间" width="150" />
          <el-table-column prop="memory" label="内存占用" width="120" />
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button link type="primary" @click="restartService(row)">重启</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const activeTab = ref('api')
const apiTimeRange = ref('24h')

const systemStatus = ref({
  cpu: 45,
  memory: 62,
  disk: 78,
  uptime: '15天 8小时',
})

const apiStats = ref({
  totalRequests: 12580,
  successRate: 99.2,
  avgResponseTime: 156,
  errorCount: 98,
})

const apiEndpoints = ref([])
const errorLogs = ref([])
const services = ref([])

const methodTag = (method) => {
  const map = { GET: 'success', POST: 'primary', PUT: 'warning', DELETE: 'danger' }
  return map[method] || 'info'
}

const levelTag = (level) => {
  const map = { ERROR: 'danger', WARN: 'warning', INFO: 'info' }
  return map[level] || 'info'
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-CN')
}

const loadApiStats = async () => {
  loading.value = true
  try {
    // TODO: 调用API获取监控数据
    apiEndpoints.value = []
    errorLogs.value = []
    services.value = []
  } finally {
    loading.value = false
  }
}

const restartService = async (service) => {
  try {
    await ElMessageBox.confirm(`确定要重启 ${service.name} 服务吗？`, '提示', { type: 'warning' })
    // TODO: 调用API重启服务
    ElMessage.success('重启命令已发送')
  } catch {}
}

onMounted(loadApiStats)
</script>

<style scoped>
.monitor-page {
  padding: 0;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 700;
  color: #1a1a1a;
}

.page-desc {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  padding: 20px;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e8e8e8;
}

.stat-card.stat-danger {
  border-color: #f56c6c;
  background: #fef0f0;
}

.stat-icon {
  font-size: 28px;
  margin-bottom: 12px;
}

.stat-info {
  display: flex;
  flex-direction: column;
  margin-bottom: 12px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #1a1a1a;
}

.stat-label {
  font-size: 14px;
  color: #666;
}

.stat-bar {
  height: 6px;
  background: #e8e8e8;
  border-radius: 3px;
  overflow: hidden;
}

.stat-bar__fill {
  height: 100%;
  background: linear-gradient(90deg, #67c23a, #409eff);
  border-radius: 3px;
  transition: width 0.3s;
}

.stat-danger .stat-bar__fill {
  background: linear-gradient(90deg, #f56c6c, #e6a23c);
}

.toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.api-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.api-stat-card {
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  text-align: center;
}

.api-stat-title {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.api-stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1a1a1a;
}

.api-stat-value.success {
  color: #67c23a;
}

.api-stat-value.danger {
  color: #f56c6c;
}

.text-danger {
  color: #f56c6c;
}

@media (max-width: 768px) {
  .stats-grid,
  .api-stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
