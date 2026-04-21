<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-decoration">
        <div class="decoration-content">
          <h2>加入我们</h2>
          <p>注册账号，开启探索之旅</p>
        </div>
      </div>
      <div class="auth-card">
        <div class="auth-header">
          <h2>注册账号</h2>
          <p>填写信息创建新账号</p>
        </div>
        <el-form :model="form" @submit.prevent="handleRegister" label-position="top" class="auth-form">
          <el-form-item label="昵称">
            <el-input v-model="form.nickname" placeholder="请输入昵称" size="large" />
          </el-form-item>
          <el-form-item label="手机号">
            <el-input v-model="form.phone" placeholder="请输入手机号" size="large" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password size="large" />
          </el-form-item>
          <el-form-item label="确认密码">
            <el-input v-model="form.confirmPwd" type="password" placeholder="再次输入密码" show-password size="large" />
          </el-form-item>
          <el-button type="primary" @click="handleRegister" :loading="loading" style="width:100%" size="large" class="submit-btn">
            注 册
          </el-button>
        </el-form>
        <div class="auth-footer">
          已有账号？<router-link to="/login">立即登录</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { register } from '../../api'
import { useUserStore } from '../../stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const form = reactive({ nickname: '', phone: '', password: '', confirmPwd: '' })

async function handleRegister() {
  if (!form.phone || !form.password || !form.nickname) return ElMessage.warning('请填写完整')
  if (form.password !== form.confirmPwd) return ElMessage.warning('两次密码不一致')
  loading.value = true
  try {
    const res = await register(form)
    if (res.code === 200) {
      userStore.setLogin(res.data.token, res.data.user)
      ElMessage.success('注册成功')
      router.push('/')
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
  min-height: 520px;
  background: #fff;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border);
}
.auth-decoration {
  width: 340px;
  background: linear-gradient(135deg, #8b5cf6 0%, #a78bfa 50%, #c4b5fd 100%);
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
  padding: 40px 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.auth-header {
  margin-bottom: 28px;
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
.auth-form { margin-bottom: 20px; }
.submit-btn {
  background: linear-gradient(135deg, #8b5cf6, #a78bfa) !important;
  border: none !important;
  height: 44px !important;
  font-size: 16px !important;
  font-weight: 600 !important;
  border-radius: var(--radius-sm) !important;
  box-shadow: 0 4px 12px rgba(139,92,246,0.3);
  transition: var(--transition);
}
.submit-btn:hover {
  box-shadow: 0 6px 20px rgba(139,92,246,0.4) !important;
  transform: translateY(-1px);
}
.auth-footer {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}
.auth-footer a {
  color: var(--accent);
  font-weight: 500;
}

@media (max-width: 768px) {
  .auth-decoration { display: none; }
  .auth-container { width: 100%; max-width: 420px; min-height: auto; }
  .auth-card { padding: 32px 24px; }
}
</style>
