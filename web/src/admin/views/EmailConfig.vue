<template>
  <div>
    <h2 class="page-title">邮箱验证</h2>
    <div class="admin-card">
      <el-form :model="form" label-width="120px" v-loading="loading">
        <el-form-item label="SMTP 服务器">
          <el-input v-model="form.smtp_host" placeholder="如 smtp.qq.com" />
        </el-form-item>
        <el-form-item label="SMTP 端口">
          <el-input-number v-model="form.smtp_port" :min="1" :max="65535" />
        </el-form-item>
        <el-form-item label="发件邮箱">
          <el-input v-model="form.smtp_user" placeholder="用于发送验证码的邮箱地址" />
        </el-form-item>
        <el-form-item label="授权密码">
          <el-input v-model="form.smtp_pass" type="password" show-password :placeholder="form.smtp_pass_hidden ? '已设置，留空则不修改' : 'SMTP 授权码或密码'" />
        </el-form-item>
        <el-form-item label="发件人名称">
          <el-input v-model="form.smtp_from_name" placeholder="显示在邮件发送者名称，如 站点名" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSave">保存配置</el-button>
        </el-form-item>
      </el-form>

      <el-divider content-position="left">测试发送</el-divider>
      <el-form :inline="true" :model="testForm" label-width="0">
        <el-form-item>
          <el-input v-model="testForm.email" placeholder="输入测试邮箱地址" style="width: 280px" />
        </el-form-item>
        <el-form-item>
          <el-button type="success" @click="handleTest" :loading="testSending">发送测试邮件</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getEmailConfig, setEmailConfig, testEmailConfig } from '../../api'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const testSending = ref(false)
const form = ref({
  smtp_host: '',
  smtp_port: 465,
  smtp_user: '',
  smtp_pass: '',
  smtp_from_name: '',
  smtp_pass_hidden: false,
})
const testForm = ref({ email: '' })

const loadData = async () => {
  loading.value = true
  try {
    const res = await getEmailConfig()
    if (res.code === 200 && res.data) {
      form.value.smtp_host = res.data.smtp_host || ''
      form.value.smtp_port = parseInt(res.data.smtp_port, 10) || 465
      form.value.smtp_user = res.data.smtp_user || ''
      form.value.smtp_from_name = res.data.smtp_from_name || ''
      if (res.data.smtp_pass === '******') {
        form.value.smtp_pass = ''
        form.value.smtp_pass_hidden = true
      } else {
        form.value.smtp_pass = ''
        form.value.smtp_pass_hidden = false
      }
    }
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  await setEmailConfig(form.value)
  ElMessage.success('保存成功')
  await loadData()
}

const handleTest = async () => {
  if (!testForm.value.email) return ElMessage.warning('请输入测试邮箱')
  testSending.value = true
  try {
    const res = await testEmailConfig({ email: testForm.value.email })
    if (res.code === 200) {
      ElMessage.success(res.msg)
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    testSending.value = false
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';
</style>