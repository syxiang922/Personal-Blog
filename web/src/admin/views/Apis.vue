<template>
  <div>
    <h2 class="page-title">接口管理</h2>
    <div class="admin-card">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增接口</el-button>
        <el-input v-model="search" placeholder="搜索接口..." style="width: 240px" clearable @clear="loadData" @keyup.enter="loadData" />
      </div>
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="接口名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="method" label="方法" width="80">
          <template #default="{ row }">
            <el-tag :type="methodTagType(row.method)" size="small">{{ row.method }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="endpoint" label="路径" min-width="160" show-overflow-tooltip />
        <el-table-column label="加密" width="70">
          <template #default="{ row }">
            <el-tag v-if="row.need_sign" type="warning" size="small">签名</el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="is_active" label="状态" width="70">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">{{ row.is_active ? '启用' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="对外显示" width="90">
          <template #default="{ row }">
            <el-tag :type="row.is_published ? 'success' : 'info'" size="small">{{ row.is_published ? '显示' : '隐藏' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button v-if="row.need_sign" type="success" link size="small" @click="handleShowSecret(row)">密钥</el-button>
            <el-button type="warning" link size="small" @click="handleToggleActive(row)">{{ row.is_active ? '禁用' : '启用' }}</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="loadData" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑接口' : '新增接口'" width="580px" destroy-on-close>
      <el-form :model="form" label-width="100px">
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="Slug">
          <el-input v-model="form.slug" placeholder="英文标识，如 calendar" />
        </el-form-item>
        <el-form-item label="方法">
          <el-select v-model="form.method" style="width: 100%">
            <el-option v-for="m in ['GET','POST','PUT','DELETE','PATCH']" :key="m" :label="m" :value="m" />
          </el-select>
        </el-form-item>
        <el-form-item label="路径">
          <el-input v-model="form.endpoint" placeholder="/api/service/calendar" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="参数信息">
          <el-input v-model="form.params_info_str" type="textarea" :rows="3" placeholder='JSON 数组格式，如 [{"name":"year","type":"int","required":false,"desc":"年份"}]' />
        </el-form-item>
        <el-form-item label="调用示例">
          <el-input v-model="form.call_example" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="返回示例">
          <el-input v-model="form.response_example_str" type="textarea" :rows="3" placeholder='JSON 格式' />
        </el-form-item>
        <el-form-item label="签名加密">
          <el-switch v-model="form.need_sign" :active-value="1" :inactive-value="0" active-text="需要签名验证" inactive-text="无签名" />
          <div v-if="form.need_sign" class="sign-hint">
            <p>启用后，调用方必须通过 HMAC-SHA256 签名验证。密钥：{{ form.sign_secret || '保存后自动生成' }}</p>
          </div>
        </el-form-item>
        <el-form-item label="日限额">
          <el-input-number v-model="form.rate_limit" :min="1" :max="100000" />
        </el-form-item>
        <el-form-item label="对外显示">
          <el-switch v-model="form.is_published" :active-value="1" :inactive-value="0" active-text="前台可见" inactive-text="前台隐藏" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="secretVisible" title="接口签名密钥" width="480px">
      <el-alert type="warning" :closable="false" show-icon title="请妥善保管密钥，不要泄露给他人">
        <div class="secret-box">{{ currentSecret }}</div>
      </el-alert>
      <div class="sign-doc">
        <h4>签名算法说明</h4>
        <pre class="sign-code">1. 拼接字符串：timestamp + nonce + slug + body
2. 使用 HMAC-SHA256(密钥, 拼接字符串) 计算签名
3. 请求头携带：
   X-Timestamp: 毫秒时间戳
   X-Nonce: 随机字符串
   X-Api-Slug: 接口 slug
   X-Sign: 签名值</pre>
      </div>
      <template #footer>
        <el-button @click="secretVisible = false">关闭</el-button>
        <el-button type="primary" @click="copySecret">复制密钥</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getAdminApis, createApi, updateApi, deleteApi, toggleApiActive } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 15
const total = ref(0)
const search = ref('')
const dialogVisible = ref(false)
const form = ref({})
const secretVisible = ref(false)
const currentSecret = ref('')

const methodTagType = (method) => {
  const map = { GET: 'success', POST: 'warning', PUT: '', DELETE: 'danger', PATCH: 'info' }
  return map[method] || ''
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAdminApis({ page: page.value, pageSize, search: search.value })
    if (res.code === 200) {
      list.value = res.data.list || res.data.rows || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  form.value = { name: '', slug: '', method: 'GET', endpoint: '', description: '', params_info_str: '', call_example: '', response_example_str: '', need_sign: 0, rate_limit: 1000, is_published: 0, sign_secret: '' }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  form.value = {
    ...row,
    params_info_str: row.params_info ? JSON.stringify(row.params_info, null, 2) : '',
    response_example_str: row.response_example ? JSON.stringify(row.response_example, null, 2) : '',
  }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const data = { ...form.value }
  try {
    if (data.params_info_str) data.params_info = JSON.parse(data.params_info_str)
    else data.params_info = null
  } catch { return ElMessage.warning('参数信息 JSON 格式错误') }
  try {
    if (data.response_example_str) data.response_example = JSON.parse(data.response_example_str)
    else data.response_example = null
  } catch { return ElMessage.warning('返回示例 JSON 格式错误') }
  delete data.params_info_str
  delete data.response_example_str

  if (data.id) {
    await updateApi(data.id, data)
  } else {
    await createApi(data)
  }
  ElMessage.success('操作成功')
  dialogVisible.value = false
  loadData()
}

const handleShowSecret = (row) => {
  currentSecret.value = row.sign_secret || '未生成'
  secretVisible.value = true
}

const copySecret = () => {
  navigator.clipboard.writeText(currentSecret.value)
  ElMessage.success('已复制到剪贴板')
}

const handleToggleActive = async (row) => {
  await toggleApiActive(row.id)
  ElMessage.success('状态已切换')
  loadData()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该接口？', '提示', { type: 'warning' })
  await deleteApi(row.id)
  ElMessage.success('删除成功')
  loadData()
}

onMounted(loadData)
</script>

<style scoped>
.page-title { font-size: 22px; font-weight: 700; margin-bottom: 24px; color: var(--text); }
.admin-card { background: #fff; border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow); border: 1px solid var(--border); }
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 20px; }
.text-muted { color: #9ca3af; }
.sign-hint { margin-top: 8px; }
.sign-hint p { font-size: 12px; color: #6b7280; margin: 0; }
.secret-box { background: #0f172a; color: #22d3ee; padding: 12px 16px; border-radius: 8px; font-family: monospace; word-break: break-all; margin-top: 8px; font-size: 13px; }
.sign-doc { margin-top: 16px; }
.sign-doc h4 { font-size: 14px; margin-bottom: 8px; color: var(--text); }
.sign-code { background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 12px; font-size: 12px; line-height: 1.8; white-space: pre-wrap; color: var(--text-secondary); margin: 0; }
:deep(.el-table) { border-radius: var(--radius-sm); overflow: hidden; }
:deep(.el-table th.el-table__cell) { background: #f8fafc !important; color: var(--text) !important; font-weight: 600 !important; }
:deep(.el-dialog) { border-radius: var(--radius) !important; }
:deep(.el-dialog__header) { border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 16px; }
</style>
