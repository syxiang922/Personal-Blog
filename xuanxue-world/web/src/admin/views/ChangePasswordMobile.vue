<template>
  <div class="mobile-password-page">
    <header class="mobile-password-topbar">
      <button type="button" class="mobile-password-topbar__back" @click="router.push('/admin/xuanxue-me')">‹</button>
      <span>修改密码</span>
      <div class="mobile-password-topbar__spacer"></div>
    </header>

    <section class="mobile-password-card">
      <div class="mobile-password-card__title">
        <div class="mobile-password-card__bar"></div>
        更新登录密码
      </div>
      <p class="mobile-password-card__desc">修改密码后需要重新登录，请牢记新密码。</p>

      <div class="mobile-password-field">
        <label>旧密码</label>
        <div class="mobile-password-input-wrap">
          <input
            v-model="form.oldPassword"
            :type="showOld ? 'text' : 'password'"
            class="mobile-password-input"
            placeholder="请输入当前密码"
          />
          <button type="button" class="mobile-password-eye" @click="showOld = !showOld">
            {{ showOld ? '隐藏' : '显示' }}
          </button>
        </div>
      </div>

      <div class="mobile-password-field">
        <label>新密码</label>
        <div class="mobile-password-input-wrap">
          <input
            v-model="form.newPassword"
            :type="showNew ? 'text' : 'password'"
            class="mobile-password-input"
            placeholder="至少6位"
          />
          <button type="button" class="mobile-password-eye" @click="showNew = !showNew">
            {{ showNew ? '隐藏' : '显示' }}
          </button>
        </div>
      </div>

      <div class="mobile-password-field">
        <label>确认密码</label>
        <div class="mobile-password-input-wrap">
          <input
            v-model="form.confirmPassword"
            :type="showConfirm ? 'text' : 'password'"
            class="mobile-password-input"
            placeholder="再次输入新密码"
          />
          <button type="button" class="mobile-password-eye" @click="showConfirm = !showConfirm">
            {{ showConfirm ? '隐藏' : '显示' }}
          </button>
        </div>
      </div>

      <button
        type="button"
        class="mobile-password-submit"
        :disabled="saving"
        @click="handleChange"
      >
        {{ saving ? '提交中...' : '确认修改' }}
      </button>
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { changePassword } from '../../api'
import { ElMessage } from 'element-plus'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const router = useRouter()
const saving = ref(false)
const showOld = ref(false)
const showNew = ref(false)
const showConfirm = ref(false)
const form = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })

const handleChange = async () => {
  if (!form.value.oldPassword || !form.value.newPassword) return ElMessage.warning('请填写完整')
  if (form.value.newPassword.length < 6) return ElMessage.warning('新密码至少6位')
  if (form.value.newPassword !== form.value.confirmPassword) return ElMessage.warning('两次密码不一致')
  saving.value = true
  try {
    const res = await changePassword(form.value)
    if (res.code === 200) {
      ElMessage.success(res.msg || '密码修改成功')
      form.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
      setTimeout(() => router.push('/admin/xuanxue-me'), 800)
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.mobile-password-page {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  color: #1c1917;
}

.mobile-password-topbar {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  height: 52px;
  flex-shrink: 0;
}

.mobile-password-topbar span {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1c1917;
}

.mobile-password-topbar__back,
.mobile-password-topbar__spacer {
  width: 40px;
  height: 40px;
}

.mobile-password-topbar__back {
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #78716c;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
}

.mobile-password-card {
  padding: 22px 18px 20px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
}

.mobile-password-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
  color: #1c1917;
  font-size: 18px;
  font-weight: 600;
}

.mobile-password-card__bar {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}

.mobile-password-card__desc {
  margin: 0 0 20px;
  color: #78716c;
  font-size: 13px;
  line-height: 1.6;
}

.mobile-password-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 18px;
}

.mobile-password-field label {
  font-size: 14px;
  font-weight: 600;
  color: #57534e;
}

.mobile-password-input-wrap {
  position: relative;
}

.mobile-password-input {
  width: 100%;
  height: 50px;
  padding: 0 70px 0 16px;
  border-radius: 14px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  color: #1c1917;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s ease;
}

.mobile-password-input:focus {
  border-color: #d97706;
}

.mobile-password-eye {
  position: absolute;
  right: 1px;
  top: 50%;
  transform: translateY(-50%);
  height: 48px;
  padding: 0 14px;
  border: none;
  border-radius: 0 14px 14px 0;
  background: transparent;
  color: #b45309;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.mobile-password-submit {
  width: 100%;
  height: 52px;
  margin-top: 8px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(180, 83, 9, 0.2);
  transition: all 0.2s ease;
}

.mobile-password-submit:active {
  transform: scale(0.98);
}

.mobile-password-submit:disabled {
  opacity: 0.6;
}
</style>
