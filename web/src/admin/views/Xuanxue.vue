<template>
  <div>
    <h2 class="page-title">{{ pageTitle }}（开发中）</h2>
    <div class="admin-card">
      <el-empty description="玄学解析功能正在开发中，敬请期待..." />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const pageTitle = computed(() => {
  const map = {
    '/admin/bazi': '八字解析',
    '/admin/meihua': '梅花解析',
    '/admin/liuyao': '六爻解析',
    '/admin/ziwei': '紫微解析',
  }
  return map[route.path] || '玄学世界'
})
</script>

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 24px;
  color: var(--text);
}
.admin-card {
  background: #fff;
  border-radius: var(--radius);
  padding: 40px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}
</style>
