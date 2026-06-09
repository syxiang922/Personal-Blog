<template>
  <nav :class="['mobile-tabbar', { 'mobile-tabbar--two': !currentModule }]">
    <RouterLink
      to="/admin/xuanxue-home"
      :class="['mobile-tabbar-item', { 'mobile-tabbar-item--active': activeKey === 'home' }]"
    >
      <span class="mobile-tabbar-icon">宫</span>
      <span class="mobile-tabbar-label">首页</span>
    </RouterLink>

    <div class="mobile-tabbar-module" v-if="currentModule">
      <div class="mobile-tabbar-module__lines">
        <span class="mobile-tabbar-module__line1">{{ currentModuleLine1 }}</span>
        <span class="mobile-tabbar-module__line2">{{ currentModuleLine2 }}</span>
      </div>
    </div>

    <RouterLink
      to="/admin/xuanxue-me"
      :class="['mobile-tabbar-item', { 'mobile-tabbar-item--active': activeKey === 'me' }]"
    >
      <span class="mobile-tabbar-icon">我</span>
      <span class="mobile-tabbar-label">我的</span>
    </RouterLink>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const ME_PATHS = [
  '/admin/xuanxue-me',
  '/admin/profile',
  '/admin/change-password',
  '/admin/my-quota',
  '/admin/profile-mobile',
  '/admin/change-password-mobile',
  '/admin/my-quota-mobile',
]

const activeKey = computed(() => {
  const path = route.path
  if (ME_PATHS.includes(path)) return 'me'
  if (currentModule.value) return 'module'
  return 'home'
})

const currentModule = computed(() => {
  const path = route.path
  if (path.startsWith('/admin/bazi') || path.startsWith('/admin/xuanxue-history')) return 'bazi'
  if (path.startsWith('/admin/meihua')) return 'meihua'
  if (path.startsWith('/admin/liuyao')) return 'liuyao'
  if (path.startsWith('/admin/ziwei')) return 'ziwei'
  return ''
})

const currentModuleLine1 = computed(() => {
  const m = currentModule.value
  if (m === 'bazi') return '命'
  if (m === 'meihua') return '梅'
  if (m === 'liuyao') return '六'
  if (m === 'ziwei') return '紫'
  return ''
})

const currentModuleLine2 = computed(() => {
  const m = currentModule.value
  if (m === 'bazi') return '八字'
  if (m === 'meihua') return '梅花'
  if (m === 'liuyao') return '六爻'
  if (m === 'ziwei') return '斗数'
  return ''
})
</script>

<style scoped>
.mobile-tabbar {
  display: none;
}

@media (max-width: 768px) {
  .mobile-tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 40;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 0;
    padding: 8px 10px calc(8px + env(safe-area-inset-bottom, 0px));
    background: rgba(255, 255, 255, 0.96);
    border-top: 1px solid #f0e6d6;
    backdrop-filter: blur(14px);
  }

  .mobile-tabbar--two {
    grid-template-columns: 1fr 1fr;
  }

  .mobile-tabbar-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 52px;
    border-radius: 14px;
    text-decoration: none;
    color: #a8a29e;
    transition: all 0.2s ease;
  }

  .mobile-tabbar-item--active {
    background: rgba(180, 83, 9, 0.08);
    color: #b45309;
  }

  .mobile-tabbar-icon {
    font-size: 15px;
    font-weight: 700;
    line-height: 1;
  }

  .mobile-tabbar-label {
    font-size: 11px;
    font-weight: 600;
    line-height: 1.1;
  }

  .mobile-tabbar-module {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 12px;
    min-height: 52px;
    border-radius: 14px;
    background: rgba(180, 83, 9, 0.08);
  }

  .mobile-tabbar-module__lines {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
  }

  .mobile-tabbar-module__line1 {
    font-size: 15px;
    font-weight: 700;
    color: #b45309;
    line-height: 1.2;
  }

  .mobile-tabbar-module__line2 {
    font-size: 10px;
    font-weight: 600;
    color: #b45309;
    letter-spacing: 0.06em;
    line-height: 1.2;
    opacity: 0.85;
  }
}
</style>
