<template>
  <div>
    <h2 class="page-title">菜单管理</h2>
    <div class="admin-card">
      <div class="toolbar">
        <div class="toolbar-left">
          <el-radio-group v-model="menuType" @change="loadData">
            <el-radio-button value="front">前台菜单</el-radio-button>
            <el-radio-button value="admin">后台菜单</el-radio-button>
          </el-radio-group>
        </div>
        <el-button type="primary" @click="handleAdd()">新增菜单</el-button>
      </div>
      <el-table :data="treeData" v-loading="loading" row-key="id" :tree-props="{ children: 'children', hasChildren: 'hasChildren' }" default-expand-all>
        <el-table-column prop="name" label="菜单名称" min-width="200">
          <template #default="{ row }">
            <span>{{ row.name }}</span>
            <el-tag v-if="row.is_group" size="small" type="info" class="group-tag">分组</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路径" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <code v-if="row.path" class="path-code">{{ row.path }}</code>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="icon" label="图标" width="100">
          <template #default="{ row }">
            <span v-if="row.icon">{{ row.icon }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="权限" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.permission" size="small">{{ row.permission }}</el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="70" />
        <el-table-column label="可见" width="70">
          <template #default="{ row }">
            <el-tag :type="row.is_visible ? 'success' : 'info'" size="small">{{ row.is_visible ? '是' : '否' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleAdd(row)">添加子菜单</el-button>
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑菜单' : '新增菜单'" width="520px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="菜单名称" />
        </el-form-item>
        <el-form-item label="上级菜单">
          <el-select v-model="form.parent_id" placeholder="无（顶级菜单）" clearable style="width:100%">
            <el-option v-for="m in parentOptions" :key="m.id" :label="m.name" :value="m.sort_order" />
          </el-select>
        </el-form-item>
        <el-form-item label="路径">
          <el-input v-model="form.path" placeholder="如：/admin/articles，分组留空" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.icon" placeholder="如：HomeOutlined" />
        </el-form-item>
        <el-form-item label="权限标识" v-if="menuType === 'admin'">
          <el-input v-model="form.permission" placeholder="如：article，分组可不填" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" />
        </el-form-item>
        <el-form-item label="是否分组" v-if="menuType === 'admin'">
          <el-switch v-model="form.is_group" />
        </el-form-item>
        <el-form-item label="可见">
          <el-switch v-model="form.is_visible" />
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
import { ref, computed, onMounted } from 'vue'
import { getAdminMenus, createMenu, updateMenu, deleteMenu } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const list = ref([])
const loading = ref(false)
const menuType = ref('front')
const dialogVisible = ref(false)
const submitting = ref(false)
const form = ref({})

const treeData = computed(() => {
  const flat = list.value
  const groups = flat.filter(m => m.parent_id === 0 && m.is_group)
  const topLevel = flat.filter(m => m.parent_id === 0 && !m.is_group)
  const children = flat.filter(m => m.parent_id > 0)

  const result = []

  for (const g of groups) {
    const groupChildren = children.filter(c => c.parent_id === g.sort_order)
    result.push({ ...g, children: groupChildren })
  }

  for (const item of topLevel) {
    result.push(item)
  }

  result.sort((a, b) => a.sort_order - b.sort_order)
  return result
})

const parentOptions = computed(() => {
  return list.value.filter(m => m.is_group && m.parent_id === 0)
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAdminMenus({ type: menuType.value })
    if (res.code === 200) list.value = res.data || []
  } finally {
    loading.value = false
  }
}

const handleAdd = (parent) => {
  form.value = {
    name: '', path: '', icon: '', sort_order: list.value.length + 1,
    is_visible: true, type: menuType.value, permission: '',
    is_group: false, parent_id: parent ? parent.sort_order : 0,
  }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  form.value = { ...row }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.value.name) return ElMessage.warning('请填写菜单名称')
  submitting.value = true
  try {
    if (form.value.id) {
      await updateMenu(form.value.id, form.value)
    } else {
      await createMenu(form.value)
    }
    ElMessage.success('操作成功')
    dialogVisible.value = false
    loadData()
  } catch (e) {
    ElMessage.error('操作失败')
  }
  submitting.value = false
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该菜单？子菜单也会一并删除。', '提示', { type: 'warning' })
  await deleteMenu(row.id)
  ElMessage.success('删除成功')
  loadData()
}

onMounted(loadData)
</script>

<style scoped>
.page-title { font-size: 22px; font-weight: 700; margin-bottom: 24px; color: var(--text); }
.admin-card { background: #fff; border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow); border: 1px solid var(--border); }
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.toolbar-left { display: flex; align-items: center; gap: 16px; }
.text-muted { color: #9ca3af; }
.path-code { background: #f1f5f9; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: #6366f1; }
.group-tag { margin-left: 8px; }
:deep(.el-table) { border-radius: var(--radius-sm); overflow: hidden; }
:deep(.el-table th.el-table__cell) { background: #f8fafc !important; color: var(--text) !important; font-weight: 600 !important; }
:deep(.el-dialog) { border-radius: var(--radius) !important; }
:deep(.el-dialog__header) { border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 16px; }
:deep(.el-table__expand-icon) { font-size: 14px; }
</style>
