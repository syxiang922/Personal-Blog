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

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 24px;
  color: var(--text);
}
.admin-card {
  background: #fff;
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
:deep(.el-table) {
  border-radius: var(--radius-sm);
  overflow: hidden;
}
:deep(.el-table th.el-table__cell) {
  background: #f8fafc !important;
  color: var(--text) !important;
  font-weight: 600 !important;
}
:deep(.el-dialog) {
  border-radius: var(--radius) !important;
}
:deep(.el-dialog__header) {
  border-bottom: 1px solid var(--border);
  padding-bottom: 16px;
  margin-bottom: 16px;
}
</style>
