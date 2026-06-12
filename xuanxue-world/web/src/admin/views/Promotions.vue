<template>
  <div class="promotions-page">
    <div class="page-header">
      <h2>推广管理</h2>
      <p class="page-desc">管理推广链接、佣金分成和邀请奖励</p>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon">🔗</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalLinks }}</span>
          <span class="stat-label">推广链接</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">👥</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalReferrals }}</span>
          <span class="stat-label">推广用户</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">💰</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalCommission }}</span>
          <span class="stat-label">累计佣金</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📊</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.conversionRate }}%</span>
          <span class="stat-label">转化率</span>
        </div>
      </div>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="推广链接" name="links">
        <div class="toolbar">
          <el-button type="primary" @click="openCreateLink">
            <el-icon><Plus /></el-icon> 创建推广链接
          </el-button>
        </div>

        <el-table :data="links" stripe v-loading="loading" class="admin-table">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="name" label="名称" min-width="150" />
          <el-table-column prop="code" label="推广码" width="120" />
          <el-table-column prop="url" label="推广链接" min-width="250" show-overflow-tooltip />
          <el-table-column prop="clicks" label="点击数" width="100" align="center" />
          <el-table-column prop="conversions" label="转化数" width="100" align="center" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
                {{ row.status === 'active' ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="copyLink(row.url)">复制</el-button>
              <el-button link type="primary" @click="openEditLink(row)">编辑</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="佣金记录" name="commissions">
        <el-table :data="commissions" stripe v-loading="loading" class="admin-table">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="userName" label="推广用户" width="120" />
          <el-table-column prop="referredUser" label="被推广用户" width="120" />
          <el-table-column prop="amount" label="佣金金额" width="120">
            <template #default="{ row }">
              <span class="amount">+{{ row.amount }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="类型" width="100">
            <template #default="{ row }">
              <el-tag size="small">{{ row.type === 'register' ? '注册' : '消费' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'paid' ? 'success' : 'warning'" size="small">
                {{ row.status === 'paid' ? '已结算' : '待结算' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="时间" width="180">
            <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="邀请排行" name="ranking">
        <el-table :data="ranking" stripe v-loading="loading" class="admin-table">
          <el-table-column type="index" label="排名" width="80" />
          <el-table-column prop="nickname" label="用户" min-width="120" />
          <el-table-column prop="referralCount" label="邀请人数" width="120" align="center" />
          <el-table-column prop="totalCommission" label="累计佣金" width="120" align="center" />
          <el-table-column prop="level" label="等级" width="100">
            <template #default="{ row }">
              <el-tag :type="levelTag(row.level)" size="small">{{ levelLabel(row.level) }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 创建/编辑推广链接弹窗 -->
    <el-dialog v-model="linkDialogVisible" :title="isEditLink ? '编辑推广链接' : '创建推广链接'" width="500px" destroy-on-close>
      <el-form :model="linkForm" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="linkForm.name" placeholder="请输入链接名称" />
        </el-form-item>
        <el-form-item label="目标页面">
          <el-select v-model="linkForm.targetPage" placeholder="选择目标页面" style="width: 100%">
            <el-option label="首页" value="/" />
            <el-option label="八字排盘" value="/bazi" />
            <el-option label="紫微斗数" value="/ziwei" />
            <el-option label="梅花易数" value="/meihua" />
          </el-select>
        </el-form-item>
        <el-form-item label="佣金比例">
          <el-input-number v-model="linkForm.commissionRate" :min="0" :max="100" :step="5" />
          <span style="margin-left: 8px">%</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="linkForm.status" active-value="active" inactive-value="inactive" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="linkDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveLink" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const saving = ref(false)
const activeTab = ref('links')
const links = ref([])
const commissions = ref([])
const ranking = ref([])
const linkDialogVisible = ref(false)
const isEditLink = ref(false)

const stats = ref({
  totalLinks: 0,
  totalReferrals: 0,
  totalCommission: 0,
  conversionRate: 0,
})

const linkForm = ref({
  id: null,
  name: '',
  targetPage: '/',
  commissionRate: 10,
  status: 'active',
})

const levelLabel = (level) => {
  const map = { 1: '普通', 2: '银牌', 3: '金牌', 4: '钻石' }
  return map[level] || '普通'
}

const levelTag = (level) => {
  const map = { 1: 'info', 2: '', 3: 'warning', 4: 'danger' }
  return map[level] || 'info'
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-CN')
}

const copyLink = (url) => {
  navigator.clipboard.writeText(url)
  ElMessage.success('链接已复制')
}

const loadData = async () => {
  loading.value = true
  try {
    // TODO: 调用API获取数据
    links.value = []
    commissions.value = []
    ranking.value = []
  } finally {
    loading.value = false
  }
}

const openCreateLink = () => {
  isEditLink.value = false
  linkForm.value = { id: null, name: '', targetPage: '/', commissionRate: 10, status: 'active' }
  linkDialogVisible.value = true
}

const openEditLink = (row) => {
  isEditLink.value = true
  linkForm.value = { ...row }
  linkDialogVisible.value = true
}

const handleSaveLink = async () => {
  saving.value = true
  try {
    // TODO: 调用API保存推广链接
    ElMessage.success(isEditLink.value ? '更新成功' : '创建成功')
    linkDialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.promotions-page {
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
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e8e8e8;
}

.stat-icon {
  font-size: 32px;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a1a;
}

.stat-label {
  font-size: 14px;
  color: #666;
}

.toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.amount {
  color: #52c41a;
  font-weight: 600;
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
