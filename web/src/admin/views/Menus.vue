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

      <el-table
        :data="treeData"
        v-loading="loading"
        row-key="id"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        default-expand-all
      >
        <el-table-column prop="name" label="菜单名称" min-width="200">
          <template #default="{ row }">
            <span>{{ row.name }}</span>
            <el-tag v-if="row.is_group" size="small" type="info" class="group-tag">分组</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路径" min-width="180" show-overflow-tooltip>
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
        <el-table-column label="权限" width="140">
          <template #default="{ row }">
            <el-tag v-if="row.permission" size="small">{{ row.permission }}</el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="display_sort_order" label="排序" width="70" />
        <el-table-column label="可见" width="70">
          <template #default="{ row }">
            <el-tag :type="row.is_visible ? 'success' : 'info'" size="small">
              {{ row.is_visible ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleAdd(row)">添加子菜单</el-button>
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="form.id ? '编辑菜单' : '新增菜单'"
      width="560px"
      destroy-on-close
    >
      <el-form :model="form" label-width="88px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="菜单名称" />
        </el-form-item>
        <el-form-item label="上级菜单">
          <el-select v-model="form.parent_id" placeholder="无（顶级菜单）" clearable style="width: 100%">
            <el-option v-for="m in parentOptions" :key="m.id" :label="m.name" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="路径">
          <el-input v-model="form.path" placeholder="如 /admin/articles 或外链地址" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.icon" placeholder="如 HomeOutlined" />
        </el-form-item>
        <el-form-item v-if="menuType === 'admin'" label="权限标识">
          <el-input v-model="form.permission" placeholder="如 article，分组可不填" />
          <div class="field-tip">后台非分组菜单必须填写权限标识，否则不会出现在角色权限分配里。</div>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" />
        </el-form-item>
        <el-form-item v-if="menuType === 'admin'" label="是否分组">
          <el-switch v-model="form.is_group" />
        </el-form-item>
        <el-form-item label="可见">
          <el-switch v-model="form.is_visible" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createMenu, deleteMenu, getAdminMenus, updateMenu } from '../../api'

const list = ref([])
const loading = ref(false)
const menuType = ref('front')
const dialogVisible = ref(false)
const submitting = ref(false)
const form = ref({})

const normalizeMenus = menus => {
  const groups = menus.filter(menu => Number(menu.parent_id || 0) === 0 && !!menu.is_group)
  const groupById = new Map(groups.map(menu => [menu.id, menu]))
  const groupBySortOrder = new Map()

  groups.forEach(menu => {
    if (!groupBySortOrder.has(menu.sort_order)) {
      groupBySortOrder.set(menu.sort_order, [])
    }
    groupBySortOrder.get(menu.sort_order).push(menu)
  })

  return menus.map(menu => {
    const rawParentId = Number(menu.parent_id || 0)
    let normalizedParentId = 0

    if (rawParentId > 0) {
      const legacyMatch = groupBySortOrder.get(rawParentId) || []
      if (legacyMatch.length === 1) {
        normalizedParentId = legacyMatch[0].id
      } else if (groupById.has(rawParentId)) {
        normalizedParentId = rawParentId
      }
    }

    return {
      ...menu,
      parent_id: normalizedParentId,
    }
  })
}

const treeData = computed(() => {
  const normalized = normalizeMenus(list.value)
  const childrenMap = new Map()

  normalized.forEach(menu => {
    const parentId = Number(menu.parent_id || 0)
    if (!childrenMap.has(parentId)) {
      childrenMap.set(parentId, [])
    }
    childrenMap.get(parentId).push(menu)
  })

  const buildChildren = parentId => {
    return (childrenMap.get(parentId) || [])
      .sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id))
      .map((menu, index) => ({
        ...menu,
        display_sort_order: index + 1,
        children: menu.is_group ? buildChildren(menu.id) : [],
      }))
  }

  return buildChildren(0)
})

const getSiblingMenus = parent => {
  const normalized = normalizeMenus(list.value)
  const parentId = parent ? parent.id : 0
  return normalized.filter(menu => Number(menu.parent_id || 0) === parentId)
}

const getNextSortOrder = parent => {
  return getSiblingMenus(parent).length + 1
}

const parentOptions = computed(() => {
  return normalizeMenus(list.value).filter(menu => menu.is_group && Number(menu.parent_id || 0) === 0)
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

const handleAdd = parent => {
  form.value = {
    name: '',
    path: '',
    icon: '',
    sort_order: getNextSortOrder(parent),
    is_visible: 1,
    type: menuType.value,
    permission: '',
    is_group: false,
    parent_id: parent ? parent.id : 0,
  }
  dialogVisible.value = true
}

const handleEdit = row => {
  form.value = {
    ...row,
    sort_order: row.display_sort_order || row.sort_order,
    parent_id: Number(row.parent_id || 0),
  }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.value.name) return ElMessage.warning('请填写菜单名称')
  if (menuType.value === 'admin' && !form.value.is_group && !String(form.value.permission || '').trim()) {
    return ElMessage.warning('后台非分组菜单必须填写权限标识')
  }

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
  } catch {
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async row => {
  await ElMessageBox.confirm('确定删除该菜单？子菜单也会一并删除。', '提示', { type: 'warning' })
  await deleteMenu(row.id)
  ElMessage.success('删除成功')
  loadData()
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.toolbar-left { display: flex; align-items: center; gap: 16px; }
.group-tag { margin-left: 8px; }
.field-tip { margin-top: 6px; color: #94a3b8; font-size: 12px; line-height: 1.6; }
:deep(.el-table__expand-icon) { font-size: 14px; }
</style>
