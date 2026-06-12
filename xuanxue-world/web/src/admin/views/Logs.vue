<template>
  <div>
    <h2 class="page-title">{{ pageTitle }}</h2>
    <div class="admin-card">
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          :placeholder="logType === 'xuanxue' ? t('admin.logs.keywordXuanxue') : t('admin.logs.keywordOther')"
          clearable
          :prefix-icon="Search"
          class="filter-input"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-input
          v-if="showIpFilter"
          v-model="filters.ip"
          :placeholder="t('admin.logs.ip')"
          clearable
          class="filter-short"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select
          v-if="showApiFilters"
          v-model="filters.responseCode"
          :placeholder="t('admin.logs.statusCode')"
          clearable
          class="filter-short"
          @change="handleSearch"
        >
          <el-option :value="200" label="200" />
          <el-option :value="400" label="400" />
          <el-option :value="401" label="401" />
          <el-option :value="403" label="403" />
          <el-option :value="404" label="404" />
          <el-option :value="429" label="429" />
          <el-option :value="500" label="500" />
        </el-select>
        <el-select
          v-if="showApiFilters"
          v-model="filters.apiId"
          :placeholder="t('admin.logs.apiCategory')"
          clearable
          class="filter-mid"
          @change="handleSearch"
        >
          <el-option v-for="a in apiList" :key="a.id" :label="a.name" :value="a.id" />
          <el-option :value="'ai'" label="AI 外部调用" />
        </el-select>
        <el-date-picker
          v-model="filters.dateRange"
          type="daterange"
          range-separator="-"
          :start-placeholder="t('admin.logs.startDate')"
          :end-placeholder="t('admin.logs.endDate')"
          value-format="YYYY-MM-DD"
          class="filter-date"
          @change="handleSearch"
        />
        <div class="filter-actions">
          <el-button type="primary" @click="handleSearch">{{ t('admin.common.search') }}</el-button>
          <el-button @click="handleReset">{{ t('admin.common.reset') }}</el-button>
        </div>
      </div>

      <el-table v-if="logType === 'xuanxue'" :data="list" v-loading="loading" stripe>
        <el-table-column label="用户" width="130">
          <template #default="{ row }">
            {{ row.user?.nickname || '匿名' }}
          </template>
        </el-table-column>
        <el-table-column label="命盘" min-width="150">
          <template #default="{ row }">
            <div class="chart-name">
              <el-tag v-if="row.xuanxueLog?.isShichenInfer" size="small" type="warning" class="chart-type-tag">反推</el-tag>
              {{ row.xuanxueLog?.name || '未命名命盘' }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="命盘生辰" min-width="150">
          <template #default="{ row }">
            <span class="chart-meta">{{ row.xuanxueLog?.birthDate || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="命盘八字" min-width="220">
          <template #default="{ row }">
            <span class="chart-bazi">{{ row.xuanxueLog?.bazi || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="追问次数" width="110" align="center">
          <template #default="{ row }">
            <span class="count-badge">{{ row.xuanxueLog?.followupCount || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="AI 回复次数" width="120" align="center">
          <template #default="{ row }">
            <span class="count-badge ai">{{ row.xuanxueLog?.aiGenerateCount || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="详情" width="100" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="openXuanxueDetail(row)">查看详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-table v-else :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="详情" min-width="220">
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
        <el-table-column label="路径" min-width="200" v-if="showApiFilters">
          <template #default="{ row }">
            <code v-if="row.api?.slug" class="path-code">/api/service/{{ row.api.slug }}</code>
            <code v-else-if="row.detail?.includes('AI外部调用')" class="path-code">/api/ai/external/chat</code>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" v-if="showApiFilters">
          <template #default="{ row }">
            <el-tag :type="row.response_code < 400 ? 'success' : 'danger'" size="small">
              {{ row.response_code }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="IP" width="160" v-if="showIpFilter">
          <template #default="{ row }">
            <span :class="{ 'text-muted': !row.ip }">{{ formatIp(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="耗时" width="80" v-if="showApiFilters">
          <template #default="{ row }">
            {{ row.response_time }}ms
          </template>
        </el-table-column>
        <el-table-column label="时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="附加数据" min-width="220" v-if="logType === 'external'">
          <template #default="{ row }">
            <span v-if="extParse(row)?.data" class="ext-data">{{ JSON.stringify(extParse(row).data) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total"
          @current-change="loadData"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import { getAdminApis, getLogsByType } from '../../api'
import { useLocale } from '../../composables/useLocale'

const route = useRoute()
const router = useRouter()
const { t } = useLocale()

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 15
const total = ref(0)
const apiList = ref([])

const filters = reactive({
  keyword: '',
  ip: '',
  responseCode: '',
  apiId: '',
  dateRange: null,
})

const logType = computed(() => route.params.type || '')
const showApiFilters = computed(() => logType.value === 'api')
const showIpFilter = computed(() => logType.value !== 'xuanxue')

const typeMap = {
  api: 'API 调用',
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

const pageTitle = computed(() => `${typeMap[logType.value] || t('admin.logs.types.fallback')}日志`)

const extParse = (row) => {
  try {
    return JSON.parse(row.request_params)
  } catch {
    return null
  }
}

const extLevel = (row) => {
  const parsed = extParse(row)
  return levelMap[parsed?.level] || levelMap.info
}

const formatTime = (t) => {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN', { hour12: false })
}

const formatIp = (row) => {
  if (row?.ip) return row.ip
  if (row?.user_id === 0) return '系统任务'
  if (row?.user?.id || row?.user?.nickname) return '无请求上下文'
  return '系统任务'
}

const openXuanxueDetail = (row) => {
  router.push(`/admin/logs/xuanxue/${row.id}`)
}

const loadApiList = async () => {
  try {
    const res = await getAdminApis({ pageSize: 100 })
    if (res.code === 200) {
      apiList.value = (res.data.list || res.data.rows || []).filter(a => a.slug !== 'log')
    }
  } catch {}
}

const buildParams = () => {
  const params = { page: page.value, pageSize }
  if (filters.keyword) params.keyword = filters.keyword
  if (showIpFilter.value && filters.ip) params.ip = filters.ip
  if (showApiFilters.value && filters.responseCode) params.responseCode = filters.responseCode
  if (showApiFilters.value && filters.apiId) params.apiId = filters.apiId
  if (filters.dateRange && filters.dateRange.length === 2) {
    params.startDate = filters.dateRange[0]
    params.endDate = filters.dateRange[1]
  }
  return params
}

const loadData = async () => {
  if (!logType.value) return
  if (showApiFilters.value) loadApiList()
  loading.value = true
  try {
    const res = await getLogsByType(logType.value, buildParams())
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  page.value = 1
  loadData()
}

const handleReset = () => {
  filters.keyword = ''
  filters.ip = ''
  filters.responseCode = ''
  filters.apiId = ''
  filters.dateRange = null
  page.value = 1
  loadData()
}

watch(() => route.params.type, () => {
  handleReset()
}, { immediate: true })

watch(logType, (val) => {
  if (val === 'api') loadApiList()
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 20px;
  padding: 16px 20px;
  background: linear-gradient(135deg, #f8fafc, #f1f5f9);
  border-radius: var(--radius);
  border: 1px solid #e2e8f0;
  align-items: center;

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    border-radius: 8px;
    box-shadow: 0 0 0 1px #e2e8f0 inset;
    transition: all 0.2s;

    &:hover { box-shadow: 0 0 0 1px #c7d2fe inset; }
    &.is-focus { box-shadow: 0 0 0 2px #6366f1 inset; }
  }
}

.filter-input { width: 260px; }
.filter-short { width: 120px; }
.filter-mid { width: 170px; }
.filter-date { width: 240px; }

.filter-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.level-tag { margin-right: 6px; }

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

.chart-name {
  font-weight: 700;
  color: #1e293b;
  display: flex;
  align-items: center;
  gap: 6px;
}

.chart-type-tag {
  flex-shrink: 0;
}

.chart-meta {
  color: #64748b;
  font-size: 13px;
}

.chart-bazi {
  font-family: "Microsoft YaHei UI", "PingFang SC", sans-serif;
  color: #92400e;
  font-weight: 600;
}

.count-badge {
  display: inline-flex;
  min-width: 34px;
  height: 30px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #eef2ff;
  color: #4f46e5;
  font-weight: 700;
}

.count-badge.ai {
  background: #fef3c7;
  color: #b45309;
}
</style>
