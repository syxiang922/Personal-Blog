<template>
  <div class="mobile-home">
    <section class="hero">
      <span>{{ t('mobile.title') }}</span>
      <h1>{{ t('brand') }}</h1>
      <p>{{ t('mobile.subtitle') }}</p>
    </section>
    <div class="mobile-cards">
      <router-link to="/bazi" class="mobile-card">
        <strong>{{ t('tools.baziTitle') }}</strong>
        <p>{{ t('tools.baziDesc') }}</p>
      </router-link>
      <router-link to="/ziwei" class="mobile-card">
        <strong>{{ t('tools.ziweiTitle') }}</strong>
        <p>{{ t('tools.ziweiDesc') }}</p>
      </router-link>
      <router-link to="/fengshui" class="mobile-card">
        <strong>{{ t('tools.fengshuiTitle') }}</strong>
        <p>{{ t('tools.fengshuiDesc') }}</p>
      </router-link>
      <router-link to="/invite" class="mobile-card">
        <strong>{{ t('invite.title') }}</strong>
        <p>{{ t('invite.subtitle') }}</p>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { useLocale } from '../composables/useLocale'
const { t } = useLocale()
</script>

<style scoped>
.mobile-home {
  max-width: 460px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.hero {
  padding: 24px 20px;
  border-radius: 28px;
  color: #fff8ef;
  background: linear-gradient(160deg, #111827, #1f2937 60%, #7c2d12);
}
.hero span {
  font-size: 12px;
  letter-spacing: 0.08em;
}
.hero h1 {
  margin: 10px 0 8px;
  font-size: 28px;
}
.mobile-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.mobile-card {
  display: block;
  padding: 18px;
  border-radius: 22px;
  background: #fff;
  border: 1px solid #e5e7eb;
  color: #111827;
}
.mobile-card p {
  margin: 8px 0 0;
  color: #6b7280;
  font-size: 13px;
  line-height: 1.6;
}
</style>
