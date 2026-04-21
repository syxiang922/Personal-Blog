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
        <el-menu-item index="/admin">
          <el-icon><Odometer /></el-icon>
          <span>仪表盘</span>
        </el-menu-item>
        <el-menu-item index="/admin/articles">
          <el-icon><Document /></el-icon>
          <span>文章管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/apis">
          <el-icon><Connection /></el-icon>
          <span>接口管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/comments">
          <el-icon><ChatDotRound /></el-icon>
          <span>评论管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/menus">
          <el-icon><Menu /></el-icon>
          <span>菜单管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/members">
          <el-icon><User /></el-icon>
          <span>会员管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/logs">
          <el-icon><TrendCharts /></el-icon>
          <span>调用日志</span>
        </el-menu-item>
        <el-menu-item index="/admin/config">
          <el-icon><Setting /></el-icon>
          <span>站点配置</span>
        </el-menu-item>
        <a href="/hermes/" target="_blank" class="hermes-link">
          <div class="hermes-link-inner">
            <el-icon><Promotion /></el-icon>
            <span>Hermes 面板</span>
            <el-icon class="link-arrow"><TopRight /></el-icon>
          </div>
        </a>
      </el-menu>
    </aside>

    <div class="main-area">
      <header class="admin-header">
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
          <el-button :icon="SwitchButton" text @click="handleLogout">退出</el-button>
        </div>
      </header>
      <main class="admin-main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'
import {
  Odometer, Document, Connection, ChatDotRound, Menu as MenuIcon,
  User, TrendCharts, Setting, Monitor, SwitchButton, Fold, Expand, Promotion, TopRight
} from '@element-plus/icons-vue'

// Menu is used in el-menu-item, alias MenuIcon to avoid conflict
const Menu = MenuIcon

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const collapsed = ref(false)

const activeMenu = computed(() => route.path)

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: #f0f2f5;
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

.sidebar-menu :deep(.el-menu-item) {
  color: #c7d2fe !important;
  border-radius: var(--radius-sm);
  margin-bottom: 2px;
  height: 44px;
  line-height: 44px;
  transition: all 0.2s;
}
.sidebar-menu :deep(.el-menu-item:hover) {
  background: rgba(255,255,255,0.08) !important;
  color: #fff !important;
}
.sidebar-menu :deep(.el-menu-item.is-active) {
  background: rgba(255,255,255,0.15) !important;
  color: #fff !important;
  font-weight: 600;
}
.sidebar-menu :deep(.el-menu-item .el-icon) {
  font-size: 18px;
  margin-right: 8px;
}

/* 主内容区 */
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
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

.hermes-link {
  display: block;
  text-decoration: none;
  margin-top: 8px;
  padding: 0 8px;
}
.hermes-link-inner {
  display: flex;
  align-items: center;
  height: 44px;
  color: #c7d2fe;
  border-radius: var(--radius-sm);
  transition: all 0.2s;
  padding: 0 20px;
  gap: 8px;
}
.hermes-link-inner:hover {
  background: rgba(255,255,255,0.08);
  color: #fff;
}
.hermes-link .link-arrow {
  font-size: 12px;
  margin-left: auto;
  opacity: 0.5;
}

.admin-main {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}
</style>
