<template>
  <div class="app-wrapper">
    <header class="navbar">
      <div class="container nav-inner">
        <router-link to="/" class="logo">
          <span class="logo-icon">✦</span>
          <span>酸奶真君的神秘小站</span>
        </router-link>
        <nav class="nav-links">
          <router-link v-for="menu in menus" :key="menu.id" :to="menu.path" class="nav-link" exact-active-class="router-link-exact-active">
            {{ menu.name }}
          </router-link>
        </nav>
        <div class="nav-right">
          <template v-if="user">
            <el-dropdown @command="handleCommand">
              <span class="user-info">
                <el-avatar :size="32" :src="user.avatar || undefined" class="user-avatar">
                  {{ user.nickname?.charAt(0) }}
                </el-avatar>
                <span class="nickname">{{ user.nickname }}</span>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="user.role?.name === 'super_admin' || user.role === 'admin' || user.permissions?.length > 0" command="admin">
                    <el-icon><Setting /></el-icon>后台管理
                  </el-dropdown-item>
                  <el-dropdown-item command="logout" divided>
                    <el-icon><SwitchButton /></el-icon>退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <router-link to="/login" class="login-btn">登录</router-link>
          </template>
        </div>
      </div>
    </header>
    <main class="main-content" :class="{ 'no-footer': isLifePage }">
      <router-view />
    </main>
    <footer class="footer" v-if="!isLifePage">
      <div class="container footer-inner">
        <div class="footer-brand">
          <span class="footer-logo">✦ 酸奶真君的神秘小站</span>
          <p class="footer-desc">探索技术的无限可能</p>
        </div>
        <div class="footer-links">
          <p>&copy; 2026 All rights reserved.</p>
          <p>
            <a href="https://beian.miit.gov.cn/" target="_blank" rel="nofollow noopener">浙ICP备2026017348号-1</a>
            <span class="footer-divider">|</span>
            <router-link to="/about">用户协议</router-link>
            <span class="footer-divider">|</span>
            <router-link to="/about">隐私政策</router-link>
          </p>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'
import { getMenus } from '../api'
import { storeToRefs } from 'pinia'
import { Setting, SwitchButton } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const menus = ref([])

const isLifePage = computed(() => route.path === '/life')

onMounted(async () => {
  const res = await getMenus({ type: 'front' })
  if (res.code === 200) menus.value = res.data.filter(m => m.type === 'front')
  if (userStore.token) await userStore.fetchProfile()
})

const handleCommand = (cmd) => {
  if (cmd === 'admin') router.push('/admin')
  else if (cmd === 'logout') {
    userStore.logout()
    router.push('/')
  }
}
</script>

<style scoped>
.navbar {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(226, 232, 240, 0.6);
  position: sticky;
  top: 0;
  z-index: 100;
}
.nav-inner {
  display: flex;
  align-items: center;
  height: 64px;
  gap: 32px;
}
.logo {
  font-size: 18px;
  font-weight: 700;
  color: var(--primary) !important;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: var(--transition);
}
.logo:hover { color: var(--accent) !important; }
.logo-icon {
  font-size: 22px;
  background: var(--primary-bg);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.nav-links {
  display: flex;
  gap: 8px;
  flex: 1;
}
.nav-link {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: var(--transition);
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  position: relative;
}
.nav-link:hover {
  color: var(--primary);
  background: rgba(99, 102, 241, 0.06);
}
.nav-link.router-link-exact-active {
  color: var(--primary);
  background: rgba(99, 102, 241, 0.08);
  font-weight: 600;
}
.nav-right { display: flex; align-items: center; }
.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 12px 4px 4px;
  border-radius: 24px;
  transition: var(--transition);
}
.user-info:hover { background: rgba(99, 102, 241, 0.06); }
.user-avatar {
  background: var(--primary-bg) !important;
  color: #fff !important;
  font-weight: 600;
}
.nickname { font-size: 14px; font-weight: 500; color: var(--text); }
.login-btn {
  padding: 8px 24px;
  background: var(--primary-bg);
  color: #fff !important;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
  transition: var(--transition);
  box-shadow: 0 2px 8px rgba(99,102,241,0.3);
}
.login-btn:hover {
  color: #fff !important;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99,102,241,0.4);
}
.main-content {
  flex: 1;
  padding: 32px 0;
  background: var(--bg);
}
.main-content.no-footer {
  padding: 0;
}
.footer {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  padding: 40px 0;
}
.footer-inner {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.footer-logo {
  font-size: 16px;
  font-weight: 600;
  color: #f1f5f9;
}
.footer-desc {
  font-size: 13px;
  color: #94a3b8;
}
.footer-links { text-align: right; }
.footer-links p {
  font-size: 13px;
  color: #94a3b8;
  margin-bottom: 8px;
}
.footer-links a, .footer-links .router-link-exact-active { color: #94a3b8; transition: var(--transition); text-decoration: none; }
.footer-links a:hover, .footer-links .router-link-exact-active:hover { color: var(--accent-light); }
.footer-divider { color: #475569; margin: 0 8px; }

@media (max-width: 640px) {
  .nav-links { display: none; }
  .footer-inner { flex-direction: column; gap: 16px; text-align: center; }
  .footer-links { text-align: center; }
}
</style>
