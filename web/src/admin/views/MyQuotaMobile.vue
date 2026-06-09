<template>
  <div class="mobile-quota-page">
    <header class="mobile-quota-topbar">
      <button type="button" class="mobile-quota-topbar__back" @click="router.push('/admin/xuanxue-me')">‹</button>
      <span>额度详情</span>
      <div class="mobile-quota-topbar__spacer"></div>
    </header>

    <!-- Quota cards -->
    <section class="mobile-quota-grid">
      <div class="mobile-quota-card">
        <div class="mobile-quota-card__head">
          <div class="mobile-quota-card__icon">☰</div>
          <div>
            <span class="mobile-quota-card__label">排盘总额度</span>
            <div class="mobile-quota-card__value">
              <strong>{{ quota.chartUsed }}</strong>
              <em>/</em>
              <span>{{ quota.chartLimit || '∞' }}</span>
            </div>
          </div>
        </div>
        <div class="mobile-quota-progress" v-if="quota.chartLimit > 0">
          <div
            class="mobile-quota-progress__bar"
            :class="{ 'mobile-quota-progress__bar--warn': quota.chartUsed / quota.chartLimit > 0.8 }"
            :style="{ width: Math.min(100, Math.round(quota.chartUsed / quota.chartLimit * 100)) + '%' }"
          ></div>
        </div>
        <span class="mobile-quota-card__hint" v-if="quota.chartLimit > 0">
          累计已使用 {{ quota.chartUsed }} 次，占比 {{ Math.round(quota.chartUsed / quota.chartLimit * 100) }}%
        </span>
      </div>

      <div class="mobile-quota-card">
        <div class="mobile-quota-card__head">
          <div class="mobile-quota-card__icon">✦</div>
          <div>
            <span class="mobile-quota-card__label">追问总额度</span>
            <div class="mobile-quota-card__value">
              <strong>{{ quota.followupUsed }}</strong>
              <em>/</em>
              <span>{{ quota.followupLimit || '∞' }}</span>
            </div>
          </div>
        </div>
        <div class="mobile-quota-progress" v-if="quota.followupLimit > 0">
          <div
            class="mobile-quota-progress__bar"
            :class="{ 'mobile-quota-progress__bar--warn': quota.followupUsed / quota.followupLimit > 0.8 }"
            :style="{ width: Math.min(100, Math.round(quota.followupUsed / quota.followupLimit * 100)) + '%' }"
          ></div>
        </div>
        <span class="mobile-quota-card__hint" v-if="quota.followupLimit > 0">
          累计已使用 {{ quota.followupUsed }} 次，占比 {{ Math.round(quota.followupUsed / quota.followupLimit * 100) }}%
        </span>
      </div>
    </section>

    <!-- Redeem card -->
    <section class="mobile-quota-redeem">
      <div class="mobile-quota-redeem__title">
        <div class="mobile-quota-redeem__bar"></div>
        兑换卡密
      </div>
      <p class="mobile-quota-redeem__desc">输入卡密码兑换额外额度</p>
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
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getMyQuota, redeemCardKey } from '../../api'
import { ElMessage } from 'element-plus'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const router = useRouter()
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
  grid-template-columns: repeat(2, minmax(0, 1fr));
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

.mobile-quota-card__hint {
  color: #78716c;
  font-size: 11px;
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

.mobile-quota-redeem__btn {
  height: 50px;
  padding: 0 20px;
  border: none;
  border-radius: 14px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(180, 83, 9, 0.2);
  white-space: nowrap;
  transition: all 0.2s ease;
}

.mobile-quota-redeem__btn:active {
  transform: scale(0.97);
}

.mobile-quota-redeem__btn:disabled {
  opacity: 0.6;
}
</style>
