<template>
  <div class="article-detail container">
    <div class="article-card" v-if="article">
      <h1 class="article-title">{{ article.title }}</h1>
      <div class="article-meta">
        <span v-if="article.category" class="tag">{{ article.category }}</span>
        <span>{{ article.createdAt?.slice(0, 10) }}</span>
        <span>{{ article.view_count || 0 }} 次浏览</span>
      </div>
      <div class="article-content" v-html="article.content"></div>
    </div>
    <CommentSection v-if="article" :targetId="article.id" targetType="article" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getArticle } from '../../api'
import CommentSection from '../../components/CommentSection.vue'

const route = useRoute()
const article = ref(null)

onMounted(async () => {
  const res = await getArticle(route.params.id)
  if (res.code === 200) article.value = res.data
})
</script>

<style scoped>
.article-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 48px;
  box-shadow: var(--shadow);
  margin-bottom: 24px;
  border: 1px solid var(--border);
}
.article-title {
  font-size: 32px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 20px;
  line-height: 1.4;
}
.article-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--text-muted);
  font-size: 13px;
  margin-bottom: 36px;
  padding-bottom: 28px;
  border-bottom: 2px solid #f1f5f9;
}
.article-content {
  font-size: 15px;
  line-height: 1.9;
  color: var(--text);
}
.article-content :deep(img) {
  max-width: 100%;
  border-radius: var(--radius-sm);
  margin: 20px 0;
}
.article-content :deep(pre) {
  background: #0f172a;
  color: #e2e8f0;
  padding: 20px;
  border-radius: var(--radius-sm);
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.6;
  margin: 16px 0;
}
.article-content :deep(h1),
.article-content :deep(h2),
.article-content :deep(h3) {
  margin: 28px 0 14px;
  color: var(--text);
  font-weight: 600;
}
.article-content :deep(p) { margin-bottom: 14px; }
.article-content :deep(blockquote) {
  border-left: 4px solid var(--primary);
  padding: 12px 20px;
  background: #f8fafc;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  margin: 16px 0;
  color: var(--text-secondary);
}

@media (max-width: 640px) {
  .article-card { padding: 24px 20px; }
  .article-title { font-size: 22px; margin-bottom: 16px; }
  .article-meta { gap: 10px; flex-wrap: wrap; font-size: 12px; margin-bottom: 24px; padding-bottom: 20px; }
  .article-content { font-size: 14px; }
  .article-content :deep(pre) { padding: 14px; font-size: 12px; }
  .article-content :deep(blockquote) { padding: 10px 14px; }
  .article-content :deep(h1),
  .article-content :deep(h2),
  .article-content :deep(h3) { margin: 20px 0 10px; }
  .article-content :deep(img) { margin: 16px 0; }
}
</style>
