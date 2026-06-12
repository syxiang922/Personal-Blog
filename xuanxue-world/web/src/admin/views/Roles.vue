<template>
  <div>
    <h2 class="page-title">{{ t('admin.roles.title') }}</h2>
    <div class="admin-card">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">{{ t('admin.roles.add') }}</el-button>
        <span />
      </div>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="name" :label="t('admin.roles.roleKey')" width="140" />
        <el-table-column prop="display_name" :label="t('admin.roles.roleName')" width="140" />
        <el-table-column prop="description" :label="t('admin.roles.description')" min-width="180" show-overflow-tooltip />
        <el-table-column :label="t('admin.roles.userCount')" width="80">
          <template #default="{ row }">{{ row.user_count || 0 }}</template>
        </el-table-column>
        <el-table-column :label="t('admin.roles.permissionCount')" width="80">
          <template #default="{ row }">{{ (row.permissions || []).length }}</template>
        </el-table-column>
        <el-table-column prop="status" :label="t('admin.common.status')" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'" size="small">
              {{ row.status ? t('admin.common.enabled') : t('admin.common.disabled') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('admin.common.actions')" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">{{ t('admin.common.edit') }}</el-button>
            <el-button
              type="danger"
              link
              size="small"
              :disabled="row.name === 'super_admin'"
              @click="handleDelete(row)"
            >
              {{ t('admin.common.delete') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="form.id ? t('admin.roles.dialogs.edit') : t('admin.roles.dialogs.create')"
      width="560px"
      destroy-on-close
    >
      <el-form :model="form" label-width="80px">
        <el-form-item :label="t('admin.roles.roleKey')" required>
          <el-input
            v-model="form.name"
            :placeholder="t('admin.roles.placeholders.roleKey')"
            :disabled="form.name === 'super_admin'"
          />
        </el-form-item>
        <el-form-item :label="t('admin.roles.roleName')" required>
          <el-input v-model="form.display_name" :placeholder="t('admin.roles.placeholders.roleName')" />
        </el-form-item>
        <el-form-item :label="t('admin.roles.description')">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item :label="t('admin.roles.permissions')">
          <div class="perm-tree-wrap">
            <div class="perm-tree-header">
              <el-checkbox
                v-model="checkAll"
                :indeterminate="indeterminate"
                @change="handleCheckAll"
              >
                {{ t('admin.roles.selectAll') }}
              </el-checkbox>
            </div>
            <el-tree
              ref="treeRef"
              :data="permTree"
              show-checkbox
              node-key="key"
              default-expand-all
              :props="{ children: 'children', label: 'label' }"
              @check="onTreeCheck"
            />
          </div>
        </el-form-item>
        <el-form-item :label="t('admin.common.status')">
          <el-switch
            v-model="form.status"
            :active-value="1"
            :inactive-value="0"
            :active-text="t('admin.common.enabled')"
            :inactive-text="t('admin.common.disabled')"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('admin.common.cancel') }}</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">{{ t('admin.common.confirm') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createRole, deleteRole, getAdminMenus, getRole, getRoles, updateRole } from '../../api'
import { useLocale } from '../../composables/useLocale'

const { t } = useLocale()

const permTree = ref([])
const allPermissionKeys = ref([])
const permissionNodeMap = ref({})
const treeRef = ref(null)

const list = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const submitting = ref(false)
const form = ref({})

const checkAll = ref(false)
const indeterminate = ref(false)

const normalizePermissionValue = permission => {
  if (permission === 'card_key') {
    return ['card_key_unused', 'card_key_used']
  }
  return permission ? [permission] : []
}

const normalizeMenus = menus => {
  const rootGroups = menus.filter(menu => Number(menu.parent_id || 0) === 0 && !!menu.is_group)
  const groupById = new Map(rootGroups.map(menu => [menu.id, menu]))
  const groupBySortOrder = new Map()

  rootGroups.forEach(menu => {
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

const buildPermTree = menus => {
  const normalizedMenus = normalizeMenus(menus)
  const childrenMap = new Map()
  const permissionKeys = []
  const permissionMap = {}

  const registerPermissionNode = menu => {
    const key = `menu_${menu.id}`
    permissionKeys.push(key)
    normalizePermissionValue(menu.permission).forEach(permission => {
      if (!permissionMap[permission]) permissionMap[permission] = []
      permissionMap[permission].push(key)
    })
    return key
  }

  normalizedMenus.forEach(menu => {
    const parentId = Number(menu.parent_id || 0)
    if (!childrenMap.has(parentId)) {
      childrenMap.set(parentId, [])
    }
    childrenMap.get(parentId).push(menu)
  })

  const buildNode = menu => {
    const children = (childrenMap.get(menu.id) || [])
      .sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id))
      .map(child => buildNode(child))
      .filter(Boolean)

    const hasPermission = Boolean(menu.permission)
    if (!hasPermission && !children.length) return null

    const node = {
      key: hasPermission ? registerPermissionNode(menu) : `group_${menu.id}`,
      label: menu.name,
      children,
    }

    if (hasPermission) node.permission = menu.permission
    return node
  }

  const tree = (childrenMap.get(0) || [])
    .sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id))
    .map(menu => buildNode(menu))
    .filter(Boolean)

  allPermissionKeys.value = permissionKeys
  permissionNodeMap.value = permissionMap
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

const updateCheckState = () => {
  if (!treeRef.value) return
  const checked = [
    ...treeRef.value.getCheckedKeys(),
    ...treeRef.value.getHalfCheckedKeys(),
  ].filter(key => String(key).startsWith('menu_'))
  const total = allPermissionKeys.value.length
  checkAll.value = total > 0 && checked.length === total
  indeterminate.value = checked.length > 0 && checked.length < total
}

const permissionsToTreeKeys = (permissions = []) => {
  const keys = new Set()
  permissions.forEach(permission => {
    ;(permissionNodeMap.value[permission] || []).forEach(key => keys.add(key))
  })
  return Array.from(keys)
}

const applyTreeSelection = async permissions => {
  await nextTick()
  const keys = permissionsToTreeKeys(permissions)
  treeRef.value?.setCheckedKeys(keys)
  updateCheckState()
}

const getSelectedPermissions = () => {
  if (!treeRef.value) return []
  const checkedKeys = new Set(
    [
      ...treeRef.value.getCheckedKeys(),
      ...treeRef.value.getHalfCheckedKeys(),
    ].filter(key => String(key).startsWith('menu_'))
  )
  return Object.entries(permissionNodeMap.value)
    .filter(([, keys]) => keys.some(key => checkedKeys.has(key)))
    .map(([permission]) => permission)
}

const handleCheckAll = checked => {
  if (!treeRef.value) return
  treeRef.value.setCheckedKeys(checked ? allPermissionKeys.value : [])
  updateCheckState()
}

const onTreeCheck = () => {
  updateCheckState()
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

const handleAdd = async () => {
  form.value = {
    name: '',
    display_name: '',
    description: '',
    permissions: [],
    status: 1,
    sort_order: 0,
  }
  checkAll.value = false
  indeterminate.value = false
  dialogVisible.value = true
  await applyTreeSelection([])
}

const handleEdit = async row => {
  const detailRes = await getRole(row.id).catch(() => null)
  const roleData = detailRes?.code === 200 ? detailRes.data : row
  form.value = {
    ...roleData,
    permissions: Array.isArray(roleData.permissions) ? [...roleData.permissions] : [],
  }
  dialogVisible.value = true
  await loadPermissions()
  await applyTreeSelection(form.value.permissions)
}

const handleSubmit = async () => {
  if (!form.value.name || !form.value.display_name) {
    return ElMessage.warning(t('admin.roles.messages.fillRequired'))
  }

  form.value.permissions = getSelectedPermissions()
  submitting.value = true

  try {
    const res = form.value.id
      ? await updateRole(form.value.id, form.value)
      : await createRole(form.value)

    if (res.code === 200) {
      ElMessage.success(t('admin.common.success'))
      dialogVisible.value = false
      await loadData()
    } else {
      ElMessage.error(res.msg || t('admin.common.failed'))
    }
  } catch {
    ElMessage.error(t('admin.common.failed'))
  } finally {
    submitting.value = false
  }
}

const handleDelete = async row => {
  await ElMessageBox.confirm(t('admin.roles.messages.deleteConfirm'), t('admin.common.confirm'), { type: 'warning' })
  const res = await deleteRole(row.id)
  if (res.code === 200) {
    ElMessage.success(t('admin.common.success'))
    loadData()
  } else {
    ElMessage.error(res.msg)
  }
}

onMounted(async () => {
  await loadPermissions()
  await loadData()
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.perm-tree-wrap {
  width: 100%;
  max-height: 360px;
  overflow-y: auto;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.perm-tree-header {
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border);
}
</style>
