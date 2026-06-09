<template>
  <div>
    <h2 class="page-title">个人信息</h2>
    <div class="admin-card">
      <el-form :model="form" label-width="100px" v-loading="loading">
        <el-form-item label="头像">
          <div class="avatar-upload">
            <el-avatar :key="avatarUrl || 'profile-avatar-empty'" :size="64" :src="avatarUrl || undefined" class="profile-avatar">
              {{ form.nickname?.charAt(0) || '?' }}
            </el-avatar>
            <el-upload
              :show-file-list="false"
              :before-upload="beforeAvatarUpload"
              :http-request="handleAvatarUpload"
              accept="image/jpeg,image/png,image/gif,image/webp"
            >
              <el-button size="small" :loading="uploading">更换头像</el-button>
            </el-upload>
          </div>
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="form.nickname" style="max-width: 360px" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input :model-value="form.email" disabled style="max-width: 360px" />
        </el-form-item>
        <el-form-item label="角色">
          <el-tag>{{ form.role_name || '普通用户' }}</el-tag>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSave" :loading="saving">保存修改</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getProfile, updateProfile, uploadAvatar } from '../../api'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../../stores/user'

const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const form = ref({ nickname: '', avatar: '', email: '', role_name: '' })
const userStore = useUserStore()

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

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';
.avatar-upload {
  display: flex;
  align-items: center;
  gap: 16px;
}
.profile-avatar {
  background: var(--el-color-primary) !important;
  color: #fff !important;
  font-weight: 600;
  font-size: 24px;
}
</style>
