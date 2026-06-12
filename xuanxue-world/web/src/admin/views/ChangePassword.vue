<template>
  <div>
    <h2 class="page-title">修改密码</h2>
    <div class="admin-card">
      <el-form :model="form" label-width="100px" style="max-width: 480px" v-loading="loading">
        <el-form-item label="旧密码">
          <el-input v-model="form.oldPassword" type="password" show-password placeholder="请输入当前密码" />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="form.newPassword" type="password" show-password placeholder="至少6位" />
        </el-form-item>
        <el-form-item label="确认密码">
          <el-input v-model="form.confirmPassword" type="password" show-password placeholder="再次输入新密码" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleChange" :loading="saving">修改密码</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { changePassword } from '../../api'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const saving = ref(false)
const form = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })

const handleChange = async () => {
  if (!form.value.oldPassword || !form.value.newPassword) return ElMessage.warning('请填写完整')
  if (form.value.newPassword.length < 6) return ElMessage.warning('新密码至少6位')
  if (form.value.newPassword !== form.value.confirmPassword) return ElMessage.warning('两次密码不一致')
  saving.value = true
  try {
    const res = await changePassword(form.value)
    if (res.code === 200) {
      ElMessage.success(res.msg)
      form.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    saving.value = false
  }
}
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';
</style>