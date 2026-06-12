<template>
  <div>
    <h2 class="page-title">站点配置</h2>
    <div class="admin-card">
      <el-form :model="form" label-width="120px" v-loading="loading">
        <el-form-item label="站点名称">
          <el-input v-model="form.site_name" />
        </el-form-item>
        <el-form-item label="站点描述">
          <el-input v-model="form.site_description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="站点关键词">
          <el-input v-model="form.site_keywords" placeholder="用逗号分隔" />
        </el-form-item>
        <el-form-item label="ICP备案号">
          <el-input v-model="form.icp" />
        </el-form-item>
        <el-form-item label="联系邮箱">
          <el-input v-model="form.contact_email" />
        </el-form-item>
        <el-form-item label="版权信息">
          <el-input v-model="form.copyright" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSave">保存配置</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getAllConfig, setSiteConfig } from '../../api'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const form = ref({
  site_name: '',
  site_description: '',
  site_keywords: '',
  icp: '',
  contact_email: '',
  copyright: '',
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAllConfig()
    if (res.code === 200 && res.data) {
      for (const key in res.data) {
        if (form.value.hasOwnProperty(key)) {
          form.value[key] = res.data[key]
        }
      }
    }
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  await setSiteConfig(form.value)
  ElMessage.success('配置保存成功')
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';
</style>
