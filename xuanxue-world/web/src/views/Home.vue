<template>
  <div class="home-page">
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">{{ t('home.eyebrow') }}</span>
          <h1>{{ t('home.title') }}</h1>
          <p>{{ t('home.subtitle') }}</p>
          <div class="hero-actions">
            <router-link to="/docs" class="primary-btn">{{ t('home.primary') }}</router-link>
            <router-link :to="workbenchPath" class="secondary-btn">{{ t('home.secondary') }}</router-link>
          </div>
        </div>

        <div class="hero-board">
          <div class="hero-board__card">
            <strong>{{ t('nav.docs') }}</strong>
            <span>{{ t('docs.sections.start.desc') }}</span>
          </div>
          <div class="hero-board__card">
            <strong>{{ t('nav.changelog') }}</strong>
            <span>{{ t('changelog.subtitle') }}</span>
          </div>
          <div class="hero-board__card">
            <strong>{{ t('nav.academy') }}</strong>
            <span>{{ t('academy.subtitle') }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="container section-block">
      <div class="section-header">
        <h2>{{ t('home.toolsTitle') }}</h2>
      </div>
      <div class="tool-grid">
        <article v-for="tool in tools" :key="tool.title" class="tool-card">
          <strong>{{ tool.title }}</strong>
          <p>{{ tool.desc }}</p>
        </article>
      </div>
    </section>

    <section class="container section-block">
      <div class="section-header">
        <h2>{{ t('home.featuresTitle') }}</h2>
      </div>
      <div class="feature-grid">
        <article v-for="feature in features" :key="feature.title" class="feature-card">
          <strong>{{ feature.title }}</strong>
          <p>{{ feature.desc }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserStore } from '../stores/user'
import { useLocale } from '../composables/useLocale'

const { t } = useLocale()
const userStore = useUserStore()
const { user } = storeToRefs(userStore)

const workbenchPath = computed(() => (user.value?.permissions?.length ? '/admin' : '/login'))

const tools = computed(() => ([
  { title: t('workbench.menu.bazi'), desc: t('tools.baziDesc') },
  { title: t('workbench.menu.ziwei'), desc: t('tools.ziweiDesc') },
  { title: t('workbench.menu.meihua'), desc: t('workbench.subtitle') },
]))

const features = computed(() => ([
  { title: t('nav.docs'), desc: t('docs.sections.start.desc') },
  { title: t('nav.workbench'), desc: t('workbench.subtitle') },
  { title: t('nav.academy'), desc: t('academy.subtitle') },
]))
</script>

<style scoped>
.hero {
  padding: 74px 0 60px;
  background:
    radial-gradient(circle at top right, rgba(251, 191, 36, 0.16), transparent 24%),
    linear-gradient(135deg, #0f172a 0%, #1e293b 58%, #7c2d12 100%);
  border-radius: 0 0 40px 40px;
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 24px;
  align-items: stretch;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 999px;
  color: #fde68a;
  background: rgba(255, 255, 255, 0.08);
  font-size: 12px;
  letter-spacing: 0.08em;
}

.hero-copy h1 {
  margin: 18px 0 14px;
  color: #fff7ed;
  font-size: 50px;
  line-height: 1.06;
}

.hero-copy p {
  color: rgba(255, 247, 237, 0.8);
  font-size: 16px;
  line-height: 1.9;
  max-width: 720px;
}

.hero-actions {
  display: flex;
  gap: 12px;
  margin-top: 26px;
}

.primary-btn,
.secondary-btn {
  display: inline-flex;
  align-items: center;
  padding: 12px 18px;
  border-radius: 999px;
  font-weight: 800;
}

.primary-btn {
  background: #f59e0b;
  color: #111827 !important;
}

.secondary-btn {
  color: #fff7ed !important;
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.hero-board {
  display: grid;
  gap: 14px;
}

.hero-board__card {
  padding: 20px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff7ed;
}

.hero-board__card strong {
  display: block;
  margin-bottom: 8px;
  font-size: 22px;
}

.hero-board__card span {
  color: rgba(255, 247, 237, 0.76);
  line-height: 1.7;
}

.section-block {
  margin-top: 38px;
}

.section-header {
  margin-bottom: 18px;
}

.section-header h2 {
  font-size: 24px;
  color: var(--text);
}

.tool-grid,
.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.tool-card,
.feature-card {
  padding: 24px;
  border-radius: 24px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.tool-card strong,
.feature-card strong {
  display: block;
  color: var(--text);
  font-size: 20px;
}

.tool-card p,
.feature-card p {
  margin-top: 12px;
  color: var(--text-secondary);
  line-height: 1.8;
}

@media (max-width: 900px) {
  .hero-grid,
  .tool-grid,
  .feature-grid {
    grid-template-columns: 1fr;
  }

  .hero {
    padding: 48px 0;
  }

  .hero-copy h1 {
    font-size: 34px;
  }

  .hero-actions {
    flex-direction: column;
  }
}
</style>
