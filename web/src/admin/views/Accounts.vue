<template>
  <div>
    <h2 class="page-title">账号管理</h2>
    <div class="admin-card">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增账号</el-button>
        <div class="toolbar-search">
          <el-icon class="search-icon"><Search /></el-icon>
          <el-input
            v-model="search"
            placeholder="搜索用户名 / 昵称 / 手机号"
            style="width: 260px"
            clearable
            @clear="loadData"
            @keyup.enter="loadData"
          />
        </div>
      </div>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="用户名" width="130">
          <template #default="{ row }">{{ row.username || '-' }}</template>
        </el-table-column>
        <el-table-column prop="nickname" label="昵称" width="130" />
        <el-table-column prop="phone" label="手机号" width="140">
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
        <el-table-column prop="status" label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'" size="small">
              {{ row.status ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="排盘总额度" width="140">
          <template #default="{ row }">
            <span class="quota-display">{{ row.xuanxue_chart_used_total ?? row.xuanxue_chart_used_today ?? 0 }}/{{ row.xuanxue_daily_chart_limit || '∞' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="追问总额度" width="140">
          <template #default="{ row }">
            <span class="quota-display">{{ row.xuanxue_followup_used_total ?? row.xuanxue_followup_used_today ?? 0 }}/{{ row.xuanxue_daily_followup_limit || '∞' }}</span>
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
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="loadData"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑账号' : '新增账号'" width="560px" destroy-on-close>
      <el-form :model="form" label-width="96px">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="可选，用于登录" />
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
            <el-option v-for="role in roles" :key="role.id" :label="role.display_name" :value="role.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>

        <el-divider content-position="left">额度设置</el-divider>

        <el-form-item label="排盘总额度">
          <el-input-number v-model="form.xuanxue_daily_chart_limit" :min="0" :step="1" style="width: 100%" />
          <div class="field-tip">0 表示不限制</div>
        </el-form-item>
        <el-form-item label="追问总额度">
          <el-input-number v-model="form.xuanxue_daily_followup_limit" :min="0" :step="1" style="width: 100%" />
          <div class="field-tip">0 表示不限制</div>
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
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { createAccount, deleteAccount, getAccounts, getRoles, resetPassword, updateAccount } from '../../api'

const list = ref([])
const roles = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 15
const total = ref(0)
const search = ref('')
const dialogVisible = ref(false)
const form = ref({})
const submitting = ref(false)

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAccounts({ page: page.value, pageSize, search: search.value })
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    } else {
      ElMessage.error(res.msg || '加载账号列表失败')
    }
  } finally {
    loading.value = false
  }
}

const loadRoles = async () => {
  const res = await getRoles()
  if (res.code === 200) {
    roles.value = res.data.list || []
  } else {
    ElMessage.error(res.msg || '加载角色失败')
  }
}

const createEmptyForm = () => ({
  username: '',
  nickname: '',
  password: '',
  phone: '',
  email: '',
  role_id: null,
  status: 1,
  xuanxue_daily_chart_limit: 2,
  xuanxue_daily_followup_limit: 2,
})

const handleAdd = () => {
  form.value = createEmptyForm()
  dialogVisible.value = true
}

const handleEdit = row => {
  form.value = {
    ...createEmptyForm(),
    ...row,
    role_id: row.role_id || row.role?.id || null,
    xuanxue_daily_chart_limit: row.xuanxue_daily_chart_limit ?? 2,
    xuanxue_daily_followup_limit: row.xuanxue_daily_followup_limit ?? 2,
  }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (submitting.value) return
  if (!form.value.nickname?.trim()) return ElMessage.warning('请输入昵称')
  if (!form.value.id && !form.value.password?.trim()) return ElMessage.warning('请输入密码')

  submitting.value = true
  try {
    const res = form.value.id
      ? await updateAccount(form.value.id, form.value)
      : await createAccount(form.value)

    if (res.code !== 200) {
      return ElMessage.error(res.msg || '保存失败')
    }

    ElMessage.success(form.value.id ? '更新成功' : '创建成功')
    dialogVisible.value = false
    await loadData()
  } finally {
    submitting.value = false
  }
}

const handleResetPwd = async row => {
  await ElMessageBox.confirm('确定重置该账号的密码？将生成随机密码。', '提示', { type: 'warning' })
  const res = await resetPassword(row.id)
  if (res.code === 200) {
    ElMessageBox.alert(`新密码：${res.data.password}`, '密码重置成功', { confirmButtonText: '确定' })
  } else {
    ElMessage.error(res.msg || '重置密码失败')
  }
}

const handleDelete = async row => {
  await ElMessageBox.confirm('确定删除该账号？', '提示', { type: 'warning' })
  const res = await deleteAccount(row.id)
  if (res.code !== 200) {
    return ElMessage.error(res.msg || '删除失败')
  }
  ElMessage.success('删除成功')
  await loadData()
}

onMounted(() => {
  loadData()
  loadRoles()
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.quota-display {
  font-weight: 600;
  font-size: 14px;
  color: #1e293b;
}

.field-tip {
  font-size: 12px;
  color: var(--text-muted);
}
</style>