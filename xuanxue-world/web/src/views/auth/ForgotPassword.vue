<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-decoration">
        <div class="decoration-content">
          <h2>重置密码</h2>
          <p>通过邮箱验证码找回密码</p>
        </div>
      </div>
      <div class="auth-card">
        <div class="auth-header">
          <h2>忘记密码</h2>
          <p>输入注册邮箱获取验证码，重置密码</p>
        </div>
        <el-form :model="form" @submit.prevent="handleReset" label-position="top" class="auth-form">
          <el-form-item label="邮箱">
            <el-input v-model="form.email" placeholder="请输入注册时的邮箱" size="large" />
          </el-form-item>
          <el-form-item label="验证码">
            <div class="code-row">
              <el-input v-model="form.code" placeholder="请输入验证码" size="large" />
              <el-button size="large" :disabled="codeCooldown > 0" @click="handleSendCode" :loading="codeSending" class="code-btn">
                {{ codeCooldown > 0 ? `${codeCooldown}s` : '获取验证码' }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item label="新密码">
            <el-input v-model="form.newPassword" type="password" placeholder="请输入新密码（至少6位）" show-password size="large" />
          </el-form-item>
          <el-form-item label="确认密码">
            <el-input v-model="form.confirmPassword" type="password" placeholder="再次输入新密码" show-password size="large" @keyup.enter="handleReset" />
          </el-form-item>
          <el-button type="primary" @click="handleReset" :loading="loading" style="width:100%" size="large" class="submit-btn">
            重置密码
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
import { sendEmailCode, resetPasswordByCode } from '../../api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const loading = ref(false)
const codeSending = ref(false)
const codeCooldown = ref(0)
const form = reactive({ email: '', code: '', newPassword: '', confirmPassword: '' })

let cooldownTimer = null

async function handleSendCode() {
  if (!form.email) return ElMessage.warning('请输入邮箱地址')
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(form.email)) return ElMessage.warning('请输入正确的邮箱格式')
  codeSending.value = true
  try {
    const res = await sendEmailCode({ email: form.email, type: 'reset_password' })
    if (res.code === 200) {
      ElMessage.success('验证码已发送')
      codeCooldown.value = 60
      cooldownTimer = setInterval(() => {
        codeCooldown.value -= 1
        if (codeCooldown.value <= 0) {
          clearInterval(cooldownTimer)
          cooldownTimer = null
        }
      }, 1000)
    } else {
      ElMessage.error(res.msg)
    }
  } finally { codeSending.value = false }
}

async function handleReset() {
  if (!form.email) return ElMessage.warning('请输入邮箱')
  if (!form.code) return ElMessage.warning('请输入验证码')
  if (!form.newPassword) return ElMessage.warning('请输入新密码')
  if (form.newPassword.length < 6) return ElMessage.warning('新密码至少6位')
  if (form.newPassword !== form.confirmPassword) return ElMessage.warning('两次密码不一致')
  loading.value = true
  try {
    const res = await resetPasswordByCode({ email: form.email, code: form.code, newPassword: form.newPassword })
    if (res.code === 200) {
      ElMessage.success('密码重置成功，请登录')
      router.push('/login')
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
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%);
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
.code-row {
  display: flex;
  gap: 10px;
}
.code-row .el-input {
  flex: 1;
}
.code-btn {
  white-space: nowrap;
  min-width: 110px;
}
.submit-btn {
  background: linear-gradient(135deg, #f59e0b, #d97706) !important;
  border: none !important;
  height: 44px !important;
  font-size: 16px !important;
  font-weight: 600 !important;
  border-radius: var(--radius-sm) !important;
  box-shadow: 0 4px 12px rgba(245,158,11,0.3);
  transition: var(--transition);
}
.submit-btn:hover {
  box-shadow: 0 6px 20px rgba(245,158,11,0.4) !important;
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
