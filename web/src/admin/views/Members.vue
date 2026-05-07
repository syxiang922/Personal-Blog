<template>
  <div>
    <h2 class="page-title">会员管理</h2>
    <div class="admin-card">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增会员</el-button>
      </div>
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="name" label="名称" min-width="120" />
        <el-table-column prop="ip" label="IP" width="140" />
        <el-table-column label="接口" min-width="120">
          <template #default="{ row }">
            {{ row.api?.name || '全部接口' }}
          </template>
        </el-table-column>
        <el-table-column prop="daily_limit" label="每日限制" width="100" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="过期时间" width="170">
          <template #default="{ row }">
            {{ row.expire_at ? formatTime(row.expire_at) : '永久' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="loadData" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑会员' : '新增会员'" width="500px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="form.name" placeholder="会员名称" />
        </el-form-item>
        <el-form-item label="IP">
          <el-input v-model="form.ip" placeholder="IP地址" />
        </el-form-item>
        <el-form-item label="接口">
          <el-select v-model="form.api_id" placeholder="选择接口（留空为全部）" clearable style="width: 100%">
            <el-option v-for="api in apis" :key="api.id" :label="api.name" :value="api.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="每日限制">
          <el-input-number v-model="form.daily_limit" :min="1" :max="100000" style="width: 100%" />
        </el-form-item>
        <el-form-item label="过期时间">
          <el-date-picker v-model="form.expire_at" type="datetime" placeholder="留空为永久" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getMembers, createMember, updateMember, deleteMember, getApis } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const list = ref([])
const apis = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 15
const total = ref(0)
const dialogVisible = ref(false)
const form = ref({})

const formatTime = (t) => {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { hour12: false })
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getMembers({ page: page.value, pageSize })
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const loadApis = async () => {
  try {
    const res = await getApis({ pageSize: 100 })
    if (res.code === 200) apis.value = res.data.list || []
  } catch (e) {}
}

const handleAdd = () => {
  form.value = { name: '', ip: '', api_id: null, daily_limit: 5000, expire_at: null, status: 1 }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  form.value = { ...row }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.value.ip) {
    return ElMessage.warning('请填写IP地址')
  }
  if (form.value.id) {
    await updateMember(form.value.id, form.value)
  } else {
    await createMember(form.value)
  }
  ElMessage.success('操作成功')
  dialogVisible.value = false
  loadData()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该会员？', '提示', { type: 'warning' })
  await deleteMember(row.id)
  ElMessage.success('删除成功')
  loadData()
}

onMounted(() => {
  loadData()
  loadApis()
})
</script>

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 24px;
  color: var(--text);
}
.admin-card {
  background: #fff;
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}
.toolbar {
  margin-bottom: 20px;
}
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
:deep(.el-table) {
  border-radius: var(--radius-sm);
  overflow: hidden;
}
:deep(.el-table th.el-table__cell) {
  background: #f8fafc !important;
  color: var(--text) !important;
  font-weight: 600 !important;
}
:deep(.el-dialog) {
  border-radius: var(--radius) !important;
}
:deep(.el-dialog__header) {
  border-bottom: 1px solid var(--border);
  padding-bottom: 16px;
  margin-bottom: 16px;
}
</style>
