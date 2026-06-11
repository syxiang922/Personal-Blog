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
  { path: 'bazi', name: 'AdminBazi', component: () => import('../admin/views/Bazi.vue'), meta: { permission: 'bazi' } },
  { path: 'bazi/create', name: 'AdminBaziCreateMobile', component: () => import('../admin/views/BaziCreateMobile.vue'), meta: { permission: 'bazi' } },
  { path: 'bazi/shichen', name: 'AdminBaziShichen', component: () => import('../admin/views/ShichenInference.vue'), meta: { permission: 'bazi' } },
  { path: 'meihua', name: 'AdminMeihua', component: () => import('../admin/views/Xuanxue.vue'), meta: { permission: 'meihua' } },
  { path: 'liuyao', name: 'AdminLiuyao', component: () => import('../admin/views/Xuanxue.vue'), meta: { permission: 'liuyao' } },
  { path: 'ziwei', name: 'AdminZiwei', component: () => import('../views/ziwei/Index.vue'), meta: { permission: 'ziwei' } },
  { path: 'fengshui', name: 'AdminFengshui', component: () => import('../views/fengshui/Index.vue'), meta: { permission: 'fengshui' } },
  { path: 'xuanxue-history', name: 'AdminXuanxueHistoryMobile', component: () => import('../admin/views/XuanxueHistoryMobile.vue') },
  { path: 'xuanxue-me', name: 'AdminXuanxueMeMobile', component: () => import('../admin/views/XuanxueMeMobile.vue') },
  { path: 'ai-models', name: 'AdminAIModels', component: () => import('../admin/views/AIModels.vue'), meta: { permission: 'ai_model' } },
  { path: 'skills', name: 'AdminSkills', component: () => import('../admin/views/Skills.vue'), meta: { permission: 'skill' } },
  { path: 'card-keys', name: 'AdminCardKeys', component: () => import('../admin/views/CardKeys.vue'), meta: { permission: 'card_key_unused' } },
  { path: 'card-keys/used', name: 'AdminCardKeysUsed', component: () => import('../admin/views/CardKeysUsed.vue'), meta: { permission: 'card_key_used' } },
  { path: 'profile', name: 'AdminProfile', component: () => import('../admin/views/Profile.vue') },
  { path: 'change-password', name: 'AdminChangePassword', component: () => import('../admin/views/ChangePassword.vue') },
  { path: 'my-quota', name: 'AdminMyQuota', component: () => import('../admin/views/MyQuota.vue') },
  { path: 'profile-mobile', name: 'AdminProfileMobile', component: () => import('../admin/views/ProfileMobile.vue') },
  { path: 'change-password-mobile', name: 'AdminChangePasswordMobile', component: () => import('../admin/views/ChangePasswordMobile.vue') },
  { path: 'my-quota-mobile', name: 'AdminMyQuotaMobile', component: () => import('../admin/views/MyQuotaMobile.vue') },
]

const routes = [
  {
    path: '/',
    component: () => import('../layouts/FrontLayout.vue'),
    children: [
      { path: '', name: 'Home', component: () => import('../views/Home.vue') },
      { path: 'article/:id', name: 'ArticleDetail', component: () => import('../views/article/Detail.vue') },
      { path: 'api', name: 'ApiList', component: () => import('../views/api/List.vue') },
      { path: 'api/:id', name: 'ApiDetail', component: () => import('../views/api/Detail.vue') },
      { path: 'about', name: 'About', component: () => import('../views/About.vue') },
      { path: 'login', name: 'Login', component: () => import('../views/auth/Login.vue') },
      { path: 'register', name: 'Register', component: () => import('../views/auth/Register.vue') },
      { path: 'forgot-password', name: 'ForgotPassword', component: () => import('../views/auth/ForgotPassword.vue') },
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
    return next('/login')
  }

  if (to.matched.some(route => route.meta.requiresAdmin)) {
    if (!isAdminUser(user)) {
      return next('/')
    }

    if (to.path === '/admin' || to.path === '/admin/') {
      const firstAllowedPath = getFirstAllowedAdminPath(permissions)
      return firstAllowedPath === '/admin' ? next() : next(firstAllowedPath)
    }

    const requiredPermission = to.matched
      .map(route => route.meta?.permission)
      .find(Boolean)

    if (requiredPermission && !permissions.includes(requiredPermission)) {
      return next(getFirstAllowedAdminPath(permissions))
    }
  }

  next()
})

export default router
