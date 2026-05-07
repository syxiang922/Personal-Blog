<template>
  <div class="about-page container">
    <div class="about-card" v-if="content">
      <div v-html="content"></div>
    </div>
    <div class="about-card placeholder" v-else>
      <div class="placeholder-content">
        <span class="placeholder-icon">🏗️</span>
        <h2>关于页面</h2>
        <p>站长正在精心编写中，敬请期待...</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getSiteConfig } from '../api'

const content = ref('')

onMounted(async () => {
  const res = await getSiteConfig('about')
  if (res.code === 200 && res.data?.value) content.value = res.data.value
})
</script>

<style scoped>
.about-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 48px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
  min-height: 400px;
  line-height: 1.8;
  font-size: 15px;
  color: var(--text);
}
.about-card :deep(img) { max-width: 100%; border-radius: var(--radius-sm); margin: 16px 0; }
.about-card :deep(h1), .about-card :deep(h2), .about-card :deep(h3) {
  margin: 24px 0 12px;
  color: var(--text);
}
.about-card :deep(p) { margin-bottom: 12px; color: var(--text-secondary); }
.about-card :deep(pre) {
  background: #0f172a;
  color: #e2e8f0;
  padding: 16px;
  border-radius: var(--radius-sm);
  overflow-x: auto;
}
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}
.placeholder-content { text-align: center; }
.placeholder-icon { font-size: 48px; display: block; margin-bottom: 16px; }
.placeholder-content h2 { font-size: 24px; font-weight: 700; margin-bottom: 8px; color: var(--text); }
.placeholder-content p { color: var(--text-muted); font-size: 15px; }

@media (max-width: 640px) {
  .about-card { padding: 24px 20px; min-height: auto; }
  .placeholder-icon { font-size: 36px; }
  .placeholder-content h2 { font-size: 20px; }
}
</style>
