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

    <h2 class="page-title" style="margin-top:32px">AI 大模型配置</h2>
    <div class="admin-card">
      <el-form :model="aiForm" label-width="120px" v-loading="aiLoading">
        <el-form-item label="API地址">
          <el-input v-model="aiForm.endpoint" placeholder="https://api.deepseek.com/chat/completions" />
        </el-form-item>
        <el-form-item label="API Key">
          <el-input v-model="aiForm.apiKey" type="password" show-password placeholder="输入大模型API Key" />
        </el-form-item>
        <el-form-item label="模型名称">
          <el-input v-model="aiForm.model" placeholder="deepseek-v4-flash / deepseek-v4-pro" />
        </el-form-item>
        <el-form-item label="温度">
          <el-slider v-model="aiForm.temperature" :min="0" :max="2" :step="0.1" show-input style="max-width:400px" />
        </el-form-item>
        <el-form-item label="最大Token">
          <el-input-number v-model="aiForm.maxTokens" :min="256" :max="8192" :step="256" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSaveAI">保存AI配置</el-button>
          <el-button @click="handleTestAI" :loading="testingAI">测试连接</el-button>
        </el-form-item>
        <el-form-item v-if="testResult">
          <div :style="{ color: testResult.success ? '#67c23a' : '#f56c6c', fontSize: '13px' }">{{ testResult.msg }}</div>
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

const aiLoading = ref(false)
const testingAI = ref(false)
const testResult = ref(null)
const aiForm = ref({
  endpoint: '',
  apiKey: '',
  model: 'deepseek-v4-flash',
  temperature: 0.9,
  maxTokens: 2000,
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAllConfig()
    if (res.code === 200 && res.data) {
      const data = res.data
      for (const key in data) {
        if (form.value.hasOwnProperty(key)) {
          form.value[key] = data[key]
        }
        if (key === 'ai_config') {
          try {
            const ai = JSON.parse(data[key])
            aiForm.value = { ...aiForm.value, ...ai }
          } catch {}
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

const handleSaveAI = async () => {
  aiLoading.value = true
  try {
    await setSiteConfig({ key: 'ai_config', value: JSON.stringify(aiForm.value) })
    ElMessage.success('AI配置保存成功')
  } finally {
    aiLoading.value = false
  }
}

const handleTestAI = async () => {
  testingAI.value = true
  testResult.value = null
  try {
    await handleSaveAI()
    const { default: axios } = await import('axios')
    const token = localStorage.getItem('token')
    const resp = await axios.post('/api/life/draw-talents', { world: 'modern' }, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10000,
    })
    if (resp.data?.code === 200) {
      testResult.value = { success: true, msg: '连接成功！天赋接口正常' }
    } else {
      testResult.value = { success: false, msg: resp.data?.msg || '测试失败' }
    }
  } catch (e) {
    testResult.value = { success: false, msg: e.response?.data?.msg || e.message || '连接失败' }
  }
  testingAI.value = false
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
