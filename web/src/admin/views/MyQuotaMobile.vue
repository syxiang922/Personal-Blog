<template>
  <div class="mobile-quota-page">
    <header class="mobile-quota-topbar">
      <button type="button" class="mobile-quota-topbar__back" @click="router.push('/admin/xuanxue-me')">‹</button>
      <span>额度详情</span>
      <div class="mobile-quota-topbar__spacer"></div>
    </header>

    <section class="mobile-quota-grid">
      <div class="mobile-quota-card">
        <div class="mobile-quota-card__head">
          <div class="mobile-quota-card__icon">☼</div>
          <div>
            <span class="mobile-quota-card__label">排盘追问总额度</span>
            <div class="mobile-quota-card__value">
              <strong>{{ totalUsed }}</strong>
              <em>/</em>
              <span>{{ sharedLimit || '∞' }}</span>
            </div>
            <div class="mobile-quota-card__detail">排盘 {{ quota.chartUsed || 0 }} 次，追问 {{ quota.followupUsed || 0 }} 次</div>
          </div>
        </div>
        <div class="mobile-quota-progress" v-if="sharedLimit > 0">
          <div
            class="mobile-quota-progress__bar"
            :class="{ 'mobile-quota-progress__bar--warn': progressPercent > 80 }"
            :style="{ width: progressPercent + '%' }"
          ></div>
        </div>
      </div>
    </section>

    <section class="mobile-quota-redeem">
      <div class="mobile-quota-redeem__title">
        <div class="mobile-quota-redeem__bar"></div>
        兑换卡密
      </div>
      <p class="mobile-quota-redeem__desc">输入卡密码兑换额外额度，或直接前往购买卡密。</p>
      <div class="mobile-quota-redeem__row">
        <input
          v-model="cardCode"
          type="text"
          class="mobile-quota-redeem__input"
          placeholder="请输入卡密"
          @keyup.enter="handleRedeem"
        />
        <button
          type="button"
          class="mobile-quota-redeem__btn"
          :disabled="redeeming"
          @click="handleRedeem"
        >
          {{ redeeming ? '兑换中' : '兑换' }}
        </button>
      </div>
      <button type="button" class="mobile-quota-buy__btn" @click="handleBuyCardKey">前往购买卡密</button>
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getMyQuota, redeemCardKey } from '../../api'
import { CARD_SHOP_URL } from '../../utils/quotaDialog'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const router = useRouter()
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

<style scoped>
.mobile-quota-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 100dvh;
  padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  color: #1c1917;
}

.mobile-quota-topbar {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  height: 52px;
  flex-shrink: 0;
}

.mobile-quota-topbar span {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1c1917;
}

.mobile-quota-topbar__back,
.mobile-quota-topbar__spacer {
  width: 40px;
  height: 40px;
}

.mobile-quota-topbar__back {
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #78716c;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
}

.mobile-quota-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.mobile-quota-card {
  padding: 18px 16px;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
}

.mobile-quota-card__head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}

.mobile-quota-card__icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
  font-size: 18px;
  flex-shrink: 0;
}

.mobile-quota-card__label {
  display: block;
  color: #78716c;
  font-size: 12px;
  margin-bottom: 4px;
}

.mobile-quota-card__detail {
  margin-top: 8px;
  color: #78716c;
  font-size: 12px;
}

.mobile-quota-card__value {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.mobile-quota-card__value strong {
  color: #b45309;
  font-size: 22px;
  font-weight: 700;
}

.mobile-quota-card__value em {
  font-style: normal;
  color: #a8a29e;
  font-size: 14px;
}

.mobile-quota-card__value span {
  color: #78716c;
  font-size: 16px;
}

.mobile-quota-progress {
  height: 6px;
  border-radius: 999px;
  background: #f5f0e8;
  overflow: hidden;
  margin-bottom: 8px;
}

.mobile-quota-progress__bar {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #d97706, #b45309);
  transition: width 0.4s ease;
}

.mobile-quota-progress__bar--warn {
  background: linear-gradient(90deg, #ef4444, #dc2626);
}

.mobile-quota-redeem {
  padding: 22px 18px 20px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
}

.mobile-quota-redeem__title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
  color: #1c1917;
  font-size: 18px;
  font-weight: 600;
}

.mobile-quota-redeem__bar {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}

.mobile-quota-redeem__desc {
  margin: 0 0 16px;
  color: #78716c;
  font-size: 13px;
}

.mobile-quota-redeem__row {
  display: flex;
  gap: 10px;
}

.mobile-quota-redeem__input {
  flex: 1;
  height: 50px;
  padding: 0 16px;
  border-radius: 14px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  color: #1c1917;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s ease;
}

.mobile-quota-redeem__input:focus {
  border-color: #d97706;
}

.mobile-quota-redeem__btn,
.mobile-quota-buy__btn {
  height: 50px;
  padding: 0 20px;
  border: none;
  border-radius: 14px;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.mobile-quota-redeem__btn {
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
  box-shadow: 0 6px 16px rgba(180, 83, 9, 0.2);
}

.mobile-quota-buy__btn {
  width: 100%;
  margin-top: 12px;
  background: linear-gradient(180deg, #0f766e 0%, #115e59 100%);
  box-shadow: 0 6px 16px rgba(15, 118, 110, 0.18);
}

.mobile-quota-redeem__btn:active,
.mobile-quota-buy__btn:active {
  transform: scale(0.97);
}

.mobile-quota-redeem__btn:disabled {
  opacity: 0.6;
}
</style>
