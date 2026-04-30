<template>
  <div>
    <h2 class="page-title">角色管理</h2>
    <div class="admin-card">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增角色</el-button>
        <span></span>
      </div>
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="name" label="角色标识" width="140" />
        <el-table-column prop="display_name" label="角色名称" width="140" />
        <el-table-column prop="sort_order" label="排序" width="70" />
        <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
        <el-table-column label="用户数" width="80">
          <template #default="{ row }">{{ row.user_count || 0 }}</template>
        </el-table-column>
        <el-table-column label="权限" min-width="280">
          <template #default="{ row }">
            <el-tag v-for="p in (row.permissions || [])" :key="p" size="small" class="perm-tag">
              {{ permMap[p] || p }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'" size="small">
              {{ row.status ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)" :disabled="row.name === 'super_admin'">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑角色' : '新增角色'" width="620px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item label="标识" required>
          <el-input v-model="form.name" placeholder="英文标识，如 editor" :disabled="form.name === 'super_admin'" />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.display_name" placeholder="如：编辑" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" :max="999" />
        </el-form-item>
        <el-form-item label="权限">
          <el-checkbox-group v-model="form.permissions">
            <el-row :gutter="0">
              <el-col :span="8" v-for="p in allPermissions" :key="p.value">
                <el-checkbox :value="p.value" :label="p.label" />
              </el-col>
            </el-row>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getRoles, createRole, updateRole, deleteRole } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const allPermissions = [
  { value: 'dashboard', label: '仪表盘' },
  { value: 'article', label: '文章管理' },
  { value: 'api', label: '接口管理' },
  { value: 'comment', label: '评论管理' },
  { value: 'menu', label: '菜单管理' },
  { value: 'member', label: '会员管理' },
  { value: 'log', label: '调用日志' },
  { value: 'config', label: '站点配置' },
  { value: 'account', label: '账号管理' },
  { value: 'role', label: '角色管理' },
  { value: 'xuanxue', label: '玄学世界' },
  { value: 'bazi', label: '八字解析' },
  { value: 'meihua', label: '梅花解析' },
  { value: 'liuyao', label: '六爻解析' },
  { value: 'ziwei', label: '紫微解析' },
  { value: 'life', label: 'AI人生模拟' },
]

const permMap = {}
allPermissions.forEach(p => { permMap[p.value] = p.label })

const list = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const submitting = ref(false)
const form = ref({})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getRoles()
    if (res.code === 200) list.value = res.data.list || []
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  form.value = { name: '', display_name: '', description: '', permissions: [], status: 1, sort_order: 0 }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  form.value = { ...row, permissions: [...(row.permissions || [])] }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.value.name || !form.value.display_name) {
    return ElMessage.warning('请填写角色标识和名称')
  }
  submitting.value = true
  try {
    let res
    if (form.value.id) {
      res = await updateRole(form.value.id, form.value)
    } else {
      res = await createRole(form.value)
    }
    if (res.code === 200) {
      ElMessage.success('操作成功')
      dialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } catch (e) {
    ElMessage.error('操作失败')
  }
  submitting.value = false
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该角色？删除前请确保该角色下无用户。', '提示', { type: 'warning' })
  const res = await deleteRole(row.id)
  if (res.code === 200) {
    ElMessage.success('删除成功')
    loadData()
  } else {
    ElMessage.error(res.msg)
  }
}

onMounted(loadData)
</script>

<style scoped>
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 20px; color: var(--text); }
.admin-card { background: #fff; border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow); border: 1px solid var(--border); }
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 20px; }
.perm-tag { margin: 2px 4px 2px 0; }
:deep(.el-table) { border-radius: var(--radius-sm); overflow: hidden; }
:deep(.el-table th.el-table__cell) { background: #f8fafc !important; color: var(--text) !important; font-weight: 600 !important; }
:deep(.el-dialog) { border-radius: var(--radius) !important; }
:deep(.el-dialog__header) { border-bottom: 1px solid var(--border); padding-bottom: 16px; }
</style>
