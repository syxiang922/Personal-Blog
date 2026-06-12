<template>
  <div class="academy-manage-page">
    <div class="page-header">
      <h2>学堂管理</h2>
      <p class="page-desc">管理玄学教程、知识文章和学习内容</p>
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> 新建文章
      </el-button>
      <el-input v-model="keyword" placeholder="搜索文章" clearable style="width: 240px" @keyup.enter="loadData" />
      <el-select v-model="categoryFilter" placeholder="分类筛选" clearable style="width: 140px">
        <el-option v-for="cat in categories" :key="cat.value" :label="cat.label" :value="cat.value" />
      </el-select>
      <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 120px">
        <el-option label="已发布" value="published" />
        <el-option label="草稿" value="draft" />
      </el-select>
    </div>

    <el-table :data="articles" stripe v-loading="loading" class="admin-table">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题" min-width="250">
        <template #default="{ row }">
          <div class="article-title-cell">
            <img v-if="row.cover" :src="row.cover" class="article-cover" />
            <div>
              <span class="article-title">{{ row.title }}</span>
              <span class="article-desc">{{ row.description }}</span>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="category" label="分类" width="120">
        <template #default="{ row }">
          <el-tag size="small">{{ categoryLabel(row.category) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="views" label="浏览" width="80" align="center" />
      <el-table-column prop="likes" label="点赞" width="80" align="center" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'published' ? 'success' : 'info'" size="small">
            {{ row.status === 'published' ? '已发布' : '草稿' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" @click="previewArticle(row)">预览</el-button>
          <el-popconfirm title="确定删除该文章？" @confirm="handleDelete(row.id)">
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
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑文章' : '新建文章'" width="900px" destroy-on-close top="5vh">
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="请输入文章标题" />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="分类">
              <el-select v-model="form.category" placeholder="选择分类" style="width: 100%">
                <el-option v-for="cat in categories" :key="cat.value" :label="cat.label" :value="cat.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="作者">
              <el-input v-model="form.author" placeholder="作者名称" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="排序">
              <el-input-number v-model="form.sort" :min="0" :max="999" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="封面">
          <el-input v-model="form.cover" placeholder="封面图片URL" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="文章摘要" />
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="form.tags" multiple filterable allow-create placeholder="添加标签" style="width: 100%">
            <el-option v-for="tag in commonTags" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="16" placeholder="支持 Markdown 格式" class="article-editor" />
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
const articles = ref([])
const keyword = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')
const page = ref(1)
const pageSize = 20
const total = ref(0)
const dialogVisible = ref(false)
const isEdit = ref(false)

const categories = [
  { value: 'bazi', label: '八字命理' },
  { value: 'ziwei', label: '紫微斗数' },
  { value: 'meihua', label: '梅花易数' },
  { value: 'liuyao', label: '六爻占卜' },
  { value: 'fengshui', label: '风水堪舆' },
  { value: 'yijing', label: '易经智慧' },
  { value: 'qimen', label: '奇门遁甲' },
  { value: 'face', label: '面相手相' },
  { value: 'name', label: '姓名学' },
  { value: 'other', label: '其他' },
]

const commonTags = ['入门', '进阶', '实战', '案例', '理论', '技巧', '古籍', '现代']

const form = ref({
  id: null,
  title: '',
  category: 'bazi',
  author: '',
  cover: '',
  description: '',
  tags: [],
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
    // TODO: 调用API获取文章列表
    articles.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  form.value = {
    id: null,
    title: '',
    category: 'bazi',
    author: '',
    cover: '',
    description: '',
    tags: [],
    content: '',
    sort: 0,
    status: 'draft',
  }
  dialogVisible.value = true
}

const openEdit = (row) => {
  isEdit.value = true
  form.value = { ...row, tags: row.tags || [] }
  dialogVisible.value = true
}

const handleSave = async () => {
  saving.value = true
  try {
    // TODO: 调用API保存文章
    ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (id) => {
  // TODO: 调用API删除文章
  ElMessage.success('删除成功')
  loadData()
}

const previewArticle = (row) => {
  window.open(`/academy/${row.id}`, '_blank')
}

onMounted(loadData)
</script>

<style scoped>
.academy-manage-page {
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

.article-title-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.article-cover {
  width: 60px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}

.article-title {
  display: block;
  font-weight: 600;
  color: #1a1a1a;
}

.article-desc {
  display: block;
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

:deep(.article-editor textarea) {
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 14px;
  line-height: 1.6;
}
</style>
