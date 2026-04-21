<template>
  <div class="api-list container">
    <div class="page-header">
      <h1>免费接口</h1>
      <p>精选实用接口，免费开放使用</p>
    </div>
    <div class="waterfall">
      <div v-for="a in apis" :key="a.id" class="waterfall-item" @click="router.push(`/api/${a.id}`)">
        <div class="card-header-bar">
          <div class="badges">
            <span class="tag method">{{ a.method }}</span>
            <span class="tag active" v-if="a.is_active">
              <span class="dot"></span>在线
            </span>
          </div>
          <span class="rate-limit">{{ a.rate_limit }}次/天</span>
        </div>
        <div class="card-body">
          <h3>{{ a.name }}</h3>
          <p>{{ a.description }}</p>
        </div>
      </div>
    </div>
    <div class="load-more">
      <button @click="loadMore" :disabled="loading || !hasMore">
        {{ loading ? '加载中...' : hasMore ? '加载更多' : '没有更多了' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getApis } from '../../api'

const router = useRouter()
const apis = ref([])
const page = ref(1)
const loading = ref(false)
const hasMore = ref(true)

async function fetchApis() {
  loading.value = true
  try {
    const res = await getApis({ page: page.value, pageSize: 12 })
    if (res.code === 200) {
      apis.value.push(...res.data.list)
      hasMore.value = apis.value.length < res.data.total
    }
  } finally { loading.value = false }
}

function loadMore() { page.value++; fetchApis() }
onMounted(fetchApis)
</script>

<style scoped>
.card-header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 0;
}
.badges { display: flex; gap: 8px; align-items: center; }
.tag.method {
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
  color: #2563eb;
  font-weight: 600;
  font-family: 'Courier New', monospace;
}
.tag.active {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  color: #16a34a;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dot {
  width: 6px; height: 6px;
  background: #16a34a;
  border-radius: 50%;
  animation: pulse 2s infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
.rate-limit {
  font-size: 12px;
  color: var(--text-muted);
  background: #f1f5f9;
  padding: 3px 10px;
  border-radius: 12px;
}
</style>
