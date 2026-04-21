import { createRouter, createWebHistory } from 'vue-router'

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
    ],
  },
  {
    path: '/admin',
    component: () => import('../admin/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', name: 'AdminDashboard', component: () => import('../admin/views/Dashboard.vue') },
      { path: 'articles', name: 'AdminArticles', component: () => import('../admin/views/Articles.vue') },
      { path: 'apis', name: 'AdminApis', component: () => import('../admin/views/Apis.vue') },
      { path: 'comments', name: 'AdminComments', component: () => import('../admin/views/Comments.vue') },
      { path: 'menus', name: 'AdminMenus', component: () => import('../admin/views/Menus.vue') },
      { path: 'members', name: 'AdminMembers', component: () => import('../admin/views/Members.vue') },
      { path: 'logs', name: 'AdminLogs', component: () => import('../admin/views/Logs.vue') },
      { path: 'config', name: 'AdminConfig', component: () => import('../admin/views/Config.vue') },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.matched.some(r => r.meta.requiresAuth) && !token) {
    return next('/login')
  }
  if (to.matched.some(r => r.meta.requiresAdmin)) {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (user.role !== 'admin') return next('/')
  }
  next()
})

export default router
