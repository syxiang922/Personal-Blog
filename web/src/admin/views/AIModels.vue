<template>
  <div class="ai-config-page">
    <div class="page-header">
      <h2 class="page-title">AI 配置中心</h2>
      <p class="page-desc">统一管理模型、对外调用密钥，以及站内玄学世界的内部 AI 配置。</p>
    </div>

    <el-tabs v-model="activeTab" class="config-tabs">
      <el-tab-pane label="AI模型管理" name="models">
        <div class="admin-card">
          <div class="toolbar">
            <span class="hint-text">这里维护所有可用模型，供对内配置和对外接口复用。</span>
            <el-button type="primary" @click="handleAddModel">添加模型</el-button>
          </div>
          <el-table :data="models" v-loading="loading" stripe>
            <el-table-column prop="id" label="ID" width="60" />
            <el-table-column prop="name" label="名称" width="140" />
            <el-table-column prop="provider" label="提供商" width="100">
              <template #default="{ row }">
                <el-tag size="small">{{ row.provider || 'openai' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="model" label="模型 ID" width="180" show-overflow-tooltip />
            <el-table-column label="Endpoint" min-width="260" show-overflow-tooltip>
              <template #default="{ row }">
                <code class="path-code">{{ row.endpoint }}</code>
              </template>
            </el-table-column>
            <el-table-column label="API Key" width="150">
              <template #default="{ row }">
                <code class="key-code">{{ row.api_key_masked || '-' }}</code>
              </template>
            </el-table-column>
            <el-table-column label="默认" width="70">
              <template #default="{ row }">
                <el-tag v-if="row.is_default" type="success" size="small">是</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.is_active ? 'success' : 'danger'" size="small">
                  {{ row.is_active ? '启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="280" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleEditModel(row)">编辑</el-button>
                <el-button type="warning" link size="small" @click="handleCloneModel(row)">复制新增</el-button>
                <el-button type="success" link size="small" @click="handleTestModel(row)" :loading="testingId === row.id">测试</el-button>
                <el-button type="danger" link size="small" @click="handleDeleteModel(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="对外API密钥" name="keys">
        <div class="admin-card">
          <div class="toolbar">
            <p class="hint-text">外部用户可通过 `POST /api/ai/external/chat` 调用，认证头使用 `X-API-Key`。</p>
            <el-button type="primary" @click="handleAddKey">创建密钥</el-button>
          </div>
          <el-alert
            class="legacy-tip"
            type="info"
            :closable="false"
            title="新创建的密钥会显示明文；旧密钥历史上只保留了前缀，如需完整值请重新创建。"
          />
          <el-table :data="apiKeys" v-loading="keysLoading" stripe>
            <el-table-column prop="id" label="ID" width="60" />
            <el-table-column prop="name" label="名称" width="140" />
            <el-table-column prop="plain_key" label="密钥" min-width="220" show-overflow-tooltip>
              <template #default="{ row }">
                <code class="key-code">{{ row.plain_key || row.key_prefix || '-' }}</code>
                <span v-if="!row.plain_key_available" class="legacy-note">旧密钥，仅前缀，建议重建</span>
              </template>
            </el-table-column>
            <el-table-column label="允许模型" min-width="180">
              <template #default="{ row }">
                <template v-if="row.allowed_models && row.allowed_models.length">
                  <el-tag v-for="m in row.allowed_models" :key="m" size="small" class="model-tag">{{ m }}</el-tag>
                </template>
                <span v-else class="text-muted">全部</span>
              </template>
            </el-table-column>
            <el-table-column label="今日/日限" width="110">
              <template #default="{ row }">{{ row.usage_count || 0 }} / {{ row.rate_limit_per_day }}</template>
            </el-table-column>
            <el-table-column label="累计/总量" width="120">
              <template #default="{ row }">{{ row.total_used || 0 }} / {{ row.total_limit > 0 ? row.total_limit : '不限' }}</template>
            </el-table-column>
            <el-table-column label="过期时间" width="120">
              <template #default="{ row }">
                <span v-if="row.expires_at">{{ row.expires_at.slice(0, 10) }}</span>
                <span v-else class="text-muted">永不过期</span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.is_active ? 'success' : 'danger'" size="small">
                  {{ row.is_active ? '启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleEditKey(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="handleDeleteKey(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="对内AI配置" name="internal">
        <div class="admin-card">
          <div class="toolbar toolbar--stack">
            <div>
              <h3 class="section-title">玄学世界内部配置</h3>
              <p class="hint-text">这里绑定“对外 API 密钥”。站内玄学调用会复用这把密钥的额度、总量和允许模型，用于统一控制访问量。</p>
            </div>
            <el-button type="primary" :loading="internalSaving" @click="handleSaveInternalConfig">保存对内配置</el-button>
          </div>

          <el-table :data="internalConfig.xuanxue" stripe class="internal-table">
            <el-table-column prop="name" label="场景" min-width="160">
              <template #default="{ row }">
                <div class="scene-cell">
                  <strong>{{ row.name }}</strong>
                  <span>`context_type = {{ row.key }}`</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="绑定对外 API 密钥" min-width="420">
              <template #default="{ row }">
                <el-select
                  v-model="row.api_key_id"
                  placeholder="不绑定则走默认模型且不计入密钥限额"
                  filterable
                  clearable
                  style="width:100%"
                >
                  <el-option
                    v-for="key in activeKeyOptions"
                    :key="key.id"
                    :label="buildInternalKeyLabel(key)"
                    :value="key.id"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="允许模型" min-width="220">
              <template #default="{ row }">
                <span class="inline-meta">{{ getKeyAllowedModelsText(row.api_key_id) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="实际模型" min-width="260">
              <template #default="{ row }">
                <el-select
                  v-model="row.model"
                  placeholder="跟随系统默认"
                  filterable
                  clearable
                  style="width:100%"
                >
                  <el-option label="跟随系统默认" value="" />
                  <el-option
                    v-for="model in getAvailableModelsForKey(row.api_key_id)"
                    :key="model.model"
                    :label="`${model.name} (${model.model})`"
                    :value="model.model"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="今日已用/日限额" width="160" align="center">
              <template #default="{ row }">
                <span class="inline-meta">{{ getRowUsageText(row) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="120" align="center">
              <template #default="{ row }">
                <el-switch v-model="row.enabled" :active-value="1" :inactive-value="0" />
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="modelDialogVisible" :title="modelForm.id ? '编辑模型' : '添加模型'" width="540px" destroy-on-close>
      <el-form :model="modelForm" label-width="100px">
        <div class="model-form-tip">
          <strong>填写提醒</strong>
          <p>模型 ID、API 地址、API Key 必须来自同一平台。</p>
          <p>如果填写的是某个平台的模型，请确认这里使用的也是该平台对应接口，而不是别家的兼容地址。</p>
        </div>
        <el-form-item label="名称" required>
          <el-input v-model="modelForm.name" placeholder="如：MiMo Pro" />
        </el-form-item>
        <el-form-item label="提供商">
          <el-select v-model="modelForm.provider" style="width:100%">
            <el-option value="openai" label="OpenAI 兼容" />
            <el-option value="anthropic" label="Anthropic" />
          </el-select>
        </el-form-item>
        <el-form-item label="模型 ID" required>
          <el-input v-model="modelForm.model" placeholder="如：mimo-v2.5-pro" />
        </el-form-item>
        <el-form-item label="API 地址" required>
          <el-input v-model="modelForm.endpoint" placeholder="https://api.example.com/v1/chat/completions" />
        </el-form-item>
        <el-form-item label="API Key" required>
          <el-input
            v-model="modelForm.api_key"
            type="password"
            show-password
            :placeholder="modelForm.id ? '留空则不修改' : '输入 API Key'"
          />
        </el-form-item>
        <el-form-item label="温度">
          <el-slider v-model="modelForm.temperature" :min="0" :max="2" :step="0.1" show-input style="max-width:400px" />
        </el-form-item>
        <el-form-item label="最大输出 Token">
          <el-input-number v-model="modelForm.max_tokens" :min="1" :max="393216" :step="256" />
          <span class="hint-text inline-hint">这里限制的是单次最大输出长度，不是上下文窗口。像 DeepSeek 这类 1M 上下文模型，单次输出上限通常仍小于 1M。</span>
        </el-form-item>
        <el-form-item label="深度思考">
          <el-switch v-model="modelForm.enable_thinking" :active-value="1" :inactive-value="0" />
          <span class="hint-text inline-hint">启用后，AI 会先进行推理再回答。</span>
        </el-form-item>
        <el-form-item label="设为默认">
          <el-switch v-model="modelForm.is_default" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="modelForm.is_active" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="系统提示词">
          <el-input v-model="modelForm.system_prompt" type="textarea" :rows="5" placeholder="留空则不追加系统提示词。" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="modelForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modelDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitModel" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="keyDialogVisible" :title="keyForm.id ? '编辑密钥' : '创建密钥'" width="500px" destroy-on-close>
      <el-form :model="keyForm" label-width="100px">
        <el-form-item label="名称" required>
          <el-input v-model="keyForm.name" placeholder="如：测试用户 A" />
        </el-form-item>
        <el-form-item label="允许模型">
          <el-select v-model="keyForm.allowed_models" multiple filterable allow-create placeholder="留空 = 全部模型" style="width:100%">
            <el-option v-for="m in models" :key="m.model" :label="`${m.name} (${m.model})`" :value="m.model" />
          </el-select>
        </el-form-item>
        <el-form-item label="日限量">
          <el-input-number v-model="keyForm.rate_limit_per_day" :min="1" :max="100000" />
        </el-form-item>
        <el-form-item label="总量限制">
          <el-input-number v-model="keyForm.total_limit" :min="0" :max="99999999" />
          <span class="text-muted inline-hint">0 = 不限制</span>
        </el-form-item>
        <el-form-item label="过期时间">
          <el-date-picker v-model="keyForm.expires_at" type="datetime" placeholder="留空 = 永不过期" style="width:100%" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="keyForm.is_active" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="keyForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="keyDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitKey" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="keyCreatedVisible" title="密钥已创建" width="460px">
      <el-alert type="warning" :closable="false" show-icon title="请立刻复制密钥，关闭后仍可在列表里看到这条新密钥。">
        <div class="created-key">{{ createdKeyPlain }}</div>
      </el-alert>
      <template #footer>
        <el-button @click="keyCreatedVisible = false">我已复制</el-button>
        <el-button type="primary" @click="copyKey">复制密钥</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  getAiModels,
  createAiModel,
  updateAiModel,
  deleteAiModel,
  cloneAiModel,
  testAiModel,
  getAiApiKeys,
  createAiApiKey,
  updateAiApiKey,
  deleteAiApiKey,
  getAiInternalConfig,
  updateAiInternalConfig,
} from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const activeTab = ref('models')
const models = ref([])
const loading = ref(false)
const modelDialogVisible = ref(false)
const modelForm = ref({})
const submitting = ref(false)
const testingId = ref(null)

const apiKeys = ref([])
const keysLoading = ref(false)
const keyDialogVisible = ref(false)
const keyForm = ref({})
const keyCreatedVisible = ref(false)
const createdKeyPlain = ref('')

const internalSaving = ref(false)
const internalConfig = ref({
  xuanxue: [],
})

const activeKeyOptions = computed(() => apiKeys.value.filter(item => item.is_active))

const loadModels = async () => {
  loading.value = true
  try {
    const res = await getAiModels()
    if (res.code === 200) models.value = res.data || []
  } finally {
    loading.value = false
  }
}

const loadKeys = async () => {
  keysLoading.value = true
  try {
    const res = await getAiApiKeys()
    if (res.code === 200) apiKeys.value = res.data || []
  } finally {
    keysLoading.value = false
  }
}

const loadInternalConfig = async () => {
  try {
    const res = await getAiInternalConfig()
    if (res.code === 200 && res.data) {
      internalConfig.value = res.data
    }
  } catch {}
}

const buildInternalKeyLabel = key => {
  const modelText = key.allowed_models?.length ? key.allowed_models.join(', ') : '全部模型'
  return `${key.name} (#${key.id} / ${modelText})`
}

const findKeyById = keyId => apiKeys.value.find(item => item.id === keyId)

const getKeyAllowedModelsText = keyId => {
  const key = findKeyById(keyId)
  if (!keyId || !key) return '未绑定'
  return key.allowed_models?.length ? key.allowed_models.join(', ') : '全部模型'
}

const getRowUsageText = row => {
  const key = findKeyById(row.api_key_id)
  if (!row.api_key_id || !key) return '-'
  const contextUsage = row._daily_usage || 0
  return `${contextUsage} / ${key.rate_limit_per_day || 0}`
}

const getAvailableModelsForKey = keyId => {
  const key = findKeyById(keyId)
  if (!key || !key.allowed_models?.length) return models.value.filter(item => item.is_active)
  return models.value.filter(item => item.is_active && key.allowed_models.includes(item.model))
}

const handleAddModel = () => {
  modelForm.value = {
    name: '',
    provider: 'openai',
    model: '',
    endpoint: '',
    api_key: '',
    temperature: 0.9,
    max_tokens: 2000,
    is_default: 0,
    is_active: 1,
    sort_order: 0,
    enable_thinking: 0,
    system_prompt: '',
    remark: '',
  }
  modelDialogVisible.value = true
}

const handleEditModel = row => {
  modelForm.value = { ...row, api_key: '' }
  modelDialogVisible.value = true
}

const handleCloneModel = async row => {
  try {
    const { value: name } = await ElMessageBox.prompt('请输入新模型名称', '复制新增', {
      inputValue: `${row.name} Copy`,
      confirmButtonText: '下一步',
      cancelButtonText: '取消',
    })
    const { value: model } = await ElMessageBox.prompt('请输入新的模型 ID', '复制新增', {
      inputValue: row.model,
      confirmButtonText: '创建',
      cancelButtonText: '取消',
    })
    const res = await cloneAiModel(row.id, {
      name: String(name || '').trim(),
      model: String(model || '').trim(),
    })
    if (res.code !== 200) return ElMessage.error(res.msg || '复制失败')
    ElMessage.success('已复制新增模型')
    await loadModels()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error('复制失败')
  }
}

const handleSubmitModel = async () => {
  if (!modelForm.value.name || !modelForm.value.model || !modelForm.value.endpoint) {
    return ElMessage.warning('请填写名称、模型 ID 和 API 地址')
  }
  submitting.value = true
  try {
    let res
    if (modelForm.value.id) {
      res = await updateAiModel(modelForm.value.id, modelForm.value)
    } else {
      if (!modelForm.value.api_key) {
        submitting.value = false
        return ElMessage.warning('请填写 API Key')
      }
      res = await createAiModel(modelForm.value)
    }
    if (res.code !== 200) {
      submitting.value = false
      return ElMessage.error(res.msg || '操作失败')
    }
    ElMessage.success('操作成功')
    modelDialogVisible.value = false
    await loadModels()
  } catch {
    ElMessage.error('操作失败')
  }
  submitting.value = false
}

const handleTestModel = async row => {
  testingId.value = row.id
  try {
    const res = await testAiModel(row.id)
    if (res.code === 200) ElMessage.success(res.msg || '连接成功')
    else ElMessage.error(res.msg || '测试失败')
  } catch {
    ElMessage.error('测试失败')
  }
  testingId.value = null
}

const handleDeleteModel = async row => {
  await ElMessageBox.confirm('确定删除该模型配置吗？', '提示', { type: 'warning' })
  await deleteAiModel(row.id)
  ElMessage.success('删除成功')
  await loadModels()
}

const handleAddKey = () => {
  keyForm.value = { name: '', allowed_models: [], rate_limit_per_day: 100, total_limit: 0, expires_at: null, is_active: 1, remark: '' }
  keyDialogVisible.value = true
}

const handleEditKey = row => {
  keyForm.value = { ...row }
  keyDialogVisible.value = true
}

const handleSubmitKey = async () => {
  if (!keyForm.value.name) return ElMessage.warning('请填写密钥名称')
  submitting.value = true
  try {
    if (keyForm.value.id) {
      const res = await updateAiApiKey(keyForm.value.id, keyForm.value)
      if (res.code !== 200) {
        submitting.value = false
        return ElMessage.error(res.msg || '更新失败')
      }
      ElMessage.success('更新成功')
      keyDialogVisible.value = false
      await loadKeys()
    } else {
      const res = await createAiApiKey(keyForm.value)
      if (res.code !== 200) {
        submitting.value = false
        return ElMessage.error(res.msg || '创建失败')
      }
      createdKeyPlain.value = res.data.plain_key
      keyCreatedVisible.value = true
      keyDialogVisible.value = false
      await loadKeys()
    }
  } catch {
    ElMessage.error('操作失败')
  }
  submitting.value = false
}

const handleDeleteKey = async row => {
  await ElMessageBox.confirm('确定删除该密钥吗？', '提示', { type: 'warning' })
  await deleteAiApiKey(row.id)
  ElMessage.success('删除成功')
  await loadKeys()
}

const handleSaveInternalConfig = async () => {
  internalSaving.value = true
  try {
    const res = await updateAiInternalConfig(internalConfig.value)
    if (res.code !== 200) {
      internalSaving.value = false
      return ElMessage.error(res.msg || '保存失败')
    }
    internalConfig.value = res.data
    ElMessage.success('对内配置已保存')
  } catch {
    ElMessage.error('保存失败')
  }
  internalSaving.value = false
}

const copyKey = () => {
  navigator.clipboard.writeText(createdKeyPlain.value)
  ElMessage.success('已复制到剪贴板')
}

onMounted(() => {
  loadModels()
  loadKeys()
  loadInternalConfig()
})
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.page-header {
  margin-bottom: 18px;
}

.page-desc {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 13px;
}

.config-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.toolbar--stack {
  align-items: flex-start;
}

.section-title {
  margin: 0 0 6px;
  font-size: 18px;
}

.scene-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.scene-cell strong {
  display: block;
  font-size: 16px;
  color: #0f172a;
}

.scene-cell span {
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.key-code { background: #fef3c7; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: #92400e; }
.legacy-note { display: inline-block; margin-left: 8px; color: #b45309; font-size: 12px; }
.path-code { background: #f1f5f9; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: #334155; }
.model-tag { margin-right: 4px; margin-bottom: 2px; }
.hint-text { color: #6b7280; font-size: 13px; margin: 0; }
.legacy-tip { margin-bottom: 14px; }
.created-key { background: #1e293b; color: #22d3ee; padding: 12px 16px; border-radius: 8px; font-family: monospace; word-break: break-all; margin-top: 8px; font-size: 14px; }
.model-form-tip { margin: 0 0 18px; padding: 14px 16px; border-radius: 12px; background: linear-gradient(135deg, #eff6ff, #f8fafc); border: 1px solid #bfdbfe; color: #1e3a8a; }
.model-form-tip strong { display: block; margin-bottom: 6px; font-size: 14px; }
.model-form-tip p { margin: 4px 0 0; font-size: 13px; line-height: 1.6; }
.inline-hint { margin-left: 8px; }

@media (max-width: 960px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
