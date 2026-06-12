<template>
  <div class="workbench-layout">
    <header v-if="!shouldUseMobileXuanxueLayout" class="workbench-header">
      <div class="header-left">
        <button type="button" class="brand" @click="router.push('/admin/ziwei')">
          <span class="brand__mark">☯</span>
        </button>

        <nav class="top-nav">
          <router-link v-for="item in topNavItems" :key="item.path" :to="item.path" class="top-nav__link">
            {{ item.label }}
          </router-link>
        </nav>
      </div>

      <div class="header-right">
        <button type="button" class="header-icon-btn" @click="toggleTheme">
          <el-icon><component :is="isDark ? Sunny : Moon" /></el-icon>
        </button>

        <el-popover
          v-model:visible="noticePopoverVisible"
          placement="bottom-end"
          :width="340"
          trigger="click"
          popper-class="notice-popover"
        >
          <template #reference>
            <button type="button" class="header-icon-btn header-icon-btn--notice">
              <span v-if="unreadCount" class="notice-dot"></span>
              <el-icon><Bell /></el-icon>
            </button>
          </template>

          <div class="notification-panel">
            <div class="notification-panel__title">{{ t('workbench.notifications') }}</div>
            <div v-if="notifications.length" class="notification-list">
              <button
                v-for="notice in notifications"
                :key="notice.id"
                type="button"
                class="notification-item"
                @click="openNotice(notice)"
              >
                <div class="notification-item__main">
                  <strong>{{ notice.title }}</strong>
                  <p>{{ notice.time }}</p>
                </div>
                <span v-if="!isNoticeRead(notice.id)" class="notification-item__dot"></span>
              </button>
            </div>
            <el-empty v-else :description="t('workbench.noNotifications')" :image-size="68" />
          </div>
        </el-popover>

        <el-dropdown trigger="hover" @command="handleDropdown">
          <span class="avatar-trigger">
            <el-avatar :size="36" :src="avatarUrl || undefined" class="user-avatar">
              {{ user?.nickname?.charAt(0) || '?' }}
            </el-avatar>
          </span>
          <template #dropdown>
            <div class="profile-menu">
              <el-dropdown-menu>
                <el-dropdown-item command="profile">{{ t('workbench.menu.profileHome') }}</el-dropdown-item>
                <el-dropdown-item command="reports">{{ t('workbench.menu.reports') }}</el-dropdown-item>
                <el-dropdown-item command="feedback">{{ t('workbench.menu.feedback') }}</el-dropdown-item>
                <el-dropdown-item command="jade">{{ t('workbench.menu.jadeDetail') }}</el-dropdown-item>
              </el-dropdown-menu>
              <div class="profile-menu__locale">
                <span>{{ t('workbench.language') }}</span>
                <LocaleSwitch />
              </div>
              <div class="profile-menu__logout" @click="handleDropdown('logout')">{{ t('nav.logout') }}</div>
            </div>
          </template>
        </el-dropdown>

        <div class="jade-pill">
          <el-icon><Coin /></el-icon>
          <strong>{{ jadeText }}</strong>
        </div>
      </div>
    </header>

    <div class="workbench-shell">
      <aside class="sidebar">
        <div class="sidebar-scroll">
          <div class="sidebar-topmark">⌘</div>

          <section v-for="group in menuGroups" :key="group.key" class="sidebar-group">
            <div class="sidebar-group__title">{{ group.label }}</div>

            <router-link
              v-for="item in group.children"
              :key="item.path"
              :to="item.path"
              :class="['sidebar-link', { 'sidebar-link--active': isActivePath(item.path) }]"
            >
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.label }}</span>
            </router-link>
          </section>
        </div>
      </aside>

      <div class="main-area">
        <main ref="mainRef" :class="['workbench-main', { 'workbench-main--mobile-xuanxue': shouldUseMobileXuanxueLayout }]">
          <router-view v-slot="{ Component }">
            <keep-alive :include="cachedViews">
              <component :is="Component" />
            </keep-alive>
          </router-view>

          <footer class="admin-footer">
            <p class="footer-disclaimer">
              本站内容基于传统国学数据模型，仅供文化研究与娱乐参考，切勿迷信。使用本服务即代表您同意我们的
              <a href="javascript:void(0)" @click="openDisclaimer">《免责声明与服务条款》</a>
            </p>
          </footer>
        </main>
      </div>
    </div>

    <DisclaimerModal ref="disclaimerRef" />

    <el-dialog
      v-model="noticeDialogVisible"
      :title="selectedNotice?.title || t('workbench.notifications')"
      width="460px"
      class="notice-dialog"
      :show-close="false"
      destroy-on-close
    >
      <div v-if="selectedNotice" class="notice-dialog__body">
        <div class="notice-dialog__badge">站内通知</div>
        <h3>{{ selectedNotice.title }}</h3>
        <div class="notice-dialog__time">{{ selectedNotice.time }}</div>
        <div class="notice-dialog__content">
          <p>{{ selectedNotice.desc }}</p>
        </div>
      </div>

      <template #footer>
        <div class="notice-dialog__footer">
          <el-button class="notice-dialog__button" type="primary" @click="acknowledgeNotice">
            {{ noticeAcknowledgeText }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import {
  Bell,
  Coin,
  Compass,
  Document,
  DataLine,
  Moon,
  Notification,
  Promotion,
  Reading,
  Sunny,
  SwitchButton,
  User,
  Wallet,
} from '@element-plus/icons-vue'
import LocaleSwitch from '../components/LocaleSwitch.vue'
import DisclaimerModal from '../components/DisclaimerModal.vue'
import { getMyQuota, getProfile } from '../api'
import { useLocale } from '../composables/useLocale'
import { useUserStore } from '../stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const { t } = useLocale()

const cachedViews = ['AdminBazi']
const isMobileViewport = ref(false)
const isDark = ref(false)
const mainRef = ref(null)
const disclaimerRef = ref(null)
const noticePopoverVisible = ref(false)
const noticeDialogVisible = ref(false)
const selectedNotice = ref(null)
const readNoticeIds = ref([])
const quota = ref({
  sharedLimit: 0,
  totalUsed: 0,
})
const NOTICE_STORAGE_KEY = 'workbench-read-notices'

const topNavItems = computed(() => ([
  { path: '/', label: t('nav.home') },
  { path: '/docs', label: t('nav.docs') },
  { path: '/changelog', label: t('nav.changelog') },
  { path: '/academy', label: t('nav.academy') },
]))

const notifications = computed(() => ([
  {
    id: 'meihua-followup',
    title: t('workbench.notices.meihuaTitle'),
    desc: t('workbench.notices.meihuaDesc'),
    time: '2026-06-05 06:50:18',
  },
  {
    id: 'invite-stats',
    title: t('workbench.notices.inviteTitle'),
    desc: t('workbench.notices.inviteDesc'),
    time: '2026-05-27 22:51:15',
  },
  {
    id: 'ziwei-report',
    title: '紫微飞星四化报告已经上线',
    desc: '新版紫微报告已经可以在工作台内直接生成与查看，结构更完整，阅读也更顺手。',
    time: '2026-05-22 21:27:24',
  },
]))

const unreadCount = computed(() => notifications.value.filter(notice => !readNoticeIds.value.includes(notice.id)).length)
const noticeAcknowledgeText = computed(() => {
  const value = t('workbench.noticeAcknowledge')
  return value === 'workbench.noticeAcknowledge' ? '我知道了' : value
})

const menuGroups = computed(() => ([
  {
    key: 'divination',
    label: t('workbench.menu.divination'),
    children: [
      { path: '/admin/ziwei', label: t('workbench.menu.ziwei'), icon: Compass },
      { path: '/admin/bazi', label: t('workbench.menu.bazi'), icon: Reading },
      { path: '/admin/meihua', label: t('workbench.menu.meihua'), icon: SwitchButton },
    ],
  },
  {
    key: 'profile',
    label: t('workbench.menu.profileCenter'),
    children: [
      { path: '/admin/profile', label: t('workbench.menu.profileHome'), icon: User },
      { path: '/admin/reports', label: t('workbench.menu.reports'), icon: Reading },
      { path: '/admin/my-quota', label: t('workbench.menu.jadeDetail'), icon: Wallet },
      { path: '/admin/invite-friends', label: t('workbench.menu.inviteFriends'), icon: Bell },
      { path: '/admin/wechat-group', label: t('workbench.menu.wechatGroup'), icon: User },
    ],
  },
  {
    key: 'content',
    label: '内容管理',
    children: [
      { path: '/admin/articles', label: '文章管理', icon: Document },
      { path: '/admin/academy-manage', label: '学堂管理', icon: Reading },
      { path: '/admin/docs-manage', label: '文档管理', icon: Document },
      { path: '/admin/changelog-manage', label: '更新记录', icon: Document },
    ],
  },
  {
    key: 'system',
    label: '系统管理',
    children: [
      { path: '/admin/notifications', label: '通知管理', icon: Notification },
      { path: '/admin/promotions', label: '推广管理', icon: Promotion },
      { path: '/admin/monitor', label: '系统监控', icon: DataLine },
      { path: '/admin/logs', label: '日志管理', icon: Document },
      { path: '/admin/members', label: '用户管理', icon: User },
      { path: '/admin/skills', label: '技能管理', icon: SwitchButton },
      { path: '/admin/ai-models', label: 'AI模型管理', icon: DataLine },
      { path: '/admin/config', label: '系统配置', icon: Document },
    ],
  },
]))

watch(() => route.path, () => {
  if (mainRef.value) {
    mainRef.value.scrollTop = 0
  }
  noticePopoverVisible.value = false
})

const avatarUrl = computed(() => {
  const url = user.value?.avatar
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('/api') || url.startsWith('/uploads')) return url
  return `/api${url}`
})

const jadeText = computed(() => {
  if (!quota.value.sharedLimit) return '--'
  return Math.max(quota.value.sharedLimit - quota.value.totalUsed, 0)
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

const isActivePath = path => route.path === path

const openDisclaimer = () => {
  disclaimerRef.value?.open()
}

const syncViewport = () => {
  if (typeof window === 'undefined') return
  isMobileViewport.value = window.innerWidth <= 768
}

const applyTheme = dark => {
  isDark.value = dark
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('theme-dark', dark)
  }
  localStorage.setItem('theme', dark ? 'dark' : 'light')
}

const toggleTheme = () => {
  applyTheme(!isDark.value)
}

const loadProfile = async () => {
  try {
    const res = await getProfile()
    if (res.code === 200) {
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
    }
  } catch {}
}

const loadQuota = async () => {
  try {
    const res = await getMyQuota()
    if (res.code === 200) quota.value = res.data || quota.value
  } catch {}
}

const loadReadNotices = () => {
  try {
    readNoticeIds.value = JSON.parse(localStorage.getItem(NOTICE_STORAGE_KEY) || '[]')
  } catch {
    readNoticeIds.value = []
  }
}

const persistReadNotices = () => {
  localStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify(readNoticeIds.value))
}

const isNoticeRead = id => readNoticeIds.value.includes(id)

const openNotice = notice => {
  selectedNotice.value = notice
  noticeDialogVisible.value = true
}

const acknowledgeNotice = () => {
  if (selectedNotice.value && !readNoticeIds.value.includes(selectedNotice.value.id)) {
    readNoticeIds.value = [...readNoticeIds.value, selectedNotice.value.id]
    persistReadNotices()
  }
  noticeDialogVisible.value = false
  noticePopoverVisible.value = false
}

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}

const handleDropdown = command => {
  if (command === 'logout') return handleLogout()
  if (command === 'profile') return router.push('/admin/profile')
  if (command === 'reports') return router.push('/admin/reports')
  if (command === 'feedback') return router.push('/admin/feedback')
  if (command === 'jade') return router.push('/admin/my-quota')
}

onMounted(() => {
  syncViewport()
  window.addEventListener('resize', syncViewport)
  applyTheme(localStorage.getItem('theme') === 'dark')
  loadReadNotices()
  loadProfile()
  loadQuota()
})

onBeforeUnmount(() => {
  if (typeof window === 'undefined') return
  window.removeEventListener('resize', syncViewport)
})
</script>

<style scoped>
.workbench-layout {
  min-height: 100vh;
  min-height: 100dvh;
  background:
    radial-gradient(circle at top left, rgba(69, 160, 142, 0.12), transparent 26%),
    linear-gradient(180deg, #fcfffd 0%, #f6fbf8 100%);
}

.workbench-header {
  height: 62px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: linear-gradient(90deg, #86c7b7 0%, #d8c58b 100%);
  box-shadow: 0 10px 30px rgba(104, 157, 143, 0.2);
}

.header-left,
.header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.92);
  cursor: pointer;
}

.brand__mark {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.86);
  color: #4d9e8d;
  font-size: 16px;
}

.top-nav {
  display: flex;
  align-items: center;
  gap: 24px;
}

.top-nav__link {
  color: rgba(255, 255, 255, 0.82);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.top-nav__link.router-link-active {
  color: #ffffff;
}

.header-icon-btn,
.avatar-trigger {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  cursor: pointer;
  position: relative;
}

.header-icon-btn--notice {
  background: rgba(255, 255, 255, 0.22);
}

.notice-dot {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ff6a6a;
  box-shadow: 0 0 0 2px #f8e5de;
}

.jade-pill {
  min-width: 84px;
  height: 38px;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  color: #477c70;
  font-size: 18px;
  font-weight: 700;
}

.workbench-shell {
  display: flex;
  min-height: calc(100vh - 62px);
}

.sidebar {
  width: 276px;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.96);
  border-right: 1px solid rgba(180, 212, 202, 0.92);
}

.sidebar-scroll {
  height: calc(100vh - 100px);
  overflow-y: auto;
  padding: 24px 18px 28px;
}

.sidebar-topmark {
  margin: 6px 0 16px;
  text-align: center;
  color: #87b8ab;
  font-size: 20px;
}

.sidebar-group {
  margin-bottom: 28px;
}

.sidebar-group__title {
  margin-bottom: 14px;
  padding: 0 12px;
  color: #6e998d;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.28em;
  text-align: center;
  position: relative;
}

.sidebar-group__title::before,
.sidebar-group__title::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 56px;
  height: 1px;
  background: rgba(175, 206, 197, 0.9);
}

.sidebar-group__title::before {
  left: 0;
}

.sidebar-group__title::after {
  right: 0;
}

.sidebar-link {
  min-height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 10px;
  padding: 0 14px;
  border-radius: 16px;
  color: #5f867c;
  font-size: 15px;
  font-weight: 600;
  transition: all 0.2s ease;
  text-align: center;
}

.sidebar-link:hover {
  background: #edf7f2;
}

.sidebar-link--active {
  background: linear-gradient(135deg, #edf7f1, #f9f4e5);
  color: #41786a;
  box-shadow: inset 0 0 0 1px rgba(146, 184, 170, 0.28);
}

.sidebar-link span {
  flex: 0 1 auto;
}

.sidebar-link :deep(.el-icon) {
  color: #7aa597;
}

.main-area {
  flex: 1;
  min-width: 0;
}

.workbench-main {
  height: calc(100vh - 62px);
  overflow-y: auto;
  padding: 24px 28px 28px;
}

.admin-footer {
  margin-top: 40px;
  padding: 20px 0;
  border-top: 1px solid rgba(180, 212, 202, 0.4);
}

.admin-footer .footer-disclaimer {
  margin: 0;
  text-align: center;
  font-size: 13px;
  color: #8a9e96;
  line-height: 1.6;
}

.admin-footer .footer-disclaimer a {
  color: #5f9f8f;
  text-decoration: none;
  font-weight: 500;
  cursor: pointer;
}

.admin-footer .footer-disclaimer a:hover {
  color: #4a8a7a;
  text-decoration: underline;
}

.notification-panel {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.notification-panel__title {
  margin-bottom: 14px;
  color: #35275f;
  font-size: 16px;
  font-weight: 700;
}

.notification-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.notification-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 13px;
  border-radius: 14px;
  border: 1px solid rgba(180, 160, 231, 0.18);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 243, 255, 0.92));
  text-align: left;
  cursor: pointer;
  transition: 0.2s ease;
}

.notification-item:hover {
  background: linear-gradient(180deg, #ffffff, #f3edff);
  box-shadow: 0 10px 24px rgba(122, 92, 255, 0.08);
}

.notification-item__main {
  min-width: 0;
}

.notification-item strong {
  display: block;
  color: #2f2458;
  margin-bottom: 6px;
  font-size: 15px;
  line-height: 1.5;
  font-weight: 700;
}

.notification-item p {
  color: #8f87ab;
  font-size: 13px;
  margin: 0;
}

.notification-item__dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #ff5a5a;
}

.notice-dialog__body {
  color: #35275f;
  padding: 4px 4px 6px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.notice-dialog__badge {
  width: fit-content;
  min-height: 30px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(139, 116, 255, 0.12), rgba(255, 192, 224, 0.18));
  color: #7a5cff;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.notice-dialog__body h3 {
  margin: 16px 0 10px;
  color: #2f2458;
  font-size: 30px;
  line-height: 1.25;
}

.notice-dialog__time {
  width: fit-content;
  margin-bottom: 16px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(122, 92, 255, 0.08);
  color: #887fa9;
  font-size: 13px;
}

.notice-dialog__content {
  padding: 18px 18px 20px;
  border-radius: 18px;
  border: 1px solid rgba(182, 164, 238, 0.2);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(249, 245, 255, 0.92));
}

.notice-dialog__body p {
  margin: 0;
  color: #60577f;
  line-height: 1.95;
  font-size: 15px;
}

.notice-dialog__footer {
  width: 100%;
  display: flex;
  justify-content: flex-end;
}

.notice-dialog__button {
  min-width: 122px;
  height: 42px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #8b74ff, #c68bff);
  box-shadow: 0 14px 24px rgba(139, 116, 255, 0.2);
}

.profile-menu {
  min-width: 220px;
  padding: 6px 0 0;
}

.profile-menu__locale {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-top: 1px solid #f1eafc;
}

.profile-menu__locale span {
  color: var(--text-secondary);
  font-size: 13px;
}

.profile-menu__logout {
  padding: 12px 16px;
  border-top: 1px solid #f1eafc;
  color: #dc2626;
  cursor: pointer;
}

:deep(.notice-popover.el-popper) {
  padding: 0;
  border: 1px solid rgba(204, 192, 241, 0.6);
  border-radius: 20px;
  background: rgba(255, 252, 255, 0.98);
  box-shadow: 0 24px 48px rgba(122, 92, 255, 0.14);
}

:deep(.notice-popover.el-popper .el-popper__arrow::before) {
  background: rgba(255, 252, 255, 0.98);
  border: 1px solid rgba(204, 192, 241, 0.6);
}

:deep(.notice-popover .notification-panel) {
  padding: 16px;
}

:deep(.notice-dialog .el-dialog) {
  border-radius: 28px;
  overflow: hidden;
  background:
    radial-gradient(circle at top right, rgba(198, 139, 255, 0.16), transparent 30%),
    radial-gradient(circle at top left, rgba(139, 116, 255, 0.12), transparent 24%),
    linear-gradient(180deg, #fffefe 0%, #f7f3ff 100%);
  box-shadow: 0 28px 56px rgba(122, 92, 255, 0.16);
}

:deep(.notice-dialog .el-dialog__header) {
  display: none;
}

:deep(.notice-dialog .el-dialog__body) {
  padding: 28px 28px 12px;
}

:deep(.notice-dialog .el-dialog__footer) {
  padding: 0 28px 24px;
}

@media (max-width: 768px) {
  .workbench-header {
    height: auto;
    padding: 12px 16px;
    flex-wrap: wrap;
    gap: 12px;
  }

  .header-left,
  .header-right {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
  }

  .top-nav {
    gap: 14px;
    flex-wrap: wrap;
  }

  .sidebar {
    display: none;
  }

  .workbench-main {
    height: auto;
    min-height: calc(100vh - 62px);
    padding: 16px;
  }

  .workbench-main--mobile-xuanxue {
    padding-bottom: 88px;
  }

  .admin-footer {
    margin-top: 24px;
    padding: 16px 0;
  }

  .admin-footer .footer-disclaimer {
    font-size: 12px;
    padding: 0 10px;
  }
}
</style>
