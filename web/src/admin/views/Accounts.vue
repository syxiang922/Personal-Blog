<template>
  <div>
    <h2 class="page-title">账号管理</h2>
    <div class="admin-card">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增账号</el-button>
        <el-input v-model="search" placeholder="搜索用户名/昵称/手机号..." style="width: 260px" clearable @clear="loadData" @keyup.enter="loadData" />
      </div>
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="用户名" width="120">
          <template #default="{ row }">{{ row.username || '-' }}</template>
        </el-table-column>
        <el-table-column prop="nickname" label="昵称" width="120" />
        <el-table-column prop="phone" label="手机号" width="130">
          <template #default="{ row }">{{ row.phone || '-' }}</template>
        </el-table-column>
        <el-table-column label="角色" min-width="120">
          <template #default="{ row }">
            <el-tag v-if="row.role" :type="row.role.name === 'super_admin' ? 'danger' : 'primary'" size="small">
              {{ row.role.display_name }}
            </el-tag>
            <el-tag v-else type="info" size="small">未分配</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'" size="small">
              {{ row.status ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="warning" link size="small" @click="handleResetPwd(row)">重置密码</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="loadData" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑账号' : '新增账号'" width="520px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="可选，用于后台登录" />
        </el-form-item>
        <el-form-item label="昵称" required>
          <el-input v-model="form.nickname" />
        </el-form-item>
        <el-form-item label="密码" v-if="!form.id" required>
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role_id" placeholder="请选择角色" clearable style="width: 100%">
            <el-option v-for="r in roles" :key="r.id" :label="r.display_name" :value="r.id" />
          </el-select>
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
import { getAccounts, createAccount, updateAccount, deleteAccount, resetPassword, getRoles } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const list = ref([])
const roles = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 15
const total = ref(0)
const search = ref('')
const dialogVisible = ref(false)
const form = ref({})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAccounts({ page: page.value, pageSize, search: search.value })
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const loadRoles = async () => {
  const res = await getRoles()
  if (res.code === 200) roles.value = res.data.list || []
}

const handleAdd = () => {
  form.value = { username: '', nickname: '', password: '', phone: '', email: '', role_id: null, status: 1 }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  form.value = { ...row, role_id: row.role_id || row.role?.id || null }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (form.value.id) {
    await updateAccount(form.value.id, form.value)
  } else {
    await createAccount(form.value)
  }
  ElMessage.success('操作成功')
  dialogVisible.value = false
  loadData()
}

const handleResetPwd = async (row) => {
  await ElMessageBox.confirm('确定重置该账号的密码？将生成随机密码。', '提示', { type: 'warning' })
  const res = await resetPassword(row.id)
  if (res.code === 200) {
    ElMessageBox.alert(`新密码：${res.data.password}`, '密码重置成功', { confirmButtonText: '确定' })
  } else {
    ElMessage.error(res.msg)
  }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该账号？', '提示', { type: 'warning' })
  await deleteAccount(row.id)
  ElMessage.success('删除成功')
  loadData()
}

onMounted(() => { loadData(); loadRoles() })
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
  display: flex;
  justify-content: space-between;
  align-items: center;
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
