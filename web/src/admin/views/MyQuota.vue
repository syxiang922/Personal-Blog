<template>
  <div>
    <h2 class="page-title">玄学世界额度</h2>
    <div class="admin-card">
      <div class="quota-grid" v-loading="loading">
        <div class="quota-card chart-quota">
          <div class="quota-icon">&#9788;</div>
          <div class="quota-info">
            <div class="quota-label">排盘总额度</div>
            <div class="quota-value">
              <span class="quota-used">{{ quota.chartUsed }}</span>
              <span class="quota-sep">/</span>
              <span class="quota-limit">{{ quota.chartLimit || '∞' }}</span>
            </div>
            <div class="quota-hint">累计已使用 {{ quota.chartUsed }} 次</div>
            <el-progress
              v-if="quota.chartLimit > 0"
              :percentage="quota.chartLimit ? Math.min(100, Math.round(quota.chartUsed / quota.chartLimit * 100)) : 0"
              :color="quota.chartUsed / quota.chartLimit > 0.8 ? '#ef4444' : '#6366f1'"
              :stroke-width="8"
              :show-text="false"
              style="margin-top: 8px"
            />
          </div>
        </div>
        <div class="quota-card followup-quota">
          <div class="quota-icon">&#9733;</div>
          <div class="quota-info">
            <div class="quota-label">追问总额度</div>
            <div class="quota-value">
              <span class="quota-used">{{ quota.followupUsed }}</span>
              <span class="quota-sep">/</span>
              <span class="quota-limit">{{ quota.followupLimit || '∞' }}</span>
            </div>
            <div class="quota-hint">累计已使用 {{ quota.followupUsed }} 次</div>
            <el-progress
              v-if="quota.followupLimit > 0"
              :percentage="quota.followupLimit ? Math.min(100, Math.round(quota.followupUsed / quota.followupLimit * 100)) : 0"
              :color="quota.followupUsed / quota.followupLimit > 0.8 ? '#ef4444' : '#6366f1'"
              :stroke-width="8"
              :show-text="false"
              style="margin-top: 8px"
            />
          </div>
        </div>
      </div>

      <el-divider content-position="left">兑换卡密</el-divider>
      <div class="redeem-row">
        <el-input v-model="cardCode" placeholder="请输入卡密" style="max-width: 320px" @keyup.enter="handleRedeem" />
        <el-button type="primary" @click="handleRedeem" :loading="redeeming">兑换</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getMyQuota, redeemCardKey } from '../../api'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const redeeming = ref(false)
const cardCode = ref('')
const quota = ref({ chartLimit: 0, followupLimit: 0, chartUsed: 0, followupUsed: 0 })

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
      loadData()
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    redeeming.value = false
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.quota-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 8px;
}
.quota-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 24px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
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
  color: #6366f1;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
}
.followup-quota .quota-icon {
  color: #f59e0b;
  box-shadow: 0 2px 8px rgba(245, 158, 11, 0.15);
}
.quota-info { flex: 1; }
.quota-label {
  font-size: 14px;
  color: #64748b;
  margin-bottom: 4px;
}
.quota-value {
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
}
.quota-used { color: #6366f1; }
.quota-sep {
  margin: 0 4px;
  color: #94a3b8;
  font-weight: 400;
}
.quota-limit { color: #64748b; }
.quota-hint {
  margin-top: 8px;
  font-size: 12px;
  color: #94a3b8;
}
.redeem-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
