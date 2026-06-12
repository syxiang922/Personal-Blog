<template>
  <div class="invite-stats-page">
    <div class="page-header">
      <h2 class="page-title">{{ t('admin.inviteStats.title') }}</h2>
      <p class="page-desc">{{ t('admin.inviteStats.desc') }}</p>
    </div>

    <div class="stats-grid">
      <div v-for="card in statCards" :key="card.key" class="stat-card">
        <div class="stat-card__label">{{ card.label }}</div>
        <div class="stat-card__value">{{ card.value }}</div>
      </div>
    </div>

    <div class="admin-card">
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          :placeholder="t('admin.inviteStats.filters.keyword')"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select
          v-model="filters.status"
          :placeholder="t('admin.inviteStats.filters.status')"
          clearable
          @change="handleSearch"
        >
          <el-option value="" :label="t('admin.inviteStats.status.all')" />
          <el-option value="granted" :label="t('admin.inviteStats.status.granted')" />
          <el-option value="blocked" :label="t('admin.inviteStats.status.blocked')" />
          <el-option value="none" :label="t('admin.inviteStats.status.none')" />
        </el-select>
        <div class="filter-actions">
          <el-button type="primary" @click="handleSearch">{{ t('admin.common.search') }}</el-button>
          <el-button @click="handleReset">{{ t('admin.common.reset') }}</el-button>
        </div>
      </div>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column :label="t('admin.inviteStats.table.invitee')" min-width="180">
          <template #default="{ row }">
            <div>{{ row.nickname || '-' }}</div>
            <div class="text-muted">{{ row.email || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="t('admin.inviteStats.table.inviter')" min-width="180">
          <template #default="{ row }">
            <div>{{ row.inviter?.nickname || '-' }}</div>
            <div class="text-muted">{{ row.inviter?.email || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="t('admin.inviteStats.table.inviteCode')" min-width="120">
          <template #default="{ row }">
            {{ row.inviter?.invite_code || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="register_ip" :label="t('admin.inviteStats.table.registerIp')" min-width="140" />
        <el-table-column :label="t('admin.inviteStats.table.rewardStatus')" width="120">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.invite_reward_status)" size="small">
              {{ statusText(row.invite_reward_status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="invite_reward_note" :label="t('admin.inviteStats.table.rewardNote')" min-width="220" show-overflow-tooltip />
        <el-table-column :label="t('admin.inviteStats.table.rewardAt')" width="180">
          <template #default="{ row }">{{ formatTime(row.invite_reward_granted_at) }}</template>
        </el-table-column>
        <el-table-column :label="t('admin.inviteStats.table.createdAt')" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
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
import { computed, onMounted, reactive, ref } from 'vue'
import { getInviteStats } from '../../api'
import { useLocale } from '../../composables/useLocale'

const { t } = useLocale()

const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const summary = ref({
  totalInvites: 0,
  rewardedInvites: 0,
  blockedInvites: 0,
  todayInvites: 0,
  rewardChartBonus: 0,
  rewardFollowupBonus: 0,
})

const filters = reactive({
  keyword: '',
  status: '',
})

const statCards = computed(() => [
  { key: 'total', label: t('admin.inviteStats.cards.total'), value: summary.value.totalInvites || 0 },
  { key: 'rewarded', label: t('admin.inviteStats.cards.rewarded'), value: summary.value.rewardedInvites || 0 },
  { key: 'blocked', label: t('admin.inviteStats.cards.blocked'), value: summary.value.blockedInvites || 0 },
  { key: 'today', label: t('admin.inviteStats.cards.today'), value: summary.value.todayInvites || 0 },
  { key: 'chart', label: t('admin.inviteStats.cards.chartBonus'), value: summary.value.rewardChartBonus || 0 },
  { key: 'followup', label: t('admin.inviteStats.cards.followupBonus'), value: summary.value.rewardFollowupBonus || 0 },
])

const statusText = (status) => {
  if (status === 'granted') return t('admin.inviteStats.status.granted')
  if (status === 'blocked') return t('admin.inviteStats.status.blocked')
  return t('admin.inviteStats.status.none')
}

const statusTag = (status) => {
  if (status === 'granted') return 'success'
  if (status === 'blocked') return 'danger'
  return 'info'
}

const formatTime = (value) => {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getInviteStats({
      page: page.value,
      pageSize,
      keyword: filters.keyword,
      status: filters.status,
    })
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
      summary.value = res.data.summary || summary.value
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
  filters.status = ''
  page.value = 1
  loadData()
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.page-header {
  margin-bottom: 18px;
}

.page-desc {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 13px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.stat-card {
  padding: 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, #fff7ed, #ffffff);
  border: 1px solid #fed7aa;
}

.stat-card__label {
  color: #9a3412;
  font-size: 13px;
}

.stat-card__value {
  margin-top: 10px;
  color: #7c2d12;
  font-size: 28px;
  font-weight: 700;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 18px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.text-muted {
  color: var(--text-muted);
  font-size: 12px;
}

@media (max-width: 900px) {
  .filter-bar {
    flex-direction: column;
  }

  .filter-actions {
    margin-left: 0;
  }
}
</style>
