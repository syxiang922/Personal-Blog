<template>
  <div class="skills-page">
    <div class="page-header">
      <h2>技能管理</h2>
      <p class="page-desc">管理 AI 技能文件（Markdown），按类别分目录存放，聊天时自动合并同目录下所有文件作为系统提示词</p>
    </div>

    <div class="toolbar">
      <el-select v-model="filterCategory" placeholder="筛选类别" clearable style="width: 160px">
        <el-option v-for="c in categories" :key="c" :label="categoryLabel(c)" :value="c" />
      </el-select>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> 新建技能
      </el-button>
    </div>

    <el-table :data="filteredFiles" stripe v-loading="loading" class="admin-table">
      <el-table-column prop="category" label="类别" width="120">
        <template #default="{ row }">
          <span class="cat-tag" :style="{ background: tagColor(row.category) }">{{ categoryLabel(row.category) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="名称" width="140" />
      <el-table-column prop="preview" label="内容预览" min-width="240" show-overflow-tooltip />
      <el-table-column prop="size" label="大小" width="90">
        <template #default="{ row }">{{ formatSize(row.size) }}</template>
      </el-table-column>
      <el-table-column prop="updatedAt" label="更新时间" width="170">
        <template #default="{ row }">{{ formatDate(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-popconfirm title="确定删除此技能文件？" @confirm="handleDelete(row)">
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑技能' : '新建技能'" width="680px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item label="类别" v-if="!isEdit">
          <el-select v-model="form.category" placeholder="选择或输入类别" filterable allow-create style="width: 100%">
            <el-option v-for="c in categories" :key="c" :label="categoryLabel(c)" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="类别" v-else>
          <el-tag>{{ categoryLabel(form.category) }}</el-tag>
        </el-form-item>
        <el-form-item label="文件名" v-if="!isEdit">
          <el-input v-model="form.filename" placeholder="如：命理基础（自动加 .md 后缀）" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="16" placeholder="支持 Markdown 格式写入技能提示词" class="skill-editor" />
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
import { ref, computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import http from '../../api/http'

const loading = ref(false)
const files = ref([])
const filterCategory = ref('')
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const form = ref({ category: '', filename: '', content: '' })
const editTarget = ref(null)

const categoryMap = {
  bazi: '八字命理',
  meihua: '梅花易数',
  liuyao: '六爻占卜',
  ziwei: '紫微斗数',
}
const tagColorMap = { bazi: '#e74c3c', meihua: '#27ae60', liuyao: '#e67e22', ziwei: '#8e44ad' }

const categories = computed(() => [...new Set(files.value.map(f => f.category))])
const filteredFiles = computed(() => {
  if (!filterCategory.value) return files.value
  return files.value.filter(f => f.category === filterCategory.value)
})

const categoryLabel = (c) => categoryMap[c] || c
const tagColor = (c) => tagColorMap[c] || '#909399'
const formatSize = (s) => s < 1024 ? s + ' B' : (s / 1024).toFixed(1) + ' KB'
const formatDate = (d) => d ? new Date(d).toLocaleString('zh-CN') : ''

const fetchFiles = async () => {
  loading.value = true
  try {
    const res = await http.get('/skills')
    if (res.code === 200) files.value = res.data
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  isEdit.value = false
  form.value = { category: '', filename: '', content: '' }
  dialogVisible.value = true
}

const openEdit = async (row) => {
  try {
    const res = await http.get(`/skills/${row.category}/${row.filename}`)
    if (res.code === 200) {
      isEdit.value = true
      editTarget.value = row
      form.value = { category: res.data.category, filename: res.data.filename, content: res.data.content }
      dialogVisible.value = true
    }
  } catch {}
}

const handleSave = async () => {
  saving.value = true
  try {
    if (isEdit.value) {
      await http.put(`/skills/${editTarget.value.category}/${editTarget.value.filename}`, { content: form.value.content })
      ElMessage.success('保存成功')
    } else {
      if (!form.value.category || !form.value.filename) {
        return ElMessage.warning('请填写类别和文件名')
      }
      await http.post('/skills', form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchFiles()
  } catch (e) {
    ElMessage.error(e.response?.data?.msg || '操作失败')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (row) => {
  try {
    await http.delete(`/skills/${row.category}/${row.filename}`)
    ElMessage.success('删除成功')
    fetchFiles()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}

onMounted(fetchFiles)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.skills-page {
  .page-header {
    margin-bottom: 20px;
    h2 { margin: 0 0 6px; font-size: 18px; }
    .page-desc { color: var(--text-muted); font-size: 13px; margin: 0; }
  }
  .toolbar {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }
  .cat-tag {
    display: inline-block;
    padding: 2px 10px;
    border-radius: 4px;
    color: #fff;
    font-size: 12px;
    line-height: 20px;
  }
  .skill-editor {
    :deep(.el-textarea__inner) {
      font-family: 'Consolas', 'Monaco', monospace;
      font-size: 13px;
      line-height: 1.6;
    }
  }
}
</style>