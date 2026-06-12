<template>
  <div class="mobile-history-page">
    <header class="mobile-history-topbar">
      <button type="button" class="mobile-history-topbar__back" @click="router.push('/admin/bazi')">‹</button>
      <span>历史排盘</span>
      <div class="mobile-history-topbar__spacer"></div>
    </header>

    <section class="mobile-history-panel">
      <div class="mobile-history-panel-head">
        <strong>历史记录</strong>
        <span>{{ historyList.length }} 条</span>
      </div>

      <div v-if="historyList.length" class="mobile-history-list">
        <button
          v-for="item in historyList"
          :key="item.id"
          type="button"
          class="mobile-history-item"
          @click="openHistory(item)"
        >
          <div class="mobile-history-avatar">{{ (item.name || '命').slice(0, 1) }}</div>
          <div class="mobile-history-info">
            <strong>{{ item.name || '未命名命盘' }}</strong>
            <span>{{ item.birthDate || '-' }} · {{ item.gender || '-' }}</span>
            <p>{{ item.bazi || '-' }}</p>
          </div>
          <em>{{ item.messageCount || 0 }} 条</em>
        </button>
      </div>

      <div v-else class="mobile-history-empty">
        <strong>还没有历史排盘</strong>
        <span>先去新建命盘，后续会自动出现在这里。</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getBaziHistory } from '../../api'

const router = useRouter()
const historyList = ref([])

const loadHistory = async () => {
  try {
    const res = await getBaziHistory({ page: 1, pageSize: 50 })
    if (res.code === 200) {
      historyList.value = (res.data?.list || []).map(item => ({
        ...item,
        bazi: item.bazi || `${item.year?.gan || ''}${item.year?.zhi || ''} ${item.month?.gan || ''}${item.month?.zhi || ''} ${item.day?.gan || ''}${item.day?.zhi || ''} ${item.hour?.gan || ''}${item.hour?.zhi || ''}`.trim(),
      }))
    }
  } catch (error) {
    ElMessage.error(error.message || '加载历史排盘失败')
  }
}

const openHistory = (item) => {
  router.push({ path: '/admin/bazi', query: { historyId: String(item.id) } })
}

onMounted(loadHistory)
</script>

<style scoped>
.mobile-history-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: calc(100dvh - 32px);
  color: #1c1917;
}

.mobile-history-topbar {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  height: 48px;
}

.mobile-history-topbar span {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1c1917;
}

.mobile-history-topbar__back,
.mobile-history-topbar__spacer {
  width: 40px;
  height: 40px;
}

.mobile-history-topbar__back {
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #78716c;
  font-size: 28px;
  line-height: 1;
}

.mobile-history-panel {
  padding: 14px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
}

.mobile-history-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.mobile-history-panel-head strong {
  color: #1c1917;
  font-size: 16px;
}

.mobile-history-panel-head span {
  color: #a8a29e;
  font-size: 12px;
}

.mobile-history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mobile-history-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid #f0e6d6;
  background: #fffbf5;
  text-align: left;
  transition: all 0.2s ease;
}

.mobile-history-item:active {
  transform: scale(0.98);
  background: #fef3e2;
}

.mobile-history-avatar {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
  font-size: 16px;
  font-weight: 700;
  flex-shrink: 0;
}

.mobile-history-info {
  flex: 1;
  min-width: 0;
}

.mobile-history-info strong {
  display: block;
  color: #1c1917;
  font-size: 14px;
}

.mobile-history-info span {
  display: block;
  margin-top: 4px;
  color: #a8a29e;
  font-size: 12px;
}

.mobile-history-info p {
  margin: 8px 0 0;
  color: #b45309;
  font-size: 13px;
  line-height: 1.5;
}

.mobile-history-item em {
  flex-shrink: 0;
  margin-top: 2px;
  font-style: normal;
  color: #a8a29e;
  font-size: 11px;
}

.mobile-history-empty {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 28px 16px;
  border-radius: 14px;
  border: 1px dashed #e0d5c5;
  background: #fffbf5;
  text-align: center;
}

.mobile-history-empty strong {
  color: #1c1917;
  font-size: 15px;
}

.mobile-history-empty span {
  color: #78716c;
  font-size: 12px;
  line-height: 1.6;
}
</style>
