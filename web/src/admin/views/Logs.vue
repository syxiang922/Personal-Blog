<template>
  <div>
    <h2 class="page-title">{{ pageTitle }}</h2>
    <div class="admin-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="详情" min-width="200">
          <template #default="{ row }">
            <template v-if="row.type === 'external'">
              <el-tag size="small" :type="extLevel(row)?.tag" class="level-tag">{{ extLevel(row)?.label }}</el-tag>
              <span class="ext-source">[{{ extParse(row)?.source || '-' }}]</span>
              <span>{{ extParse(row)?.message || row.detail || '-' }}</span>
            </template>
            <span v-else-if="row.api?.name">{{ row.api.name }}</span>
            <span v-else>{{ row.detail || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="用户" width="120" v-if="logType !== 'external'">
          <template #default="{ row }">
            {{ row.user?.nickname || '匿名' }}
          </template>
        </el-table-column>
        <el-table-column label="路径" min-width="200" v-if="logType === 'api'">
          <template #default="{ row }">
            <code v-if="row.api?.slug" class="path-code">/api/service/{{ row.api.slug }}</code>
            <code v-else-if="row.detail?.includes('AI外部调用')" class="path-code">/api/ai/external/chat</code>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" v-if="logType === 'api'">
          <template #default="{ row }">
            <el-tag :type="row.response_code < 400 ? 'success' : 'danger'" size="small">
              {{ row.response_code }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ip" label="IP" width="140" />
        <el-table-column label="耗时" width="80" v-if="logType === 'api'">
          <template #default="{ row }">
            {{ row.response_time }}ms
          </template>
        </el-table-column>
        <el-table-column label="时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="附加数据" min-width="200" v-if="logType === 'external'">
          <template #default="{ row }">
            <span v-if="extParse(row)?.data" class="ext-data">{{ JSON.stringify(extParse(row).data) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" @current-change="loadData" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getLogsByType } from '../../api'

const route = useRoute()

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 15
const total = ref(0)

const logType = computed(() => route.params.type || '')

const typeMap = {
  api: 'API调用',
  xuanxue: '玄学工具',
  admin: '管理操作',
  external: '外部日志',
}

const levelMap = {
  debug: { label: 'DEBUG', tag: 'info' },
  info: { label: 'INFO', tag: 'success' },
  warn: { label: 'WARN', tag: 'warning' },
  error: { label: 'ERROR', tag: 'danger' },
}

const extParse = (row) => {
  try { return JSON.parse(row.request_params) } catch { return null }
}

const extLevel = (row) => {
  const parsed = extParse(row)
  return levelMap[parsed?.level] || levelMap.info
}

const pageTitle = computed(() => {
  return typeMap[logType.value] + '日志' || '调用日志'
})

const formatTime = (t) => {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { hour12: false })
}

const loadData = async () => {
  if (!logType.value) return
  loading.value = true
  try {
    const res = await getLogsByType(logType.value, { page: page.value, pageSize })
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

watch(() => route.params.type, () => {
  page.value = 1
  loadData()
}, { immediate: true })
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
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
.path-code {
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: #6366f1;
}
.text-muted {
  color: #9ca3af;
}
.level-tag {
  margin-right: 6px;
}
.ext-source {
  color: #6366f1;
  margin-right: 4px;
  font-weight: 500;
}
.ext-data {
  font-size: 12px;
  color: #64748b;
  word-break: break-all;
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
</style>
