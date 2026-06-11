<template>
  <div>
    <h2 class="page-title">玄学世界额度</h2>
    <div class="admin-card">
      <div class="quota-grid" v-loading="loading">
        <div class="quota-card chart-quota">
          <div class="quota-icon">&#9788;</div>
          <div class="quota-info">
            <div class="quota-label">排盘追问总额度</div>
            <div class="quota-value">
              <span class="quota-used">{{ totalUsed }}</span>
              <span class="quota-sep">/</span>
              <span class="quota-limit">{{ sharedLimit || '∞' }}</span>
            </div>
            <div class="quota-detail">排盘 {{ quota.chartUsed || 0 }} 次，追问 {{ quota.followupUsed || 0 }} 次</div>
            <el-progress
              v-if="sharedLimit > 0"
              :percentage="progressPercent"
              :color="progressPercent > 80 ? '#ef4444' : '#d97706'"
              :stroke-width="8"
              :show-text="false"
              style="margin-top: 8px"
            />
          </div>
        </div>
      </div>

      <el-divider content-position="left">兑换卡密</el-divider>
      <div class="redeem-row">
        <el-input
          v-model="cardCode"
          placeholder="请输入卡密"
          style="max-width: 320px"
          @keyup.enter="handleRedeem"
        />
        <el-button type="primary" @click="handleRedeem" :loading="redeeming">兑换</el-button>
        <el-button plain @click="handleBuyCardKey">前往购买卡密</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getMyQuota, redeemCardKey } from '../../api'
import { CARD_SHOP_URL } from '../../utils/quotaDialog'

const loading = ref(false)
const redeeming = ref(false)
const cardCode = ref('')
const quota = ref({ chartLimit: 0, followupLimit: 0, chartUsed: 0, followupUsed: 0, sharedLimit: 0, totalUsed: 0 })

const totalUsed = computed(() => {
  const explicit = Number(quota.value.totalUsed)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  return Number(quota.value.chartUsed || 0) + Number(quota.value.followupUsed || 0)
})

const sharedLimit = computed(() => {
  const explicit = Number(quota.value.sharedLimit)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  const chartLimit = Number(quota.value.chartLimit || 0)
  const followupLimit = Number(quota.value.followupLimit || 0)
  const candidates = [chartLimit, followupLimit].filter(limit => Number.isFinite(limit) && limit > 0)
  return candidates.length ? Math.min(...candidates) : 0
})

const progressPercent = computed(() => {
  if (!sharedLimit.value) return 0
  return Math.min(100, Math.round((totalUsed.value / sharedLimit.value) * 100))
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getMyQuota()
    if (res.code === 200) quota.value = res.data
  } finally {
    loading.value = false
  }
}

const handleRedeem = async () => {
  if (!cardCode.value.trim()) return ElMessage.warning('请输入卡密')
  redeeming.value = true
  try {
    const res = await redeemCardKey({ code: cardCode.value.trim() })
    if (res.code === 200) {
      ElMessage.success(res.msg)
      cardCode.value = ''
      await loadData()
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    redeeming.value = false
  }
}

const handleBuyCardKey = () => {
  window.open(CARD_SHOP_URL, '_blank', 'noopener')
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.quota-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  margin-bottom: 8px;
}

.quota-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 28px;
  background: linear-gradient(135deg, #fffaf2 0%, #fff 62%, #fff3dc 100%);
  border-radius: 20px;
  border: 1px solid #f3dfb8;
  box-shadow: 0 10px 28px rgba(180, 83, 9, 0.08);
}

.quota-icon {
  font-size: 28px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: white;
  flex-shrink: 0;
}

.chart-quota .quota-icon {
  color: #d97706;
  box-shadow: 0 6px 18px rgba(217, 119, 6, 0.16);
}

.quota-info {
  flex: 1;
}

.quota-label {
  font-size: 14px;
  color: #9a3412;
  margin-bottom: 6px;
  font-weight: 700;
}

.quota-value {
  font-size: 30px;
  font-weight: 800;
  color: #1f2937;
}

.quota-used {
  color: #b45309;
}

.quota-sep {
  margin: 0 4px;
  color: #94a3b8;
  font-weight: 400;
}

.quota-limit {
  color: #64748b;
}

.quota-detail {
  margin-top: 8px;
  color: #78716c;
  font-size: 13px;
}

.redeem-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
</style>
