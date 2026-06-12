<template>
  <div class="changelog-page container">
    <div class="page-header page-header--left">
      <h1>{{ t('changelog.title') }}</h1>
      <p>{{ t('changelog.subtitle') }}</p>
    </div>

    <div class="timeline">
      <article v-for="item in items" :key="item.version" class="timeline-item">
        <div class="timeline-item__head">
          <div>
            <span class="version-pill">{{ item.version }}</span>
            <h2>{{ item.title }}</h2>
          </div>
          <time>{{ item.date }}</time>
        </div>
        <ul>
          <li v-for="entry in item.entries" :key="entry">{{ entry }}</li>
        </ul>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useLocale } from '../composables/useLocale'

const { t } = useLocale()

const items = computed(() => [
  {
    version: 'v0.4.0',
    title: t('changelog.items.0.title'),
    date: '2026-06-12',
    entries: [
      t('changelog.items.0.entries.0'),
      t('changelog.items.0.entries.1'),
      t('changelog.items.0.entries.2'),
    ],
  },
  {
    version: 'v0.3.0',
    title: t('changelog.items.1.title'),
    date: '2026-06-11',
    entries: [
      t('changelog.items.1.entries.0'),
      t('changelog.items.1.entries.1'),
      t('changelog.items.1.entries.2'),
    ],
  },
])
</script>

<style scoped>
.page-header--left {
  text-align: left;
  padding-top: 8px;
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.timeline-item {
  padding: 24px 26px;
  border-radius: 24px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.timeline-item__head {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 16px;
}

.timeline-item__head h2 {
  margin-top: 12px;
  color: var(--text);
  font-size: 22px;
}

.timeline-item__head time {
  color: var(--text-muted);
  font-size: 13px;
}

.version-pill {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
  font-weight: 700;
  font-size: 12px;
}

.timeline-item ul {
  padding-left: 18px;
  color: var(--text-secondary);
}

.timeline-item li + li {
  margin-top: 8px;
}

@media (max-width: 768px) {
  .timeline-item__head {
    flex-direction: column;
  }
}
</style>
