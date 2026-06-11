<template>
  <div class="admin-layout">
    <aside class="sidebar" :class="{ collapsed }">
      <div class="sidebar-header">
        <span class="sidebar-icon">✦</span>
        <span class="sidebar-title" v-show="!collapsed">管理后台</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        :collapse="collapsed"
        :collapse-transition="false"
        router
        class="sidebar-menu"
      >
        <template v-for="item in visibleMenus" :key="item.id || item.name">
          <el-sub-menu v-if="item.isGroup || (item.children && item.children.length)" :index="item.path || item.name">
            <template #title>
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.name }}</span>
            </template>
            <template v-for="child in item.children" :key="child.id">
              <a v-if="isExternal(child.path)" :href="child.path" target="_blank" class="sidebar-external-link">
                <span>{{ child.name }}</span>
                <el-icon class="link-arrow"><TopRight /></el-icon>
              </a>
              <el-menu-item v-else :index="child.path">
                <span>{{ child.name }}</span>
              </el-menu-item>
            </template>
          </el-sub-menu>
          <a v-else-if="isExternal(item.path)" :href="item.path" target="_blank" class="sidebar-external-link">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.name }}</span>
            <el-icon class="link-arrow"><TopRight /></el-icon>
          </a>
          <el-menu-item v-else :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.name }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </aside>

    <div class="main-area">
      <header v-if="!shouldUseMobileXuanxueLayout" class="admin-header">
        <div class="header-left">
          <el-button :icon="collapsed ? Expand : Fold" text @click="collapsed = !collapsed" class="collapse-btn" />
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">前台首页</el-breadcrumb-item>
            <el-breadcrumb-item>管理后台</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <router-link to="/" class="front-link">
            <el-icon><Monitor /></el-icon> 查看前台
          </router-link>
          <el-dropdown @command="handleDropdown" trigger="hover">
            <span class="avatar-trigger">
              <el-avatar :key="avatarUrl || 'admin-layout-avatar-empty'" :size="32" :src="avatarUrl || undefined" class="user-avatar">
                {{ user?.nickname?.charAt(0) || '?' }}
              </el-avatar>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>个人信息
                </el-dropdown-item>
                <el-dropdown-item command="password">
                  <el-icon><Key /></el-icon>修改密码
                </el-dropdown-item>
                <el-dropdown-item command="quota">
                  <el-icon><Odometer /></el-icon>玄学世界额度
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>
      <main ref="mainRef" :class="['admin-main', { 'admin-main--mobile-xuanxue': shouldUseMobileXuanxueLayout }]">
        <router-view v-slot="{ Component }">
          <keep-alive :include="cachedViews">
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, markRaw } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'
import { getProfile, getAdminNavMenus } from '../api'
import {
  Odometer, Document, Connection, ChatDotRound, Menu as MenuIcon,
  User, TrendCharts, Setting, Monitor, SwitchButton, Fold, Expand, TopRight,
  Key, Avatar, Star, Compass, Sunrise, Grid, MagicStick, Link as LinkIcon, Cpu, Notebook, Ticket,
} from '@element-plus/icons-vue'

const iconMap = markRaw({
  Odometer, Document, Connection, ChatDotRound, Menu: MenuIcon,
  User, TrendCharts, Setting, Key, Avatar, Star, Compass, Sunrise, Grid, MagicStick, Link: LinkIcon, Cpu, Notebook, Ticket,
})

const Menu = MenuIcon

const cachedViews = ['AdminBazi']

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const collapsed = ref(false)
const permissions = ref([])
const menus = ref([])
const isMobileViewport = ref(false)
const mainRef = ref(null)

const activeMenu = computed(() => route.path)

// 路由切换时滚动主内容区到顶部
watch(() => route.path, () => {
  if (mainRef.value) {
    mainRef.value.scrollTop = 0
  }
})

const avatarUrl = computed(() => {
  const url = user.value?.avatar
  if (!url) return ''
  if (url.startsWith('http')) return url
  if (url.startsWith('/api')) return url
  if (url.startsWith('/uploads')) return url
  return `/api${url}`
})

const isMobileXuanxueRoute = computed(() => [
  '/admin/xuanxue-home',
  '/admin/bazi',
  '/admin/bazi/create',
  '/admin/bazi/shichen',
  '/admin/meihua',
  '/admin/liuyao',
  '/admin/ziwei',
  '/admin/xuanxue-history',
  '/admin/xuanxue-me',
  '/admin/profile-mobile',
  '/admin/change-password-mobile',
  '/admin/my-quota-mobile',
].includes(route.path))

const shouldUseMobileXuanxueLayout = computed(() => isMobileViewport.value && isMobileXuanxueRoute.value)

const isExternal = (path) => /^https?:\/\//.test(path)

const normalizePermissions = permissions => {
  const normalized = new Set(permissions || [])
  if (normalized.has('card_key')) {
    normalized.add('card_key_unused')
    normalized.add('card_key_used')
  }
  return Array.from(normalized)
}

const buildMenuTree = sourceMenus => {
  const rootGroups = sourceMenus.filter(item => Number(item.parent_id || 0) === 0 && !!item.is_group)
  const groupById = new Map(rootGroups.map(item => [item.id, item]))
  const groupBySortOrder = new Map()

  rootGroups.forEach(item => {
    if (!groupBySortOrder.has(item.sort_order)) {
      groupBySortOrder.set(item.sort_order, [])
    }
    groupBySortOrder.get(item.sort_order).push(item)
  })

  const normalizedMenus = sourceMenus.map(item => {
    const rawParentId = Number(item.parent_id || 0)
    let normalizedParentId = 0

    if (rawParentId > 0) {
      const legacyMatch = groupBySortOrder.get(rawParentId) || []
      if (legacyMatch.length === 1) {
        normalizedParentId = legacyMatch[0].id
      } else if (groupById.has(rawParentId)) {
        normalizedParentId = rawParentId
      }
    }

    return {
      ...item,
      parent_id: normalizedParentId,
    }
  })

  const childrenMap = new Map()
  normalizedMenus.forEach(item => {
    const parentId = Number(item.parent_id || 0)
    if (!childrenMap.has(parentId)) {
      childrenMap.set(parentId, [])
    }
    childrenMap.get(parentId).push(item)
  })

  const buildChildren = parentId => {
    return (childrenMap.get(parentId) || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(item => ({
        ...item,
        children: item.is_group ? buildChildren(item.id) : [],
        isGroup: !!item.is_group,
      }))
  }

  return (childrenMap.get(0) || [])
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(item => ({
      ...item,
      children: item.is_group ? buildChildren(item.id) : [],
      isGroup: !!item.is_group,
    }))
    .filter(item => !item.isGroup || item.children.length > 0)
}

const visibleMenus = computed(() => {
  const filtered = menus.value.filter(item => {
    if (!item.permission) return true
    return permissions.value.includes(item.permission)
  })
  return buildMenuTree(filtered)
})

const loadPermissions = async () => {
  try {
    const res = await getProfile()
    if (res.code === 200) {
      permissions.value = normalizePermissions(res.data.permissions || [])
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      user.permissions = permissions.value
      localStorage.setItem('user', JSON.stringify(user))
    }
  } catch {
    const stored = localStorage.getItem('user')
    if (stored) {
      try {
        const user = JSON.parse(stored)
        if (user.permissions) permissions.value = normalizePermissions(user.permissions)
      } catch {}
    }
  }
}

const loadMenus = async () => {
  try {
    const res = await getAdminNavMenus()
    if (res.code === 200) {
      if (res.permissions?.length) permissions.value = normalizePermissions(res.permissions)
      menus.value = (res.data || []).map(item => ({
        ...item,
        icon: markRaw(iconMap[item.icon] || item.icon),
      }))
    }
  } catch {}
}

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}

const handleDropdown = (cmd) => {
  if (cmd === 'logout') return handleLogout()
  if (cmd === 'profile') return router.push('/admin/profile')
  if (cmd === 'password') return router.push('/admin/change-password')
  if (cmd === 'quota') return router.push('/admin/my-quota')
}

const syncViewport = () => {
  if (typeof window === 'undefined') return
  isMobileViewport.value = window.innerWidth <= 768
}

onMounted(() => {
  syncViewport()
  window.addEventListener('resize', syncViewport)
  loadPermissions()
  loadMenus()
})

onBeforeUnmount(() => {
  if (typeof window === 'undefined') return
  window.removeEventListener('resize', syncViewport)
})
</script>

<style scoped>
.admin-layout {
  display: flex;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #f8fafc;
}

/* 侧边栏 */
.sidebar {
  width: 240px;
  background: linear-gradient(180deg, #1e1b4b 0%, #312e81 50%, #3730a3 100%);
  display: flex;
  flex-direction: column;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;
  overflow: hidden;
  box-shadow: 4px 0 12px rgba(0,0,0,0.1);
}
.sidebar.collapsed { width: 64px; }

.sidebar-header {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  flex-shrink: 0;
}
.sidebar-icon {
  font-size: 24px;
  color: #a5b4fc;
  flex-shrink: 0;
}
.sidebar-title {
  font-size: 16px;
  font-weight: 700;
  color: #e0e7ff;
  white-space: nowrap;
}

.sidebar-menu {
  border: none !important;
  background: transparent !important;
  padding: 8px;
  flex: 1;
  overflow-y: auto;
}
.sidebar-menu::-webkit-scrollbar { width: 0; }

.sidebar-menu :deep(.el-menu-item),
.sidebar-menu :deep(.el-sub-menu__title) {
  color: #c7d2fe !important;
  border-radius: var(--radius-sm);
  margin-bottom: 2px;
  height: 44px;
  line-height: 44px;
  transition: all 0.2s;
}
.sidebar-menu :deep(.el-menu-item:hover),
.sidebar-menu :deep(.el-sub-menu__title:hover) {
  background: rgba(255,255,255,0.08) !important;
  color: #fff !important;
}
.sidebar-menu :deep(.el-menu-item.is-active) {
  background: rgba(255,255,255,0.15) !important;
  color: #fff !important;
  font-weight: 600;
}
.sidebar-menu :deep(.el-menu-item .el-icon),
.sidebar-menu :deep(.el-sub-menu__title .el-icon) {
  font-size: 18px;
  margin-right: 8px;
}
.sidebar-menu :deep(.el-sub-menu .el-menu-item) {
  padding-left: 52px !important;
  height: 40px;
  line-height: 40px;
}
.sidebar-menu :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  color: #fff !important;
}
.sidebar-menu :deep(.el-sub-menu .el-menu) {
  background: rgba(0, 0, 0, 0.15) !important;
}
.sidebar-menu :deep(.el-sub-menu .el-menu-item) {
  color: #a5b4fc !important;
}
.sidebar-menu :deep(.el-sub-menu .el-menu-item:hover) {
  color: #e0e7ff !important;
  background: rgba(255, 255, 255, 0.05) !important;
}
.sidebar-menu :deep(.el-sub-menu .el-menu-item.is-active) {
  color: #fff !important;
  background: rgba(255, 255, 255, 0.1) !important;
}

/* 主内容区 */
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.admin-header {
  height: 64px;
  background: #fff;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}
.collapse-btn { font-size: 18px; }
.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}
.front-link {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-secondary);
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  transition: var(--transition);
}
.front-link:hover { background: #f1f5f9; color: var(--primary); }
.avatar-trigger {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px;
  border-radius: 50%;
  transition: var(--transition);
}
.avatar-trigger:hover { background: #f1f5f9; }
.user-avatar {
  background: var(--primary-bg) !important;
  color: #fff !important;
  font-weight: 600;
}

.sidebar-external-link {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding-left: 52px !important;
  color: #a5b4fe;
  text-decoration: none;
  border-radius: var(--radius-sm);
  transition: all 0.2s;
  font-size: 14px;
  cursor: pointer;
}
.sidebar-external-link:hover {
  background: rgba(255,255,255,0.05);
  color: #e0e7ff;
}
.sidebar-external-link .link-arrow {
  font-size: 12px;
  opacity: 0.5;
}

.admin-main {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  min-height: 0;
}

@media (max-width: 768px) {
  .admin-layout,
  .main-area,
  .admin-main,
  .admin-main--mobile-xuanxue {
    background: #faf8f5;
  }

  .sidebar {
    display: none;
  }

  .admin-header {
    height: auto;
    min-height: 56px;
    padding: 12px 16px;
  }

  .header-left {
    display: none;
  }

  .header-right {
    width: 100%;
    justify-content: flex-end;
  }

  .front-link {
    display: none;
  }

  .admin-main {
    padding: 16px;
  }

  .admin-main--mobile-xuanxue {
    padding: 16px 16px 88px;
  }
}
</style>
