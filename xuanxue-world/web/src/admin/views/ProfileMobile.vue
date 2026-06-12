<template>
  <div class="mobile-profile-page">
    <header class="mobile-profile-topbar">
      <button type="button" class="mobile-profile-topbar__back" @click="router.push('/admin/xuanxue-me')">‹</button>
      <span>个人信息</span>
      <div class="mobile-profile-topbar__spacer"></div>
    </header>

    <!-- Avatar section -->
    <section class="mobile-profile-avatar-section">
      <div class="mobile-profile-avatar-wrap">
        <el-avatar :key="avatarUrl || 'mobile-profile-avatar-empty'" :size="72" :src="avatarUrl || undefined" class="mobile-profile-avatar">
          {{ form.nickname?.charAt(0) || '?' }}
        </el-avatar>
        <el-upload
          :show-file-list="false"
          :before-upload="beforeAvatarUpload"
          :http-request="handleAvatarUpload"
          accept="image/jpeg,image/png,image/gif,image/webp"
        >
          <span class="mobile-profile-avatar-edit">更换</span>
        </el-upload>
      </div>
      <strong class="mobile-profile-name">{{ form.nickname || '未设置昵称' }}</strong>
      <span class="mobile-profile-email">{{ form.email || '-' }}</span>
    </section>

    <!-- Edit form -->
    <section class="mobile-profile-card">
      <div class="mobile-profile-card__title">
        <div class="mobile-profile-card__bar"></div>
        编辑资料
      </div>

      <div class="mobile-profile-field">
        <label>昵称</label>
        <input
          v-model="form.nickname"
          type="text"
          class="mobile-profile-input"
          placeholder="输入昵称"
          maxlength="20"
        />
      </div>

      <div class="mobile-profile-field">
        <label>邮箱</label>
        <input
          :value="form.email"
          type="email"
          class="mobile-profile-input mobile-profile-input--disabled"
          disabled
          placeholder="未绑定"
        />
      </div>

      <div class="mobile-profile-field">
        <label>角色</label>
        <div class="mobile-profile-tag">{{ form.role_name || '普通用户' }}</div>
      </div>

      <button
        type="button"
        class="mobile-profile-submit"
        :disabled="saving"
        @click="handleSave"
      >
        {{ saving ? '保存中...' : '保存修改' }}
      </button>
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getProfile, updateProfile, uploadAvatar } from '../../api'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../../stores/user'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const router = useRouter()
const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const form = ref({ nickname: '', avatar: '', email: '', role_name: '' })
const userStore = useUserStore()

/** Resolve avatar URL: backend returns /uploads/avatars/xxx.jpg,
 *  but API base is /api, so the actual URL needs /api prefix */
const avatarUrl = computed(() => {
  const url = form.value.avatar
  if (!url) return ''
  if (url.startsWith('http')) return url
  if (url.startsWith('/api')) return url
  if (url.startsWith('/uploads')) return url
  return `/api${url}`
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getProfile()
    if (res.code === 200) {
      form.value.nickname = res.data.nickname || ''
      form.value.avatar = res.data.avatar || ''
      form.value.email = res.data.email || ''
      form.value.role_name = res.data.role?.display_name || ''
    }
  } finally {
    loading.value = false
  }
}

const beforeAvatarUpload = (file) => {
  const isImage = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)
  const isLt2M = file.size / 1024 / 1024 < 2
  if (!isImage) ElMessage.error('仅支持 jpg/png/gif/webp 格式')
  if (!isLt2M) ElMessage.error('头像大小不能超过 2MB')
  return isImage && isLt2M
}

const handleAvatarUpload = async ({ file }) => {
  uploading.value = true
  try {
    const formData = new FormData()
    formData.append('avatar', file)
    const res = await uploadAvatar(formData)
    if (res.code === 200) {
      form.value.avatar = res.data.url
      ElMessage.success('头像上传成功')
    } else {
      ElMessage.error(res.msg || '上传失败')
    }
  } finally {
    uploading.value = false
  }
}

const handleSave = async () => {
  if (!form.value.nickname) return ElMessage.warning('昵称不能为空')
  saving.value = true
  try {
    const res = await updateProfile({ nickname: form.value.nickname, avatar: form.value.avatar })
    if (res.code === 200) {
      ElMessage.success('保存成功')
      await userStore.fetchProfile()
      await loadData()
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.mobile-profile-page {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  color: #1c1917;
}

.mobile-profile-topbar {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  height: 52px;
  flex-shrink: 0;
}

.mobile-profile-topbar span {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1c1917;
}

.mobile-profile-topbar__back,
.mobile-profile-topbar__spacer {
  width: 40px;
  height: 40px;
}

.mobile-profile-topbar__back {
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #78716c;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
}

.mobile-profile-avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 10px 0 20px;
}

.mobile-profile-avatar-wrap {
  position: relative;
}

.mobile-profile-avatar {
  background: rgba(180, 83, 9, 0.1) !important;
  color: #b45309 !important;
  font-weight: 700;
  font-size: 28px;
}

.mobile-profile-avatar-edit {
  position: absolute;
  bottom: 0;
  right: -4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, #d97706, #b45309);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(180, 83, 9, 0.25);
  white-space: nowrap;
}

.mobile-profile-name {
  font-size: 18px;
  color: #1c1917;
}

.mobile-profile-email {
  font-size: 13px;
  color: #78716c;
}

.mobile-profile-card {
  padding: 22px 18px 20px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
}

.mobile-profile-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  color: #1c1917;
  font-size: 18px;
  font-weight: 600;
}

.mobile-profile-card__bar {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}

.mobile-profile-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 18px;
}

.mobile-profile-field label {
  font-size: 14px;
  font-weight: 600;
  color: #57534e;
}

.mobile-profile-input {
  width: 100%;
  height: 50px;
  padding: 0 16px;
  border-radius: 14px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  color: #1c1917;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s ease;
}

.mobile-profile-input:focus {
  border-color: #d97706;
}

.mobile-profile-input--disabled {
  color: #78716c;
  background: #faf8f5;
}

.mobile-profile-tag {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
  font-size: 14px;
  font-weight: 600;
}

.mobile-profile-submit {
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

.mobile-profile-submit:active {
  transform: scale(0.98);
}

.mobile-profile-submit:disabled {
  opacity: 0.6;
}
</style>
