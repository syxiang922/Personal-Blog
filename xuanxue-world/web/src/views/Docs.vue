<template>
  <div class="docs-page container">
    <section class="page-hero">
      <span class="hero-badge">{{ t('docs.badge') }}</span>
      <h1>{{ t('docs.title') }}</h1>
      <p>{{ t('docs.subtitle') }}</p>
      <div class="hero-actions">
        <router-link v-if="user" to="/admin" class="primary-btn">{{ t('docs.enterWorkbench') }}</router-link>
        <router-link v-else to="/login" class="primary-btn">{{ t('nav.login') }}</router-link>
      </div>
    </section>

    <section class="doc-grid">
      <article v-for="section in sections" :key="section.title" class="doc-card">
        <h2>{{ section.title }}</h2>
        <p>{{ section.desc }}</p>
        <ul>
          <li v-for="item in section.items" :key="item">{{ item }}</li>
        </ul>
      </article>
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

const sections = computed(() => [
  {
    title: t('docs.sections.start.title'),
    desc: t('docs.sections.start.desc'),
    items: [
      t('docs.sections.start.items.0'),
      t('docs.sections.start.items.1'),
      t('docs.sections.start.items.2'),
    ],
  },
  {
    title: t('docs.sections.flow.title'),
    desc: t('docs.sections.flow.desc'),
    items: [
      t('docs.sections.flow.items.0'),
      t('docs.sections.flow.items.1'),
      t('docs.sections.flow.items.2'),
    ],
  },
  {
    title: t('docs.sections.tips.title'),
    desc: t('docs.sections.tips.desc'),
    items: [
      t('docs.sections.tips.items.0'),
      t('docs.sections.tips.items.1'),
      t('docs.sections.tips.items.2'),
    ],
  },
])
</script>

<style scoped>
.docs-page {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.page-hero {
  padding: 40px;
  border-radius: 32px;
  background:
    radial-gradient(circle at top right, rgba(245, 158, 11, 0.2), transparent 28%),
    linear-gradient(135deg, #1f2937 0%, #0f172a 58%, #78350f 100%);
  color: #fff7ed;
}

.hero-badge {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #fde68a;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.page-hero h1 {
  margin: 18px 0 12px;
  font-size: 42px;
  line-height: 1.1;
}

.page-hero p {
  max-width: 760px;
  color: rgba(255, 247, 237, 0.82);
  line-height: 1.8;
}

.hero-actions {
  margin-top: 20px;
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  padding: 12px 18px;
  border-radius: 999px;
  background: #f59e0b;
  color: #111827 !important;
  font-weight: 700;
}

.doc-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.doc-card {
  padding: 26px;
  border-radius: 24px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.doc-card h2 {
  margin-bottom: 10px;
  color: var(--text);
  font-size: 22px;
}

.doc-card p {
  color: var(--text-secondary);
  line-height: 1.7;
}

.doc-card ul {
  margin-top: 16px;
  padding-left: 18px;
  color: var(--text);
}

.doc-card li + li {
  margin-top: 8px;
}

@media (max-width: 900px) {
  .doc-grid {
    grid-template-columns: 1fr;
  }

  .page-hero {
    padding: 28px 22px;
  }

  .page-hero h1 {
    font-size: 30px;
  }
}
</style>
