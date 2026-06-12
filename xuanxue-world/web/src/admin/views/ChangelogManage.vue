<template>
  <div class="changelog-manage-page">
    <div class="page-header">
      <h2>更新记录管理</h2>
      <p class="page-desc">管理产品更新日志和版本发布记录</p>
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> 新建版本
      </el-button>
    </div>

    <div class="changelog-list">
      <div v-for="item in changelogs" :key="item.id" class="changelog-item">
        <div class="changelog-header">
          <div class="changelog-meta">
            <el-tag :type="versionTag(item.type)" size="small">{{ item.version }}</el-tag>
            <el-tag v-if="item.isLatest" type="success" size="small" effect="dark">最新</el-tag>
            <span class="changelog-date">{{ item.date }}</span>
          </div>
          <div class="changelog-actions">
            <el-button link type="primary" @click="openEdit(item)">编辑</el-button>
            <el-button link type="primary" @click="toggleLatest(item)">
              {{ item.isLatest ? '取消最新' : '设为最新' }}
            </el-button>
            <el-popconfirm title="确定删除该版本记录？" @confirm="handleDelete(item.id)">
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </div>
        </div>
        <h3 class="changelog-title">{{ item.title }}</h3>
        <ul class="changelog-entries">
          <li v-for="(entry, idx) in item.entries" :key="idx">
            <el-tag :type="entryTypeTag(entry.type)" size="small" class="entry-tag">{{ entryTypeLabel(entry.type) }}</el-tag>
            {{ entry.text }}
          </li>
        </ul>
      </div>

      <el-empty v-if="!loading && changelogs.length === 0" description="暂无更新记录" />
    </div>

    <!-- 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑版本' : '新建版本'" width="700px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="版本号">
              <el-input v-model="form.version" placeholder="v1.0.0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="类型">
              <el-select v-model="form.type" style="width: 100%">
                <el-option label="正式版" value="major" />
                <el-option label="功能更新" value="minor" />
                <el-option label="修复更新" value="patch" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="日期">
              <el-date-picker v-model="form.date" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="版本标题" />
        </el-form-item>
        <el-form-item label="更新内容">
          <div class="entries-editor">
            <div v-for="(entry, idx) in form.entries" :key="idx" class="entry-row">
              <el-select v-model="entry.type" style="width: 100px">
                <el-option label="新增" value="feature" />
                <el-option label="优化" value="improvement" />
                <el-option label="修复" value="fix" />
                <el-option label="变更" value="change" />
              </el-select>
              <el-input v-model="entry.text" placeholder="更新内容描述" />
              <el-button link type="danger" @click="removeEntry(idx)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-button type="primary" link @click="addEntry">
              <el-icon><Plus /></el-icon> 添加条目
            </el-button>
          </div>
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
import { Plus, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const saving = ref(false)
const changelogs = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)

const form = ref({
  id: null,
  version: '',
  type: 'minor',
  date: '',
  title: '',
  entries: [{ type: 'feature', text: '' }],
  status: 'draft',
})

const versionTag = (type) => {
  const map = { major: 'danger', minor: 'warning', patch: 'info' }
  return map[type] || 'info'
}

const entryTypeLabel = (type) => {
  const map = { feature: '新增', improvement: '优化', fix: '修复', change: '变更' }
  return map[type] || type
}

const entryTypeTag = (type) => {
  const map = { feature: 'success', improvement: 'primary', fix: 'warning', change: 'info' }
  return map[type] || 'info'
}

const loadData = async () => {
  loading.value = true
  try {
    // TODO: 调用API获取更新记录
    changelogs.value = []
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  form.value = {
    id: null,
    version: '',
    type: 'minor',
    date: new Date().toISOString().slice(0, 10),
    title: '',
    entries: [{ type: 'feature', text: '' }],
    status: 'draft',
  }
  dialogVisible.value = true
}

const openEdit = (row) => {
  isEdit.value = true
  form.value = { ...row, entries: [...row.entries] }
  dialogVisible.value = true
}

const addEntry = () => {
  form.value.entries.push({ type: 'feature', text: '' })
}

const removeEntry = (idx) => {
  form.value.entries.splice(idx, 1)
}

const handleSave = async () => {
  saving.value = true
  try {
    // TODO: 调用API保存更新记录
    ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (id) => {
  // TODO: 调用API删除更新记录
  ElMessage.success('删除成功')
  loadData()
}

const toggleLatest = async (item) => {
  // TODO: 调用API切换最新状态
  ElMessage.success('操作成功')
  loadData()
}

onMounted(loadData)
</script>

<style scoped>
.changelog-manage-page {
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

.changelog-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.changelog-item {
  padding: 24px;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e8e8e8;
}

.changelog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.changelog-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.changelog-date {
  font-size: 14px;
  color: #999;
}

.changelog-actions {
  display: flex;
  gap: 8px;
}

.changelog-title {
  margin: 0 0 16px;
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
}

.changelog-entries {
  margin: 0;
  padding: 0;
  list-style: none;
}

.changelog-entries li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  font-size: 14px;
  color: #333;
  border-bottom: 1px dashed #f0f0f0;
}

.changelog-entries li:last-child {
  border-bottom: none;
}

.entry-tag {
  flex-shrink: 0;
}

.entries-editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.entry-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.entry-row .el-input {
  flex: 1;
}
</style>
