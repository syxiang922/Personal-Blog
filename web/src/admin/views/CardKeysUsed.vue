<template>
  <div>
    <h2 class="page-title">已使用卡密</h2>
    <div class="admin-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="code" label="卡密" min-width="180">
          <template #default="{ row }">
            <code class="code-text">{{ row.code }}</code>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="额度" width="100">
          <template #default="{ row }">
            <el-tag :type="row.amount >= 99999 ? 'danger' : 'primary'" size="small">
              {{ row.amount >= 99999 ? '无限' : row.amount }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="使用者" width="140">
          <template #default="{ row }">
            <span v-if="row.user">{{ row.user.nickname || row.user.username }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="使用时间" width="180">
          <template #default="{ row }">{{ formatDate(row.used_at) }}</template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="loadData" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getCardKeysUsed } from '../../api'

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 20
const total = ref(0)

const loadData = async () => {
  loading.value = true
  try {
    const res = await getCardKeysUsed({ page: page.value, pageSize })
    if (res.code === 200) {
      list.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const formatDate = (d) => {
  if (!d) return '-'
  return new Date(d).toLocaleString('zh-CN')
}

onMounted(loadData)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.code-text {
  font-family: 'Courier New', monospace;
  font-size: 13px;
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 4px;
  letter-spacing: 1px;
}
.text-muted {
  color: #94a3b8;
}
</style>