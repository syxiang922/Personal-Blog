<template>
  <div>
    <h2 class="page-title">未使用卡密</h2>
    <div class="admin-card">
      <div class="toolbar">
        <div class="toolbar-left">
          <el-button type="primary" @click="genDialogVisible = true">一键生成</el-button>
          <el-button type="success" @click="handleBatchCopy" :disabled="!selectedIds.length">
            一键复制 ({{ selectedIds.length }})
          </el-button>
          <el-button type="danger" @click="handleDelete" :disabled="!selectedIds.length">删除</el-button>
        </div>
        <div class="toolbar-right">
          <el-select v-model="filterAmount" placeholder="全部额度" clearable style="width: 120px" @change="loadData">
            <el-option :value="10" label="10 额度" />
            <el-option :value="50" label="50 额度" />
            <el-option :value="100" label="100 额度" />
            <el-option :value="500" label="500 额度" />
            <el-option :value="99999" label="无限额度" />
          </el-select>
          <el-select v-model="filterCopied" placeholder="复制状态" clearable style="width: 110px" @change="loadData">
            <el-option :value="0" label="未复制" />
            <el-option :value="1" label="已复制" />
          </el-select>
          <el-input v-model="searchCode" placeholder="搜索卡密" clearable style="width: 200px" @clear="loadData" @keyup.enter="loadData" />
        </div>
      </div>

      <el-table :data="list" v-loading="loading" stripe @selection-change="handleSelection">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="code" label="卡密" min-width="180">
          <template #default="{ row }">
            <div class="code-cell">
              <code class="code-text">{{ row.code }}</code>
              <el-button type="primary" link size="small" @click="copyCode(row)">复制</el-button>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="额度" width="100">
          <template #default="{ row }">
            <el-tag :type="row.amount >= 99999 ? 'danger' : 'primary'" size="small">
              {{ row.amount >= 99999 ? '无限' : row.amount }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="复制状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.is_copied ? 'success' : 'info'" size="small">
              {{ row.is_copied ? '已复制' : '未复制' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="loadData" />
      </div>
    </div>

    <el-dialog v-model="genDialogVisible" title="生成卡密" width="440px" destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="额度">
          <el-select v-model="genAmount" style="width: 100%">
            <el-option :value="10" label="10 额度" />
            <el-option :value="50" label="50 额度" />
            <el-option :value="100" label="100 额度" />
            <el-option :value="500" label="500 额度" />
            <el-option :value="99999" label="无限额度" />
          </el-select>
        </el-form-item>
        <el-form-item label="数量">
          <el-input-number v-model="genCount" :min="1" :max="100" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="genDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleGenerate" :loading="generating">生成</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCardKeysUnused, generateCardKeys, markCardKeysCopied, deleteCardKeys } from '../../api'

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 20
const total = ref(0)
const genAmount = ref(10)
const genCount = ref(1)
const generating = ref(false)
const genDialogVisible = ref(false)
const selectedIds = ref([])
const selectedRows = ref([])
const filterAmount = ref(null)
const filterCopied = ref(null)
const searchCode = ref('')

const loadData = async () => {
  loading.value = true
  try {
    const params = { page: page.value, pageSize }
    if (filterAmount.value) params.amount = filterAmount.value
    if (filterCopied.value !== null && filterCopied.value !== '') params.is_copied = filterCopied.value
    if (searchCode.value) params.code = searchCode.value
    const res = await getCardKeysUnused(params)
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const handleGenerate = async () => {
  generating.value = true
  try {
    const res = await generateCardKeys({ amount: genAmount.value, count: genCount.value })
    if (res.code === 200) {
      ElMessage.success(res.msg)
      genDialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    generating.value = false
  }
}

const handleSelection = (rows) => {
  selectedIds.value = rows.map(r => r.id)
  selectedRows.value = rows
}

const handleBatchCopy = async () => {
  if (!selectedRows.value.length) return
  const codes = selectedRows.value.map(r => r.code).join('\n')
  try {
    await navigator.clipboard.writeText(codes)
    ElMessage.success(`已复制 ${selectedRows.value.length} 个卡密`)
    await markCardKeysCopied({ ids: selectedIds.value })
    loadData()
  } catch {
    ElMessage.error('复制失败')
  }
}

const handleDelete = async () => {
  await ElMessageBox.confirm(`确定删除选中的 ${selectedIds.value.length} 张卡密？`, '提示', { type: 'warning' })
  await deleteCardKeys({ ids: selectedIds.value })
  ElMessage.success('删除成功')
  loadData()
}

const copyCode = (row) => {
  navigator.clipboard.writeText(row.code).then(() => {
    ElMessage.success('已复制')
    markCardKeysCopied({ ids: [row.id] })
    row.is_copied = 1
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

const formatDate = (d) => {
  if (!d) return '-'
  return new Date(d).toLocaleString('zh-CN')
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.code-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.code-text {
  font-family: 'Courier New', monospace;
  font-size: 13px;
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 4px;
  letter-spacing: 1px;
}
</style>