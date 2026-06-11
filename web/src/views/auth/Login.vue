<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-decoration">
        <div class="decoration-content">
          <h2>欢迎回来</h2>
          <p>登录后即可评论和互动</p>
        </div>
      </div>
      <div class="auth-card">
        <div class="auth-header">
          <h2>账号登录</h2>
          <p>使用邮箱或用户名登录</p>
        </div>
        <el-form :model="loginForm" @submit.prevent="handleLogin" label-position="top" class="auth-form">
          <el-form-item label="邮箱/用户名">
            <el-input v-model="loginForm.account" placeholder="请输入邮箱或用户名" size="large" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="loginForm.password" type="password" placeholder="请输入密码" show-password size="large" @keyup.enter="handleLogin" />
          </el-form-item>
          <div class="auth-options">
            <el-checkbox v-model="loginForm.remember">记住密码</el-checkbox>
            <router-link to="/forgot-password" class="forgot-link">忘记密码？</router-link>
          </div>
          <el-button type="primary" @click="handleLogin" :loading="loading" style="width:100%" size="large" class="submit-btn">
            登 录
          </el-button>
        </el-form>
        <div class="auth-footer">
          还没有账号？<router-link to="/register">立即注册</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { login } from '../../api'
import { useUserStore } from '../../stores/user'
import { ElMessage } from 'element-plus'
import { getPreferredAdminPath, isMobileAdminViewport, normalizeAdminPermissions } from '../../utils/adminNavigation'

const REMEMBER_KEY = 'login-remember'
const adminLandingRoutes = [
  { path: '', meta: { permission: 'dashboard' } },
  { path: 'articles', meta: { permission: 'article' } },
  { path: 'apis', meta: { permission: 'api' } },
  { path: 'comments', meta: { permission: 'comment' } },
  { path: 'menus', meta: { permission: 'menu' } },
  { path: 'members', meta: { permission: 'member' } },
  { path: 'logs', meta: { permission: 'log' } },
  { path: 'logs/xuanxue/:id', meta: { permission: 'log' } },
  { path: 'logs/:type', meta: { permission: 'log' } },
  { path: 'config', meta: { permission: 'config' } },
  { path: 'email-config', meta: { permission: 'config' } },
  { path: 'accounts', meta: { permission: 'account' } },
  { path: 'roles', meta: { permission: 'role' } },
  { path: 'xuanxue-home' },
  { path: 'bazi', meta: { permission: 'bazi' } },
  { path: 'bazi/create', meta: { permission: 'bazi' } },
  { path: 'bazi/shichen', meta: { permission: 'bazi' } },
  { path: 'meihua', meta: { permission: 'meihua' } },
  { path: 'liuyao', meta: { permission: 'liuyao' } },
  { path: 'ziwei', meta: { permission: 'ziwei' } },
  { path: 'fengshui', meta: { permission: 'fengshui' } },
  { path: 'xuanxue-history' },
  { path: 'xuanxue-me' },
  { path: 'ai-models', meta: { permission: 'ai_model' } },
  { path: 'skills', meta: { permission: 'skill' } },
  { path: 'card-keys', meta: { permission: 'card_key_unused' } },
  { path: 'card-keys/used', meta: { permission: 'card_key_used' } },
  { path: 'profile' },
  { path: 'change-password' },
  { path: 'my-quota' },
  { path: 'profile-mobile' },
  { path: 'change-password-mobile' },
  { path: 'my-quota-mobile' },
]

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const loginForm = reactive({ account: '', password: '', remember: false })

onMounted(() => {
  try {
    const saved = localStorage.getItem(REMEMBER_KEY)
    if (saved) {
      const data = JSON.parse(saved)
      loginForm.account = data.account || ''
      loginForm.password = data.password || ''
      loginForm.remember = true
    }
  } catch {}
})

async function handleLogin() {
  if (!loginForm.account || !loginForm.password) return ElMessage.warning('请填写完整')
  loading.value = true
  try {
    const res = await login({ account: loginForm.account, password: loginForm.password })
    if (res.code === 200) {
      // 记住密码：存入 localStorage；否则清除
      if (loginForm.remember) {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify({ account: loginForm.account, password: loginForm.password }))
      } else {
        localStorage.removeItem(REMEMBER_KEY)
      }
      userStore.setLogin(res.data.token, res.data.user)
      ElMessage.success('登录成功')
      const perms = normalizeAdminPermissions(res.data.user.permissions || [])
      if (perms.length > 0) {
        router.push(getPreferredAdminPath(adminLandingRoutes, perms, {
          preferMobileBazi: isMobileAdminViewport(),
        }))
      } else {
        router.push('/')
      }
    } else {
      ElMessage.error(res.msg)
    }
  } finally { loading.value = false }
}
</script>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 64px - 100px);
  padding: 40px 0;
}
.auth-container {
  display: flex;
  width: 840px;
  min-height: 480px;
  background: #fff;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border);
}
.auth-decoration {
  width: 340px;
  background: var(--primary-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  flex-shrink: 0;
}
.auth-decoration::before {
  content: '';
  position: absolute;
  width: 300px; height: 300px;
  border-radius: 50%;
  background: rgba(255,255,255,0.08);
  top: -80px; right: -80px;
}
.auth-decoration::after {
  content: '';
  position: absolute;
  width: 200px; height: 200px;
  border-radius: 50%;
  background: rgba(255,255,255,0.06);
  bottom: -60px; left: -60px;
}
.decoration-content {
  color: #fff;
  text-align: center;
  position: relative;
  z-index: 1;
}
.decoration-content h2 {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 8px;
}
.decoration-content p {
  font-size: 15px;
  opacity: 0.85;
}
.auth-card {
  flex: 1;
  padding: 48px 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.auth-header {
  margin-bottom: 32px;
}
.auth-header h2 {
  font-size: 24px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 6px;
}
.auth-header p {
  color: var(--text-muted);
  font-size: 14px;
}
.auth-form { margin-bottom: 24px; }
.auth-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.forgot-link {
  font-size: 13px;
  color: var(--primary);
  text-decoration: none;
}
.forgot-link:hover {
  text-decoration: underline;
}
.submit-btn {
  background: var(--primary-bg) !important;
  border: none !important;
  height: 44px !important;
  font-size: 16px !important;
  font-weight: 600 !important;
  border-radius: var(--radius-sm) !important;
  box-shadow: 0 4px 12px rgba(99,102,241,0.3);
  transition: var(--transition);
}
.submit-btn:hover {
  box-shadow: 0 6px 20px rgba(99,102,241,0.4) !important;
  transform: translateY(-1px);
}
.auth-footer {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}
.auth-footer a {
  color: var(--primary);
  font-weight: 500;
}

@media (max-width: 768px) {
  .auth-decoration { display: none; }
  .auth-container { width: 100%; max-width: 420px; min-height: auto; }
  .auth-card { padding: 32px 24px; }
}
</style>
