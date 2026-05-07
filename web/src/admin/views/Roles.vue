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
        <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
        <el-table-column label="用户数" width="80">
          <template #default="{ row }">{{ row.user_count || 0 }}</template>
        </el-table-column>
        <el-table-column label="权限数" width="80">
          <template #default="{ row }">{{ (row.permissions || []).length }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'" size="small">{{ row.status ? '启用' : '禁用' }}</el-tag>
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

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑角色' : '新增角色'" width="560px" destroy-on-close>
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
        <el-form-item label="权限">
          <div class="perm-tree-wrap">
            <div class="perm-tree-header">
              <el-checkbox v-model="checkAll" :indeterminate="indeterminate" @change="handleCheckAll">全选</el-checkbox>
            </div>
            <el-tree
              ref="treeRef"
              :data="permTree"
              show-checkbox
              node-key="value"
              :default-checked-keys="form.permissions"
              :props="{ children: 'children', label: 'label' }"
              @check="onTreeCheck"
            />
          </div>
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
import { ref, computed, onMounted, nextTick } from 'vue'
import { getRoles, createRole, updateRole, deleteRole, getAdminMenus } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const permTree = ref([])
const allLeafKeys = ref([])
const treeRef = ref(null)

const buildPermTree = (menus) => {
  const groups = menus.filter(m => m.is_group && m.parent_id === 0)
  const items = menus.filter(m => !m.is_group && m.parent_id === 0 && m.permission)
  const children = menus.filter(m => !m.is_group && m.parent_id > 0 && m.permission)

  const tree = []

  for (const g of groups) {
    const groupChildren = children
      .filter(c => c.parent_id === g.sort_order)
      .map(c => ({ value: c.permission, label: c.name }))
    if (groupChildren.length > 0) {
      tree.push({ value: `__group_${g.id}`, label: g.name, children: groupChildren })
    }
  }

  for (const item of items) {
    tree.push({ value: item.permission, label: item.name })
  }

  const leaves = []
  const walk = (nodes) => {
    for (const n of nodes) {
      if (n.children) walk(n.children)
      else leaves.push(n.value)
    }
  }
  walk(tree)
  allLeafKeys.value = leaves

  return tree
}

const loadPermissions = async () => {
  try {
    const res = await getAdminMenus({ type: 'admin' })
    if (res.code === 200) {
      permTree.value = buildPermTree(res.data || [])
    }
  } catch {}
}

const list = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const submitting = ref(false)
const form = ref({})

const checkAll = ref(false)
const indeterminate = ref(false)

const handleCheckAll = (val) => {
  if (!treeRef.value) return
  if (val) {
    const allKeys = []
    const walk = (nodes) => {
      for (const n of nodes) {
        if (n.children) {
          walk(n.children)
        } else {
          allKeys.push(n.value)
        }
      }
    }
    walk(permTree.value)
    treeRef.value.setCheckedKeys(allKeys)
  } else {
    treeRef.value.setCheckedKeys([])
  }
  updateCheckState()
}

const onTreeCheck = () => {
  updateCheckState()
}

const updateCheckState = () => {
  if (!treeRef.value) return
  const checked = treeRef.value.getCheckedKeys().filter(k => !k.startsWith('__'))
  const total = allLeafKeys.value.length
  checkAll.value = checked.length === total
  indeterminate.value = checked.length > 0 && checked.length < total
}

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
  checkAll.value = false
  indeterminate.value = false
  dialogVisible.value = true
  nextTick(() => { if (treeRef.value) treeRef.value.setCheckedKeys([]) })
}

const handleEdit = (row) => {
  form.value = { ...row, permissions: [...(row.permissions || [])] }
  dialogVisible.value = true
  nextTick(() => {
    if (treeRef.value && form.value.permissions) {
      treeRef.value.setCheckedKeys(form.value.permissions)
      updateCheckState()
    }
  })
}

const handleSubmit = async () => {
  if (!form.value.name || !form.value.display_name) {
    return ElMessage.warning('请填写角色标识和名称')
  }
  const checkedKeys = treeRef.value ? treeRef.value.getCheckedKeys().filter(k => !k.startsWith('__')) : []
  form.value.permissions = checkedKeys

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

onMounted(() => { loadPermissions(); loadData() })
</script>

<style scoped>
.page-title { font-size: 22px; font-weight: 700; margin-bottom: 24px; color: var(--text); }
.admin-card { background: #fff; border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow); border: 1px solid var(--border); }
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.perm-tree-wrap { border: 1px solid var(--border); border-radius: 8px; padding: 12px 16px; max-height: 360px; overflow-y: auto; width: 100%; }
.perm-tree-header { padding-bottom: 8px; margin-bottom: 8px; border-bottom: 1px solid var(--border); }
:deep(.el-table) { border-radius: var(--radius-sm); overflow: hidden; }
:deep(.el-table th.el-table__cell) { background: #f8fafc !important; color: var(--text) !important; font-weight: 600 !important; }
:deep(.el-dialog) { border-radius: var(--radius) !important; }
:deep(.el-dialog__header) { border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 16px; }
</style>
