<template>
  <div class="docs-manage-page">
    <div class="page-header">
      <h2>文档管理</h2>
      <p class="page-desc">管理帮助文档、使用指南和FAQ</p>
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> 新建文档
      </el-button>
      <el-input v-model="keyword" placeholder="搜索文档" clearable style="width: 240px" @keyup.enter="loadData" />
      <el-select v-model="categoryFilter" placeholder="分类筛选" clearable style="width: 140px">
        <el-option v-for="cat in categories" :key="cat.value" :label="cat.label" :value="cat.value" />
      </el-select>
    </div>

    <el-table :data="docs" stripe v-loading="loading" class="admin-table">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题" min-width="250">
        <template #default="{ row }">
          <div class="doc-title-cell">
            <span class="doc-title">{{ row.title }}</span>
            <span class="doc-slug">{{ row.slug }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="category" label="分类" width="120">
        <template #default="{ row }">
          <el-tag size="small">{{ categoryLabel(row.category) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-switch v-model="row.status" active-value="published" inactive-value="draft" @change="toggleStatus(row)" />
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" align="center" />
      <el-table-column prop="views" label="浏览" width="80" align="center" />
      <el-table-column prop="updatedAt" label="更新时间" width="180">
        <template #default="{ row }">{{ formatDate(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" @click="previewDoc(row)">预览</el-button>
          <el-popconfirm title="确定删除该文档？" @confirm="handleDelete(row.id)">
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        @current-change="loadData"
      />
    </div>

    <!-- 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑文档' : '新建文档'" width="900px" destroy-on-close top="5vh">
      <el-form :model="form" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="16">
            <el-form-item label="标题">
              <el-input v-model="form.title" placeholder="请输入文档标题" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="分类">
              <el-select v-model="form.category" placeholder="选择分类" style="width: 100%">
                <el-option v-for="cat in categories" :key="cat.value" :label="cat.label" :value="cat.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="16">
            <el-form-item label="URL">
              <el-input v-model="form.slug" placeholder="文档URL路径" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="排序">
              <el-input-number v-model="form.sort" :min="0" :max="999" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="摘要">
          <el-input v-model="form.summary" type="textarea" :rows="2" placeholder="文档摘要" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="16" placeholder="支持 Markdown 格式" class="doc-editor" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="draft">草稿</el-radio>
            <el-radio value="published">发布</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const saving = ref(false)
const docs = ref([])
const keyword = ref('')
const categoryFilter = ref('')
const page = ref(1)
const pageSize = 20
const total = ref(0)
const dialogVisible = ref(false)
const isEdit = ref(false)

const categories = [
  { value: 'guide', label: '使用指南' },
  { value: 'faq', label: '常见问题' },
  { value: 'api', label: 'API文档' },
  { value: 'tutorial', label: '教程' },
  { value: 'changelog', label: '更新日志' },
]

const form = ref({
  id: null,
  title: '',
  slug: '',
  category: 'guide',
  summary: '',
  content: '',
  sort: 0,
  status: 'draft',
})

const categoryLabel = (val) => {
  const found = categories.find(c => c.value === val)
  return found ? found.label : val
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-CN')
}

const loadData = async () => {
  loading.value = true
  try {
    // TODO: 调用API获取文档列表
    docs.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  form.value = { id: null, title: '', slug: '', category: 'guide', summary: '', content: '', sort: 0, status: 'draft' }
  dialogVisible.value = true
}

const openEdit = (row) => {
  isEdit.value = true
  form.value = { ...row }
  dialogVisible.value = true
}

const handleSave = async () => {
  saving.value = true
  try {
    // TODO: 调用API保存文档
    ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (id) => {
  // TODO: 调用API删除文档
  ElMessage.success('删除成功')
  loadData()
}

const toggleStatus = async (row) => {
  // TODO: 调用API更新状态
  ElMessage.success('状态已更新')
}

const previewDoc = (row) => {
  window.open(`/docs/${row.slug}`, '_blank')
}

onMounted(loadData)
</script>

<style scoped>
.docs-manage-page {
  padding: 0;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 700;
  color: #1a1a1a;
}

.page-desc {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.doc-title-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.doc-title {
  font-weight: 600;
  color: #1a1a1a;
}

.doc-slug {
  font-size: 12px;
  color: #999;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

:deep(.doc-editor textarea) {
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 14px;
  line-height: 1.6;
}
</style>
