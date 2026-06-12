import { createRouter, createWebHistory } from 'vue-router'

const adminChildren = [
  { path: '', name: 'AdminDashboard', component: () => import('../admin/views/Dashboard.vue'), meta: { permission: 'dashboard' } },
  { path: 'articles', name: 'AdminArticles', component: () => import('../admin/views/Articles.vue'), meta: { permission: 'article' } },
  { path: 'apis', name: 'AdminApis', component: () => import('../admin/views/Apis.vue'), meta: { permission: 'api' } },
  { path: 'comments', name: 'AdminComments', component: () => import('../admin/views/Comments.vue'), meta: { permission: 'comment' } },
  { path: 'menus', name: 'AdminMenus', component: () => import('../admin/views/Menus.vue'), meta: { permission: 'menu' } },
  { path: 'members', name: 'AdminMembers', component: () => import('../admin/views/Members.vue'), meta: { permission: 'member' } },
  { path: 'logs', name: 'AdminLogs', component: () => import('../admin/views/Logs.vue'), meta: { permission: 'log' } },
  { path: 'logs/xuanxue/:id', name: 'AdminXuanxueLogDetail', component: () => import('../admin/views/XuanxueLogDetail.vue'), meta: { permission: 'log' } },
  { path: 'logs/:type', name: 'AdminLogsByType', component: () => import('../admin/views/Logs.vue'), meta: { permission: 'log' } },
  { path: 'config', name: 'AdminConfig', component: () => import('../admin/views/Config.vue'), meta: { permission: 'config' } },
  { path: 'email-config', name: 'AdminEmailConfig', component: () => import('../admin/views/EmailConfig.vue'), meta: { permission: 'config' } },
  { path: 'accounts', name: 'AdminAccounts', component: () => import('../admin/views/Accounts.vue'), meta: { permission: 'account' } },
  { path: 'roles', name: 'AdminRoles', component: () => import('../admin/views/Roles.vue'), meta: { permission: 'role' } },
  { path: 'xuanxue-home', name: 'AdminXuanxueHomeMobile', component: () => import('../admin/views/XuanxueHomeMobile.vue') },
  { path: 'bazi', name: 'AdminBazi', component: () => import('../views/bazi/Index.vue'), meta: { permission: 'bazi' } },
  { path: 'bazi/create', name: 'AdminBaziCreateMobile', component: () => import('../admin/views/BaziCreateMobile.vue'), meta: { permission: 'bazi' } },
  { path: 'bazi/shichen', name: 'AdminBaziShichen', component: () => import('../admin/views/ShichenInference.vue'), meta: { permission: 'bazi' } },
  { path: 'meihua', name: 'AdminMeihua', component: () => import('../views/meihua/Index.vue'), meta: { permission: 'meihua' } },
  { path: 'liuyao', name: 'AdminLiuyao', component: () => import('../admin/views/Xuanxue.vue'), meta: { permission: 'liuyao' } },
  { path: 'ziwei', name: 'AdminZiwei', component: () => import('../views/ziwei/Index.vue'), meta: { permission: 'ziwei' } },
  { path: 'fengshui', name: 'AdminFengshui', component: () => import('../views/fengshui/Index.vue'), meta: { permission: 'fengshui' } },
  { path: 'xuanxue-history', name: 'AdminXuanxueHistoryMobile', component: () => import('../admin/views/XuanxueHistoryMobile.vue') },
  { path: 'xuanxue-me', name: 'AdminXuanxueMeMobile', component: () => import('../admin/views/XuanxueMeMobile.vue') },
  { path: 'ai-models', name: 'AdminAIModels', component: () => import('../admin/views/AIModels.vue'), meta: { permission: 'ai_model' } },
  { path: 'skills', name: 'AdminSkills', component: () => import('../admin/views/Skills.vue'), meta: { permission: 'skill' } },
  { path: 'invite-stats', name: 'AdminInviteStats', component: () => import('../admin/views/InviteStats.vue'), meta: { permission: 'member' } },
  { path: 'billing', name: 'AdminBilling', component: () => import('../admin/views/Billing.vue') },
  { path: 'feedback', name: 'AdminFeedback', component: () => import('../admin/views/Feedback.vue') },
  { path: 'reports', name: 'AdminReports', component: () => import('../admin/views/Reports.vue') },
  { path: 'invite-friends', name: 'AdminInviteFriends', component: () => import('../views/InviteCenter.vue') },
  { path: 'wechat-group', name: 'AdminWechatGroup', component: () => import('../admin/views/WechatGroup.vue') },
  { path: 'card-keys', name: 'AdminCardKeys', component: () => import('../admin/views/CardKeys.vue'), meta: { permission: 'card_key_unused' } },
  { path: 'card-keys/used', name: 'AdminCardKeysUsed', component: () => import('../admin/views/CardKeysUsed.vue'), meta: { permission: 'card_key_used' } },
  { path: 'profile', name: 'AdminProfile', component: () => import('../admin/views/Profile.vue') },
  { path: 'change-password', name: 'AdminChangePassword', component: () => import('../admin/views/ChangePassword.vue') },
  { path: 'my-quota', name: 'AdminMyQuota', component: () => import('../admin/views/MyQuota.vue') },
  { path: 'profile-mobile', name: 'AdminProfileMobile', component: () => import('../admin/views/ProfileMobile.vue') },
  { path: 'change-password-mobile', name: 'AdminChangePasswordMobile', component: () => import('../admin/views/ChangePasswordMobile.vue') },
  { path: 'my-quota-mobile', name: 'AdminMyQuotaMobile', component: () => import('../admin/views/MyQuotaMobile.vue') },
  { path: 'notifications', name: 'AdminNotifications', component: () => import('../admin/views/Notifications.vue'), meta: { permission: 'notification' } },
  { path: 'promotions', name: 'AdminPromotions', component: () => import('../admin/views/Promotions.vue'), meta: { permission: 'promotion' } },
  { path: 'monitor', name: 'AdminMonitor', component: () => import('../admin/views/Monitor.vue'), meta: { permission: 'monitor' } },
  { path: 'docs-manage', name: 'AdminDocsManage', component: () => import('../admin/views/DocsManage.vue'), meta: { permission: 'doc' } },
  { path: 'changelog-manage', name: 'AdminChangelogManage', component: () => import('../admin/views/ChangelogManage.vue'), meta: { permission: 'changelog' } },
  { path: 'academy-manage', name: 'AdminAcademyManage', component: () => import('../admin/views/AcademyManage.vue'), meta: { permission: 'academy' } },
]

const routes = [
  {
    path: '/',
    component: () => import('../layouts/FrontLayout.vue'),
    children: [
      { path: '', name: 'Home', component: () => import('../views/Home.vue') },
      { path: 'docs', name: 'Docs', component: () => import('../views/Docs.vue') },
      { path: 'changelog', name: 'Changelog', component: () => import('../views/Changelog.vue') },
      { path: 'academy', name: 'Academy', component: () => import('../views/Academy.vue') },
      { path: 'academy/:id', name: 'AcademyDetail', component: () => import('../views/article/Detail.vue') },
      { path: 'report-insight/:id', name: 'ReportInsight', component: () => import('../views/ReportInsight.vue'), meta: { requiresAuth: true } },
      { path: 'login', name: 'Login', component: () => import('../views/auth/Login.vue') },
      { path: 'register', name: 'Register', component: () => import('../views/auth/Register.vue') },
      { path: 'forgot-password', name: 'ForgotPassword', component: () => import('../views/auth/ForgotPassword.vue') },
      { path: 'bazi', name: 'Bazi', component: () => import('../views/bazi/Index.vue'), meta: { requiresAuth: true } },
      { path: 'ziwei', name: 'Ziwei', component: () => import('../views/ziwei/Index.vue'), meta: { requiresAuth: true } },
      { path: 'fengshui', name: 'Fengshui', component: () => import('../views/fengshui/Index.vue'), meta: { requiresAuth: true } },
      { path: 'invite', name: 'InviteCenter', component: () => import('../views/InviteCenter.vue'), meta: { requiresAuth: true } },
      { path: 'mobile', name: 'MobileHome', component: () => import('../views/MobileHome.vue') },
    ],
  },
  {
    path: '/admin',
    component: () => import('../admin/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: adminChildren,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

const isAdminUser = user => !!(user?.role?.name || user?.role_id || user?.permissions?.length)
const normalizeAdminPath = childPath => (childPath ? `/admin/${childPath}` : '/admin')

const getFirstAllowedAdminPath = permissions => {
  const preferredPaths = ['bazi', 'ziwei', 'meihua', 'profile', 'reports', 'my-quota']
  const preferred = preferredPaths
    .map(path => adminChildren.find(route => route.path === path))
    .find(route => {
      const permission = route?.meta?.permission
      return route && (!permission || permissions.includes(permission))
    })
  if (preferred) return normalizeAdminPath(preferred.path)

  const allowed = adminChildren.find(route => {
    const permission = route.meta?.permission
    return !permission || permissions.includes(permission)
  })
  return allowed ? normalizeAdminPath(allowed.path) : '/'
}

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const basePermissions = user?.permissions || []
  const permissions = basePermissions.includes('card_key')
    ? Array.from(new Set([...basePermissions, 'card_key_unused', 'card_key_used']))
    : basePermissions

  if (to.matched.some(route => route.meta.requiresAuth) && !token) {
    return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
  }

  if (to.matched.some(route => route.meta.requiresAdmin)) {
    if (!isAdminUser(user)) return next('/')

    if (to.path === '/admin' || to.path === '/admin/') {
      const firstAllowedPath = getFirstAllowedAdminPath(permissions)
      return firstAllowedPath === '/admin' ? next() : next(firstAllowedPath)
    }

    const requiredPermission = to.matched.map(route => route.meta?.permission).find(Boolean)
    if (requiredPermission && !permissions.includes(requiredPermission)) {
      return next(getFirstAllowedAdminPath(permissions))
    }
  }

  return next()
})

export default router
