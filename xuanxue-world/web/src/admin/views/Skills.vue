<template>
  <div class="skills-page">
    <div class="page-header">
      <h2>{{ t('admin.skills.title') }}</h2>
      <p class="page-desc">{{ t('admin.skills.desc') }}</p>
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> {{ t('admin.skills.create') }}
      </el-button>
    </div>

    <!-- 智能体列表 -->
    <el-table :data="agents" stripe v-loading="loading" class="admin-table" row-key="key">
      <el-table-column type="expand">
        <template #default="{ row }">
          <div class="agent-skills">
            <div class="agent-skills__title">
              {{ t('admin.skills.fileCount').replace('{count}', row.skills.length) }}
              <span v-if="row.isAuto" class="auto-hint">{{ t('admin.skills.autoLoad') }}</span>
            </div>
            <el-table :data="row.skills" size="small" class="sub-table" v-if="row.skills.length">
              <el-table-column prop="displayName" :label="t('admin.skills.fileName')" min-width="200" />
              <el-table-column prop="preview" :label="t('admin.skills.preview')" min-width="200" show-overflow-tooltip />
              <el-table-column prop="size" :label="t('admin.skills.size')" width="90">
                <template #default="{ row: s }">{{ formatSize(s.size) }}</template>
              </el-table-column>
              <el-table-column :label="t('admin.common.actions')" width="140">
                <template #default="{ row: s }">
                  <template v-if="!s._missing">
                    <el-button link type="primary" @click="openEdit(s)">{{ t('admin.common.edit') }}</el-button>
                    <el-popconfirm :title="t('admin.common.delete')" @confirm="handleDelete(s)">
                      <template #reference>
                        <el-button link type="danger">{{ t('admin.common.delete') }}</el-button>
                      </template>
                    </el-popconfirm>
                  </template>
                  <span v-else class="missing-hint">{{ t('admin.skills.missing') }}</span>
                </template>
              </el-table-column>
            </el-table>
            <div v-else class="sub-empty">{{ t('admin.skills.empty') }}</div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="name" :label="t('admin.skills.agent')" min-width="160" />
      <el-table-column :label="t('admin.skills.category')" width="120">
        <template #default="{ row }">
          <span class="cat-tag" :style="{ background: tagColor(row.category) }">{{ categoryLabel(row.category) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="key" :label="t('admin.skills.contextKey')" width="200" show-overflow-tooltip />
      <el-table-column prop="skillCount" :label="t('admin.skills.skillCount')" width="90" align="center" />
    </el-table>

    <!-- 编辑/新建弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? t('admin.skills.dialogs.edit') : t('admin.skills.dialogs.create')" width="680px" destroy-on-close>
      <el-form :model="form" label-width="80px">
        <el-form-item :label="t('admin.skills.category')" v-if="!isEdit">
          <el-select v-model="form.category" :placeholder="t('admin.skills.placeholders.category')" filterable allow-create style="width: 100%">
            <el-option v-for="c in allCategories" :key="c" :label="categoryLabel(c)" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('admin.skills.category')" v-else>
          <el-tag>{{ categoryLabel(form.category) }}</el-tag>
        </el-form-item>
        <el-form-item :label="t('admin.skills.path')" v-if="isEdit">
          <span class="path-text">{{ form.path }}</span>
        </el-form-item>
        <el-form-item :label="t('admin.skills.fileName')" v-if="!isEdit">
          <el-input v-model="form.filename" :placeholder="t('admin.skills.placeholders.filename')" />
        </el-form-item>
        <el-form-item :label="t('admin.skills.content')">
          <el-input v-model="form.content" type="textarea" :rows="16" :placeholder="t('admin.skills.placeholders.content')" class="skill-editor" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('admin.common.cancel') }}</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">{{ t('admin.common.save') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import http from '../../api/http'
import { useLocale } from '../../composables/useLocale'

const { t } = useLocale()

const loading = ref(false)
const files = ref([])
const contexts = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const form = ref({ category: '', filename: '', content: '' })
const editTarget = ref(null)

const categoryMap = {
  bazi: '八字命理', meihua: '梅花易数', liuyao: '六爻占卜', ziwei: '紫微斗数', fengshui: '风水堪舆',
}
const tagColorMap = { bazi: '#e74c3c', meihua: '#27ae60', liuyao: '#e67e22', ziwei: '#8e44ad', fengshui: '#16a34a' }
const categoryLabel = (c) => categoryMap[c] || c
const tagColor = (c) => tagColorMap[c] || '#909399'
const formatSize = (s) => s < 1024 ? s + ' B' : (s / 1024).toFixed(1) + ' KB'

const allCategories = computed(() => {
  const set = new Set(files.value.map(f => f.category))
  for (const k of Object.keys(categoryMap)) set.add(k)
  return [...set].sort()
})

const fileLookup = computed(() => {
  const map = {}
  for (const f of files.value) {
    map[f.category + '/' + f.path] = f
  }
  return map
})

const agents = computed(() => {
  return contexts.value.map(ctx => {
    const isAuto = !ctx.files || ctx.files.length === 0
    const boundFiles = isAuto
      ? files.value.filter(f => f.category === ctx.category).map(f => ({ ...f, displayName: f.filename || f.path }))
      : ctx.files.map(fname => {
          const entry = fileLookup.value[ctx.category + '/' + fname]
          if (!entry) return { name: fname, displayName: fname, preview: t('admin.skills.missing'), size: 0, path: fname, category: ctx.category, _missing: true }
          return { ...entry, displayName: entry.path }
        })
    return {
      key: ctx.key,
      name: ctx.name,
      category: ctx.category,
      isAuto,
      skillCount: boundFiles.length,
      skills: boundFiles,
    }
  })
})

const fetchData = async () => {
  loading.value = true
  try {
    const [filesRes, ctxRes] = await Promise.all([
      http.get('/skills'),
      http.get('/skills/contexts'),
    ])
    if (filesRes.code === 200) files.value = filesRes.data
    if (ctxRes.code === 200) contexts.value = ctxRes.data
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
    const res = await http.get(`/skills/${row.category}/${row.path}`)
    if (res.code === 200) {
      isEdit.value = true
      editTarget.value = { category: res.data.category, path: res.data.path }
      form.value = { category: res.data.category, path: res.data.path, content: res.data.content }
      dialogVisible.value = true
    }
  } catch {}
}

const handleSave = async () => {
  saving.value = true
  try {
    if (isEdit.value) {
      await http.put(`/skills/${editTarget.value.category}/${editTarget.value.path}`, { content: form.value.content })
      ElMessage.success(t('admin.skills.messages.saveSuccess'))
    } else {
      if (!form.value.category || !form.value.filename) {
        return ElMessage.warning(t('admin.skills.messages.fillRequired'))
      }
      const safeName = form.value.filename.endsWith('.md') ? form.value.filename : form.value.filename + '.md'
      await http.post('/skills', {
        category: form.value.category,
        filename: safeName,
        content: form.value.content,
      })
      ElMessage.success(t('admin.skills.messages.createSuccess'))
    }
    dialogVisible.value = false
    fetchData()
  } catch (e) {
    ElMessage.error(e.response?.data?.msg || t('admin.common.failed'))
  } finally {
    saving.value = false
  }
}

const handleDelete = async (row) => {
  try {
    await http.delete(`/skills/${row.category}/${row.path}`)
    ElMessage.success(t('admin.skills.messages.deleteSuccess'))
    fetchData()
  } catch (e) {
    ElMessage.error(t('admin.skills.messages.deleteFailed'))
  }
}

onMounted(fetchData)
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
  .path-text {
    color: var(--text-muted);
    font-size: 13px;
  }
  .agent-skills {
    padding: 8px 20px 12px;
    &__title {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }
  .auto-hint {
    font-weight: 400;
    font-size: 12px;
    color: #16a34a;
  }
  .sub-table {
    :deep(.el-table__inner-wrapper) {
      &::before { display: none; }
    }
  }
  .sub-empty {
    padding: 16px 0;
    color: #ccc;
    font-size: 13px;
  }
  .missing-hint {
    color: #dc2626;
    font-size: 12px;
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
