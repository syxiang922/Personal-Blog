<template>
  <div class="jade-page">
    <section class="top-grid">
      <article class="hero-card">
        <span class="hero-badge">充值 · 璞玉中心</span>
        <h1>璞玉中心</h1>
        <p>选择精美套餐或使用兑换码，快速充能你的命理工作台。</p>
      </article>

      <article class="balance-card" v-loading="loading">
        <div class="balance-card__label">璞玉余额</div>
        <div class="balance-card__value">{{ remain }}</div>
        <div class="balance-card__meta">总额度 {{ sharedLimit || '--' }} · 已使用 {{ totalUsed }}</div>
      </article>
    </section>

    <section class="mid-grid">
      <article class="shop-card">
        <div class="card-head">
          <div>
            <h2>闪电购买</h2>
            <p>点击喜欢的套餐后，可直接跳转到外部购买页。</p>
          </div>
          <button type="button" class="soft-tag" @click="handleBuyCardKey">兑换码充值</button>
        </div>

        <div class="quick-products">
          <button v-for="item in quickPackages" :key="item.name" type="button" class="quick-product" @click="selectPack(item)">
            <span>{{ item.name }}</span>
            <strong>{{ item.amount }} 枚</strong>
            <em>打开</em>
          </button>
        </div>
      </article>

      <article class="redeem-card">
        <div class="card-head">
          <div>
            <h2>兑换码充值</h2>
            <p>已有兑换码？在这里快速充值。</p>
          </div>
        </div>

        <el-input v-model="cardCode" placeholder="请输入兑换码" @keyup.enter="handleRedeem" />
        <el-button type="primary" class="redeem-btn" :loading="redeeming" @click="handleRedeem">兑换</el-button>
      </article>
    </section>

    <section class="checkout-card">
      <div class="checkout-card__head">
        <div>
          <span class="checkout-eyebrow">海外卡 / Apple Pay / Google Pay</span>
          <h2>Stripe 国际支付</h2>
          <p>适合海外卡、访客快捷支付用户。支持信用卡、Apple Pay、Google Pay 以及常见电子钱包。</p>
        </div>
        <div class="checkout-safe">安全支付 · 即时到账</div>
      </div>

      <div class="checkout-current">
        <div>
          <span>当前选择</span>
          <strong>{{ selectedPackage.name }} · {{ selectedPackage.amount }} 枚</strong>
        </div>
        <div class="checkout-price">
          <small>支付金额</small>
          <strong>¥ {{ selectedPackage.price }}</strong>
        </div>
        <button type="button" class="pay-btn" @click="handleBuyCardKey">前往支付</button>
      </div>

      <div class="package-grid">
        <button
          v-for="item in packages"
          :key="item.name"
          type="button"
          :class="['package-card', { 'package-card--active': selectedPackage.name === item.name }]"
          @click="selectPack(item)"
        >
          <span v-if="item.badge" class="package-badge">{{ item.badge }}</span>
          <h3>{{ item.name }}</h3>
          <div class="package-amount">{{ item.amount }}</div>
          <div class="package-price">¥ {{ item.price }}</div>
          <p>{{ item.desc }}</p>
        </button>
      </div>
    </section>

    <section class="guide-card">
      <h2>璞玉使用说明</h2>
      <ul>
        <li>每次生成紫微斗数、四柱八字等报告都会消耗对应璞玉。</li>
        <li>已生成的报告可无限次查看，不会重复扣除同一份璞玉。</li>
        <li>邀请奖励、兑换码充值和购买套餐都会直接累计到你的余额中。</li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getMyQuota, redeemCardKey } from '../../api'
import { CARD_SHOP_URL } from '../../utils/quotaDialog'

const loading = ref(false)
const redeeming = ref(false)
const cardCode = ref('')
const quota = ref({
  chartLimit: 0,
  followupLimit: 0,
  chartUsed: 0,
  followupUsed: 0,
  sharedLimit: 0,
  totalUsed: 0,
})

const packages = [
  { name: '星尘包', amount: 10, price: '5.00', desc: '试一试，适合体验与轻量探索', badge: '体验装' },
  { name: '星尘包', amount: 50, price: '19.90', desc: '新手优选，适合初次完整排盘', badge: '新手必选' },
  { name: '星光包', amount: 150, price: '49.90', desc: '足够看本命 + 大运 + 流年', badge: '三合一推荐' },
  { name: '星辰包', amount: 300, price: '89.90', desc: '适合家庭共享，能量倍增', badge: '全家适用' },
  { name: '星云包', amount: 500, price: '139.90', desc: '深度排盘，每日抽卡无压力', badge: '半价囤币首选' },
  { name: '远行包', amount: 1000, price: '259.90', desc: '几乎五折，适合长期规划', badge: '超低折扣' },
]

const quickPackages = computed(() => packages.slice(0, 5))
const selectedPackage = ref(packages[1])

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

const remain = computed(() => Math.max(sharedLimit.value - totalUsed.value, 0))

const loadData = async () => {
  loading.value = true
  try {
    const res = await getMyQuota()
    if (res.code === 200) quota.value = res.data
  } finally {
    loading.value = false
  }
}

const selectPack = item => {
  selectedPackage.value = item
}

const handleRedeem = async () => {
  if (!cardCode.value.trim()) return ElMessage.warning('请输入兑换码')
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
.jade-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  background: linear-gradient(180deg, #f9f1ff 0%, #fff 100%);
}

.top-grid,
.mid-grid {
  display: grid;
  gap: 18px;
}

.top-grid {
  grid-template-columns: minmax(0, 1.2fr) 360px;
}

.mid-grid {
  grid-template-columns: minmax(0, 1fr) 420px;
}

.hero-card,
.balance-card,
.shop-card,
.redeem-card,
.checkout-card,
.guide-card {
  border-radius: 24px;
  background: #fff;
  border: 1px solid #eeddf8;
  box-shadow: 0 18px 38px rgba(218, 196, 235, 0.16);
}

.hero-card {
  padding: 28px;
}

.hero-badge,
.soft-tag {
  min-height: 34px;
  width: fit-content;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  border-radius: 10px;
  background: #f8ecff;
  color: #bf507e;
  font-weight: 700;
  border: none;
}

.hero-card h1 {
  margin: 14px 0 0;
  color: #342147;
  font-size: 54px;
  line-height: 1.04;
}

.hero-card p {
  margin: 14px 0 0;
  color: #8f7ca1;
  font-size: 18px;
}

.balance-card {
  padding: 26px 28px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.balance-card__label {
  color: #b15d73;
  font-weight: 700;
}

.balance-card__value {
  margin-top: 8px;
  color: #3a274d;
  font-size: 60px;
  font-weight: 800;
}

.balance-card__meta {
  margin-top: 12px;
  color: #9a8aa9;
}

.shop-card,
.redeem-card,
.checkout-card,
.guide-card {
  padding: 20px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}

.card-head h2,
.checkout-card h2,
.guide-card h2 {
  margin: 0;
  color: #37234a;
  font-size: 22px;
}

.card-head p,
.checkout-card p {
  margin: 10px 0 0;
  color: #8e7a9f;
  line-height: 1.7;
}

.quick-products {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.quick-product {
  min-height: 60px;
  padding: 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 16px;
  border: 1px solid #efddf7;
  background: #fff;
  color: #53376a;
  cursor: pointer;
}

.quick-product span {
  color: #5b3f75;
  font-weight: 700;
}

.quick-product strong {
  color: #332046;
  font-size: 28px;
}

.quick-product em {
  color: #d25286;
  font-style: normal;
  font-weight: 700;
}

.redeem-card :deep(.el-input__wrapper) {
  margin-top: 18px;
  min-height: 48px;
}

.redeem-btn {
  width: 100%;
  margin-top: 14px;
  min-height: 44px;
}

.checkout-card__head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.checkout-eyebrow,
.checkout-safe {
  color: #a05c75;
  font-weight: 700;
}

.checkout-current {
  margin-top: 18px;
  padding: 18px 20px;
  border-radius: 18px;
  background: #fff7fc;
  border: 1px solid #efddf7;
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 16px;
  align-items: center;
}

.checkout-current span,
.checkout-price small {
  display: block;
  color: #9b89a8;
}

.checkout-current strong,
.checkout-price strong {
  color: #39254b;
  font-size: 30px;
  font-weight: 800;
}

.pay-btn {
  min-width: 140px;
  min-height: 42px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #c54f83, #d75a8e);
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}

.package-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
}

.package-card {
  position: relative;
  min-height: 186px;
  padding: 18px 14px;
  border-radius: 18px;
  border: 1px solid #efddf7;
  background: #fff;
  text-align: left;
  cursor: pointer;
}

.package-card--active {
  background: linear-gradient(180deg, #f9eef8, #fff);
  border-color: #dca4cb;
}

.package-badge {
  color: #d25286;
  font-size: 12px;
  font-weight: 700;
}

.package-card h3 {
  margin: 12px 0 0;
  color: #4e3465;
}

.package-amount {
  margin-top: 8px;
  color: #382349;
  font-size: 26px;
  font-weight: 800;
}

.package-price {
  margin-top: 8px;
  color: #b15d73;
  font-weight: 700;
}

.package-card p {
  margin: 12px 0 0;
  color: #8f7ca1;
  line-height: 1.7;
}

.guide-card ul {
  margin: 14px 0 0;
  padding-left: 18px;
  color: #8d7aa0;
  line-height: 1.9;
}

@media (max-width: 1200px) {
  .top-grid,
  .mid-grid,
  .checkout-current,
  .package-grid {
    grid-template-columns: 1fr;
  }

  .quick-products {
    grid-template-columns: 1fr;
  }
}
</style>
