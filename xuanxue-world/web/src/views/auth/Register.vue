<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-decoration">
        <div class="decoration-content">
          <h2>{{ t('auth.register') }}</h2>
          <p>{{ t('invite.subtitle') }}</p>
        </div>
      </div>

      <div class="auth-card">
        <div class="auth-header">
          <h2>{{ t('auth.register') }}</h2>
          <p>{{ t('brand') }}</p>
        </div>

        <el-form :model="form" @submit.prevent="handleRegister" label-position="top" class="auth-form">
          <el-form-item :label="t('auth.nickname')">
            <el-input v-model="form.nickname" size="large" />
          </el-form-item>
          <el-form-item :label="t('auth.email')">
            <el-input v-model="form.email" size="large" />
          </el-form-item>
          <el-form-item :label="t('auth.inviteCode')">
            <el-input v-model="form.inviteCode" :placeholder="t('auth.invitePlaceholder')" size="large" />
          </el-form-item>
          <el-form-item :label="t('auth.code')">
            <div class="code-row">
              <el-input v-model="form.code" size="large" />
              <el-button size="large" :disabled="codeCooldown > 0" :loading="codeSending" class="code-btn" @click="handleSendCode">
                {{ codeCooldown > 0 ? `${codeCooldown}s` : t('auth.sendCode') }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item :label="t('auth.password')">
            <el-input v-model="form.password" type="password" show-password size="large" />
          </el-form-item>
          <el-form-item :label="t('auth.confirmPassword')">
            <el-input v-model="form.confirmPwd" type="password" show-password size="large" @keyup.enter="handleRegister" />
          </el-form-item>
          <el-button type="primary" :loading="loading" class="submit-btn" @click="handleRegister">
            {{ t('auth.register') }}
          </el-button>
        </el-form>

        <div class="auth-footer">
          <router-link to="/login">{{ t('auth.login') }}</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { register, sendEmailCode } from '../../api'
import { useUserStore } from '../../stores/user'
import { useLocale } from '../../composables/useLocale'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { t, locale } = useLocale()

const loading = ref(false)
const codeSending = ref(false)
const codeCooldown = ref(0)
const form = reactive({
  nickname: '',
  email: '',
  inviteCode: '',
  code: '',
  password: '',
  confirmPwd: '',
})

let cooldownTimer = null

onMounted(() => {
  if (route.query.invite) form.inviteCode = String(route.query.invite)
})

async function handleSendCode() {
  if (!form.email) return ElMessage.warning('Please enter your email')
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(form.email)) return ElMessage.warning('Invalid email format')
  codeSending.value = true
  try {
    const res = await sendEmailCode({ email: form.email })
    if (res.code === 200) {
      ElMessage.success('Code sent')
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
  } finally {
    codeSending.value = false
  }
}

async function handleRegister() {
  if (!form.email || !form.password || !form.nickname || !form.code) return ElMessage.warning('Please complete the form')
  if (form.password !== form.confirmPwd) return ElMessage.warning('Passwords do not match')
  loading.value = true
  try {
    const res = await register({
      email: form.email,
      password: form.password,
      nickname: form.nickname,
      code: form.code,
      inviteCode: form.inviteCode,
      locale: locale.value,
    })
    if (res.code === 200) {
      userStore.setLogin(res.data.token, res.data.user)
      ElMessage.success('Registered successfully')
      router.push('/')
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 120px);
  padding: 28px 0;
}
.auth-container {
  width: 920px;
  display: grid;
  grid-template-columns: 340px 1fr;
  border-radius: 28px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e5e7eb;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.08);
}
.auth-decoration {
  padding: 36px 30px;
  color: #fff7ed;
  background: linear-gradient(160deg, #111827, #1f2937 60%, #7c2d12);
}
.decoration-content h2 {
  margin: 0 0 10px;
  font-size: 30px;
}
.decoration-content p {
  color: #d1d5db;
  line-height: 1.8;
}
.auth-card {
  padding: 40px;
}
.auth-header h2 {
  margin: 0 0 6px;
  font-size: 26px;
}
.auth-header p {
  color: #6b7280;
}
.auth-form {
  margin-top: 24px;
}
.code-row {
  display: flex;
  gap: 10px;
}
.code-row .el-input {
  flex: 1;
}
.submit-btn {
  width: 100%;
  height: 46px;
  border: none !important;
  border-radius: 14px !important;
  background: linear-gradient(135deg, #d97706, #92400e) !important;
}
.auth-footer {
  margin-top: 18px;
  text-align: center;
}
@media (max-width: 768px) {
  .auth-container {
    grid-template-columns: 1fr;
  }
  .auth-decoration {
    display: none;
  }
  .auth-card {
    padding: 24px 20px;
  }
}
</style>
