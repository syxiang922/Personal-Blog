<template>
  <div>
    <h2 class="page-title">{{ pageTitle }}</h2>
    <div class="admin-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="接口/详情" min-width="200">
          <template #default="{ row }">
            <span v-if="row.type === 'api'">{{ row.api?.name || '-' }}</span>
            <span v-else>{{ row.detail || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="用户" width="120">
          <template #default="{ row }">
            {{ row.user?.nickname || '匿名' }}
          </template>
        </el-table-column>
        <el-table-column label="路径" min-width="160" v-if="logType === 'api'">
          <template #default="{ row }">
            <code class="path-code">/api/service/{{ row.api?.slug || 'unknown' }}</code>
          </template>
        </el-table-column>
        <el-table-column label="状态码" width="90" v-if="logType === 'api'">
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
  life: 'AI人生',
  admin: '管理操作',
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
