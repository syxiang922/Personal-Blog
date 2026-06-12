<template>
  <div class="academy-page container">
    <div class="page-header page-header--left">
      <h1>{{ t('academy.title') }}</h1>
      <p>{{ t('academy.subtitle') }}</p>
    </div>

    <div class="academy-toolbar">
      <el-input v-model="keyword" :placeholder="t('academy.search')" clearable @keyup.enter="loadData" @clear="loadData" />
      <el-button type="primary" @click="loadData">{{ t('admin.common.search') }}</el-button>
    </div>

    <div class="academy-grid" v-loading="loading">
      <router-link v-for="article in articles" :key="article.id" :to="`/academy/${article.id}`" class="academy-card">
        <span v-if="article.category" class="tag">{{ article.category }}</span>
        <h2>{{ article.title }}</h2>
        <p>{{ article.description || article.summary || t('academy.emptyExcerpt') }}</p>
        <div class="academy-card__meta">
          <span>{{ article.createdAt?.slice(0, 10) || '-' }}</span>
          <span>{{ article.view_count || 0 }}</span>
        </div>
      </router-link>
    </div>

    <el-empty v-if="!loading && articles.length === 0" :description="t('academy.empty')" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { getArticles } from '../api'
import { useLocale } from '../composables/useLocale'

const { t } = useLocale()
const loading = ref(false)
const articles = ref([])
const keyword = ref('')

const loadData = async () => {
  loading.value = true
  try {
    const res = await getArticles({ pageSize: 24, keyword: keyword.value })
    if (res.code === 200) {
      articles.value = res.data.list || []
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.page-header--left {
  text-align: left;
  padding-top: 8px;
}

.academy-toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.academy-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.academy-card {
  padding: 24px;
  border-radius: 24px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.academy-card h2 {
  margin: 14px 0 10px;
  color: var(--text);
  font-size: 22px;
  line-height: 1.35;
}

.academy-card p {
  color: var(--text-secondary);
  line-height: 1.8;
}

.academy-card__meta {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  color: var(--text-muted);
  font-size: 12px;
}

@media (max-width: 900px) {
  .academy-grid {
    grid-template-columns: 1fr;
  }

  .academy-toolbar {
    flex-direction: column;
  }
}
</style>
