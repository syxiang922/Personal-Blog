<template>
  <div class="notifications-page">
    <div class="page-header">
      <h2>通知管理</h2>
      <p class="page-desc">管理系统通知、站内信和消息推送</p>
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> 发送通知
      </el-button>
      <el-button @click="loadData">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <el-table :data="notifications" stripe v-loading="loading" class="admin-table">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="type" label="类型" width="120">
        <template #default="{ row }">
          <el-tag :type="typeTag(row.type)">{{ typeLabel(row.type) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="target" label="目标" width="120">
        <template #default="{ row }">
          <span>{{ row.target === 'all' ? '全体用户' : `用户 #${row.target}` }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'sent' ? 'success' : 'info'" size="small">
            {{ row.status === 'sent' ? '已发送' : '草稿' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-popconfirm title="确定删除该通知？" @confirm="handleDelete(row.id)">
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        @current-change="loadData"
      />
    </div>

    <!-- 创建/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑通知' : '发送通知'" width="600px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="请输入通知标题" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.type" placeholder="选择通知类型" style="width: 100%">
            <el-option label="系统通知" value="system" />
            <el-option label="活动通知" value="activity" />
            <el-option label="更新通知" value="update" />
            <el-option label="个人通知" value="personal" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标">
          <el-radio-group v-model="form.targetType">
            <el-radio value="all">全体用户</el-radio>
            <el-radio value="single">指定用户</el-radio>
          </el-radio-group>
          <el-input v-if="form.targetType === 'single'" v-model="form.target" placeholder="输入用户ID" style="margin-top: 10px" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="6" placeholder="请输入通知内容" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="draft">草稿</el-radio>
            <el-radio value="sent">立即发送</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const saving = ref(false)
const notifications = ref([])
const page = ref(1)
const pageSize = 20
const total = ref(0)
const dialogVisible = ref(false)
const isEdit = ref(false)

const form = ref({
  id: null,
  title: '',
  type: 'system',
  targetType: 'all',
  target: 'all',
  content: '',
  status: 'draft',
})

const typeLabel = (type) => {
  const map = { system: '系统', activity: '活动', update: '更新', personal: '个人' }
  return map[type] || type
}

const typeTag = (type) => {
  const map = { system: 'danger', activity: 'warning', update: 'success', personal: 'info' }
  return map[type] || ''
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-CN')
}

const loadData = async () => {
  loading.value = true
  try {
    // TODO: 调用API获取通知列表
    notifications.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  form.value = { id: null, title: '', type: 'system', targetType: 'all', target: 'all', content: '', status: 'draft' }
  dialogVisible.value = true
}

const openEdit = (row) => {
  isEdit.value = true
  form.value = { ...row, targetType: row.target === 'all' ? 'all' : 'single' }
  dialogVisible.value = true
}

const handleSave = async () => {
  saving.value = true
  try {
    // TODO: 调用API保存通知
    ElMessage.success(isEdit.value ? '更新成功' : '发送成功')
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (id) => {
  // TODO: 调用API删除通知
  ElMessage.success('删除成功')
  loadData()
}

onMounted(loadData)
</script>

<style scoped>
.notifications-page {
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

.toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
