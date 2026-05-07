<template>
  <div class="app-wrapper">
    <header class="navbar">
      <div class="container nav-inner">
        <router-link to="/" class="logo">
          <span class="logo-icon">✦</span>
          <span>酸奶真君的神秘小站</span>
        </router-link>
        <nav class="nav-links">
          <template v-for="menu in menus" :key="menu.id">
            <a v-if="isExternal(menu.path)" :href="menu.path" target="_blank" rel="noopener" class="nav-link">{{ menu.name }}</a>
            <router-link v-else :to="menu.path" class="nav-link" exact-active-class="router-link-exact-active">{{ menu.name }}</router-link>
          </template>
        </nav>
        <div class="mobile-menu-btn" @click="menuOpen = !menuOpen">
          <el-icon :size="24"><Menu /></el-icon>
        </div>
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
    <!-- 移动端侧边菜单 -->
    <div class="mobile-menu-overlay" v-if="menuOpen" @click="menuOpen = false"></div>
    <div class="mobile-menu" :class="{ open: menuOpen }">
      <div class="mobile-menu-header">
        <span class="mobile-menu-title">✦ 酸奶真君</span>
        <el-icon class="mobile-menu-close" @click="menuOpen = false"><Close /></el-icon>
      </div>
      <nav class="mobile-menu-links">
        <template v-for="menu in menus" :key="menu.id">
          <a v-if="isExternal(menu.path)" :href="menu.path" target="_blank" rel="noopener" class="mobile-menu-link">{{ menu.name }}</a>
          <router-link v-else :to="menu.path" class="mobile-menu-link" @click="menuOpen = false">{{ menu.name }}</router-link>
        </template>
        <router-link v-if="user && (user.role?.name === 'super_admin' || user.role === 'admin' || user.permissions?.length > 0)" to="/admin" class="mobile-menu-link" @click="menuOpen = false">
          后台管理
        </router-link>
      </nav>
      <div class="mobile-menu-footer">
        <template v-if="user">
          <div class="mobile-user-info">
            <el-avatar :size="36" :src="user.avatar || undefined" class="user-avatar">
              {{ user.nickname?.charAt(0) }}
            </el-avatar>
            <span class="nickname">{{ user.nickname }}</span>
          </div>
          <el-button type="danger" text @click="handleCommand('logout'); menuOpen = false">退出登录</el-button>
        </template>
        <template v-else>
          <router-link to="/login" class="mobile-login-btn" @click="menuOpen = false">登录</router-link>
        </template>
      </div>
    </div>
    <main class="main-content">
      <router-view />
    </main>
    <footer class="footer">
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
import { Setting, SwitchButton, Menu, Close } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const menus = ref([])
const menuOpen = ref(false)

const isExternal = (path) => /^https?:\/\//.test(path)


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
  .mobile-menu-btn { display: flex; }
  .nav-inner { gap: 16px; height: 56px; }
  .logo span:not(.logo-icon) { font-size: 15px; }
  .main-content { padding: 20px 0; }
  .footer { padding: 28px 0; }
  .footer-logo { font-size: 14px; }
  .footer-inner { flex-direction: column; gap: 16px; text-align: center; }
  .footer-links { text-align: center; }
}

/* 移动端汉堡菜单按钮 */
.mobile-menu-btn {
  display: none;
  cursor: pointer;
  padding: 8px;
  color: var(--text);
  align-items: center;
  justify-content: center;
}

/* 移动端侧边菜单遮罩 */
.mobile-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 200;
  animation: fadeIn 0.3s ease;
}

/* 移动端侧边菜单 */
.mobile-menu {
  position: fixed;
  top: 0;
  right: -280px;
  width: 280px;
  height: 100vh;
  background: var(--card-bg);
  z-index: 201;
  display: flex;
  flex-direction: column;
  transition: right 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: -4px 0 20px rgba(0, 0, 0, 0.1);
}

.mobile-menu.open {
  right: 0;
}

.mobile-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.mobile-menu-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--primary);
}

.mobile-menu-close {
  cursor: pointer;
  color: var(--text-secondary);
  font-size: 20px;
}

.mobile-menu-links {
  flex: 1;
  padding: 16px 0;
  overflow-y: auto;
}

.mobile-menu-link {
  display: block;
  padding: 14px 20px;
  font-size: 15px;
  font-weight: 500;
  color: var(--text);
  transition: var(--transition);
}

.mobile-menu-link:hover {
  background: rgba(99, 102, 241, 0.06);
  color: var(--primary);
}

.mobile-menu-link.router-link-exact-active {
  background: rgba(99, 102, 241, 0.08);
  color: var(--primary);
  font-weight: 600;
  border-left: 3px solid var(--primary);
}

.mobile-menu-footer {
  padding: 20px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mobile-user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mobile-login-btn {
  display: block;
  width: 100%;
  padding: 10px;
  text-align: center;
  background: var(--primary-bg);
  color: #fff !important;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
