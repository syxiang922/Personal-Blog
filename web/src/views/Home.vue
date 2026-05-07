<template>
  <div class="home-page">
    <!-- Hero -->
    <section class="hero">
      <div class="container">
        <h1 class="hero-title">酸奶真君的神秘小站</h1>
        <p class="hero-subtitle">探索技术的无限可能，记录成长的每一步</p>
        <div class="hero-stats">
          <div class="stat-item">
            <span class="stat-num">{{ total }}</span>
            <span class="stat-label">篇文章</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-num">1</span>
            <span class="stat-label">个接口</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 文章列表 -->
    <section class="container">
      <div class="section-header">
        <h2>最新文章</h2>
      </div>
      <div class="waterfall">
        <div v-for="a in articles" :key="a.id" class="waterfall-item" @click="router.push(`/article/${a.id}`)">
          <img v-if="a.cover" :src="a.cover" class="card-cover" />
          <div v-else class="card-cover-placeholder">
            <span>{{ a.title?.charAt(0) }}</span>
          </div>
          <div class="card-body">
            <div class="card-tags" v-if="a.category">
              <span class="tag">{{ a.category }}</span>
            </div>
            <h3>{{ a.title }}</h3>
            <p>{{ a.summary }}</p>
            <div class="card-meta">
              <span>{{ a.createdAt?.slice(0, 10) }}</span>
              <span>{{ a.view_count || 0 }} 次浏览</span>
            </div>
          </div>
        </div>
      </div>
      <div class="load-more">
        <button @click="loadMore" :disabled="loading || !hasMore">
          {{ loading ? '加载中...' : hasMore ? '加载更多' : '没有更多了' }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getArticles } from '../api'

const router = useRouter()
const articles = ref([])
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const hasMore = ref(true)

async function fetchArticles() {
  loading.value = true
  try {
    const res = await getArticles({ page: page.value, pageSize: 12 })
    if (res.code === 200) {
      articles.value.push(...res.data.list)
      total.value = res.data.total
      hasMore.value = articles.value.length < res.data.total
    }
  } finally { loading.value = false }
}

function loadMore() { page.value++; fetchArticles() }
onMounted(fetchArticles)
</script>

<style scoped>
.hero {
  background: var(--primary-bg);
  padding: 80px 0 70px;
  text-align: center;
  position: relative;
  overflow: hidden;
}
.hero::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
}
.hero-title {
  font-size: 42px;
  font-weight: 800;
  color: #fff;
  margin-bottom: 16px;
  position: relative;
  text-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
.hero-subtitle {
  font-size: 18px;
  color: rgba(255,255,255,0.9);
  margin-bottom: 32px;
  position: relative;
}
.hero-stats {
  display: inline-flex;
  align-items: center;
  gap: 32px;
  background: rgba(255,255,255,0.15);
  backdrop-filter: blur(10px);
  padding: 16px 40px;
  border-radius: var(--radius);
  position: relative;
  border: 1px solid rgba(255,255,255,0.2);
}
.stat-item { text-align: center; }
.stat-num { display: block; font-size: 28px; font-weight: 700; color: #fff; }
.stat-label { font-size: 14px; color: rgba(255,255,255,0.85); }
.stat-divider { width: 1px; height: 36px; background: rgba(255,255,255,0.25); }

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 48px 0 28px;
}
.section-header h2 {
  font-size: 22px;
  font-weight: 700;
  color: var(--text);
  position: relative;
  padding-left: 16px;
}
.section-header h2::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 4px;
  width: 4px;
  background: var(--primary-bg);
  border-radius: 2px;
}

.card-cover-placeholder {
  width: 100%;
  height: 200px;
  background: var(--primary-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  font-weight: 700;
  color: rgba(255,255,255,0.6);
}
.card-tags { margin-bottom: 10px; }

@media (max-width: 640px) {
  .hero { padding: 48px 0 40px; }
  .hero-title { font-size: 26px; }
  .hero-subtitle { font-size: 15px; margin-bottom: 24px; }
  .hero-stats {
    flex-direction: column;
    gap: 16px;
    padding: 16px 24px;
  }
  .stat-divider { width: 60px; height: 1px; }
  .stat-num { font-size: 22px; }
  .section-header { margin: 32px 0 20px; }
  .card-cover-placeholder { height: 160px; font-size: 36px; }
}

@media (max-width: 375px) {
  .hero-title { font-size: 22px; }
}
</style>
