<template>
  <div class="app-wrapper">
    <header class="site-header">
      <div class="container header-inner">
        <router-link to="/" class="brand">
          <span class="brand-mark">玄</span>
          <span>{{ t('brand') }}</span>
        </router-link>

        <nav class="site-nav">
          <router-link v-for="item in menus" :key="item.path" :to="item.path" class="site-nav__link">
            {{ item.label }}
          </router-link>
        </nav>

        <div class="site-actions">
          <LocaleSwitch />
          <router-link v-if="user?.permissions?.length" to="/admin" class="workbench-btn">{{ t('nav.workbench') }}</router-link>
          <template v-else-if="user">
            <span class="user-badge">{{ user.nickname }}</span>
          </template>
          <router-link v-else to="/login" class="login-btn">{{ t('nav.login') }}</router-link>
        </div>
      </div>
    </header>

    <main class="main-content">
      <router-view />
    </main>

    <footer class="site-footer">
      <div class="container">
        <p class="footer-disclaimer">
          本站内容基于传统国学数据模型，仅供文化研究与娱乐参考，切勿迷信。使用本服务即代表您同意我们的
          <a href="javascript:void(0)" @click="openDisclaimer">《免责声明与服务条款》</a>
        </p>
      </div>
    </footer>

    <DisclaimerModal ref="disclaimerRef" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserStore } from '../stores/user'
import { useLocale } from '../composables/useLocale'
import LocaleSwitch from '../components/LocaleSwitch.vue'
import DisclaimerModal from '../components/DisclaimerModal.vue'

const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const { t } = useLocale()

const disclaimerRef = ref(null)
const openDisclaimer = () => {
  disclaimerRef.value?.open()
}

const menus = computed(() => ([
  { path: '/', label: t('nav.home') },
  { path: '/docs', label: t('nav.docs') },
  { path: '/changelog', label: t('nav.changelog') },
  { path: '/academy', label: t('nav.academy') },
]))

onMounted(async () => {
  if (userStore.token) await userStore.fetchProfile()
})
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: rgba(255, 251, 245, 0.86);
  border-bottom: 1px solid rgba(217, 119, 6, 0.12);
  backdrop-filter: blur(16px);
}

.header-inner {
  min-height: 78px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: #0f172a !important;
  font-size: 18px;
  font-weight: 800;
}

.brand-mark {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: linear-gradient(135deg, #f59e0b, #b45309);
  color: #fff7ed;
  box-shadow: 0 12px 24px rgba(180, 83, 9, 0.25);
}

.site-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  justify-content: center;
}

.site-nav__link {
  padding: 10px 16px;
  border-radius: 999px;
  color: #475569;
  font-weight: 700;
}

.site-nav__link.router-link-active {
  background: rgba(245, 158, 11, 0.12);
  color: #9a3412;
}

.site-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.workbench-btn,
.login-btn,
.user-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  font-weight: 700;
}

.workbench-btn {
  background: #111827;
  color: #fff7ed !important;
}

.login-btn {
  background: linear-gradient(135deg, #f59e0b, #b45309);
  color: #fff7ed !important;
}

.user-badge {
  background: #fff;
  border: 1px solid #e2e8f0;
  color: #334155;
}

.main-content {
  min-height: calc(100vh - 78px);
  padding: 26px 0 56px;
}

.site-footer {
  padding: 20px 0;
  background: #fafafa;
  border-top: 1px solid #e8e8e8;
}

.footer-disclaimer {
  margin: 0;
  text-align: center;
  font-size: 13px;
  color: #888;
  line-height: 1.6;
}

.footer-disclaimer a {
  color: #5f9f8f;
  text-decoration: none;
  font-weight: 500;
}

.footer-disclaimer a:hover {
  color: #4a8a7a;
  text-decoration: underline;
}

@media (max-width: 840px) {
  .header-inner {
    min-height: 70px;
    flex-wrap: wrap;
    padding-top: 12px;
    padding-bottom: 12px;
  }

  .site-nav {
    order: 3;
    width: 100%;
    justify-content: flex-start;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .main-content {
    padding-top: 18px;
  }

  .site-footer {
    padding: 16px 0;
  }

  .footer-disclaimer {
    font-size: 12px;
    padding: 0 10px;
  }
}
</style>
