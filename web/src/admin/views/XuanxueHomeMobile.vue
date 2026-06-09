<template>
  <div class="mobile-home-page">
    <section class="mobile-home-hero">
      <span class="mobile-home-eyebrow">玄学世界</span>
      <h1>掌上玄学，触手可及</h1>
      <p>八字命盘、梅花易数、六爻占断、紫微斗数，一站式玄学工具平台。</p>
    </section>

    <section class="mobile-home-panel">
      <div class="mobile-home-panel-head">
        <strong>工具入口</strong>
      </div>

      <div class="mobile-home-grid">
        <RouterLink
          v-for="item in tools"
          :key="item.path"
          :to="item.path"
          class="mobile-home-card"
        >
          <span class="mobile-home-card__icon">{{ item.icon }}</span>
          <strong>{{ item.title }}</strong>
          <p>{{ item.desc }}</p>
        </RouterLink>
      </div>
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const tools = [
  { path: '/admin/bazi', title: '八字命盘', desc: '新建命盘、历史排盘、命理解析', icon: '命' },
  { path: '/admin/meihua', title: '梅花易数', desc: '适合起意速断与短线判断', icon: '梅' },
  { path: '/admin/liuyao', title: '六爻占断', desc: '偏问事、应期与事情走向', icon: '卦' },
  { path: '/admin/ziwei', title: '紫微斗数', desc: '宫位全盘，更看结构主题', icon: '星' },
  { path: '/admin/fengshui', title: '风水堪舆', desc: '拍照识别户型，AI 分析布局', icon: '风' },
]
</script>

<style scoped>
.mobile-home-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mobile-home-hero {
  padding: 22px 20px 20px;
  border-radius: 20px;
  background: linear-gradient(135deg, #fef9f0 0%, #fef3e2 40%, #fde8c8 100%);
  border: 1px solid #f5d9a8;
  box-shadow: 0 8px 24px rgba(201, 169, 110, 0.1);
}

.mobile-home-eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.mobile-home-hero h1 {
  margin: 12px 0 8px;
  font-size: 24px;
  line-height: 1.2;
  color: #1c1917;
}

.mobile-home-hero p {
  margin: 0;
  color: #78716c;
  font-size: 13px;
  line-height: 1.7;
}

.mobile-home-panel {
  padding: 18px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.mobile-home-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.mobile-home-panel-head strong {
  color: #1c1917;
  font-size: 16px;
}

.mobile-home-panel-head span {
  color: #a8a29e;
  font-size: 12px;
}

.mobile-home-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.mobile-home-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 128px;
  padding: 16px;
  border-radius: 16px;
  background: linear-gradient(180deg, #fffbf5 0%, #fff8ee 100%);
  border: 1px solid #f0e6d6;
  text-decoration: none;
  transition: all 0.2s ease;
}

.mobile-home-card:active {
  transform: scale(0.97);
}

.mobile-home-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: rgba(180, 83, 9, 0.08);
  border: 1px solid rgba(180, 83, 9, 0.12);
  color: #b45309;
  font-size: 16px;
  font-weight: 700;
}

.mobile-home-card strong {
  color: #1c1917;
  font-size: 15px;
}

.mobile-home-card p {
  margin: 0;
  color: #78716c;
  font-size: 12px;
  line-height: 1.6;
}

@media (min-width: 769px) {
  .mobile-home-page {
    max-width: 680px;
  }
}
</style>
