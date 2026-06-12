<template>
  <div class="comment-section">
    <h3 class="section-title">💬 评论 ({{ total }})</h3>
    <div class="comment-form" v-if="user">
      <div class="form-user">
        <el-avatar :size="36" class="form-avatar">{{ user.nickname?.charAt(0) }}</el-avatar>
        <span class="form-name">{{ user.nickname }}</span>
      </div>
      <el-input v-model="content" type="textarea" :rows="3" placeholder="写下你的评论..." class="comment-input" />
      <div class="form-actions">
        <el-button type="primary" @click="submitComment" :loading="loading" class="submit-btn">发表评论</el-button>
      </div>
    </div>
    <div v-else class="login-tip">
      <span>💡 <router-link to="/login">登录</router-link> 后可以评论</span>
    </div>
    <div class="comment-list">
      <div v-for="c in comments" :key="c.id" class="comment-item">
        <div class="comment-header">
          <el-avatar :size="36" :src="c.user?.avatar || undefined" class="comment-avatar">
            {{ c.user?.nickname?.charAt(0) }}
          </el-avatar>
          <div class="comment-info">
            <span class="comment-author">{{ c.user?.nickname }}</span>
            <span class="comment-time">{{ formatTime(c.createdAt) }}</span>
          </div>
        </div>
        <div class="comment-content">{{ c.content }}</div>
        <div v-if="c.replies?.length" class="replies">
          <div v-for="r in c.replies" :key="r.id" class="reply-item">
            <el-avatar :size="24" :src="r.user?.avatar || undefined" class="reply-avatar">
              {{ r.user?.nickname?.charAt(0) }}
            </el-avatar>
            <span class="reply-author">{{ r.user?.nickname }}</span>
            <span class="reply-text">{{ r.content }}</span>
            <span class="comment-time">{{ formatTime(r.createdAt) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getComments, createComment } from '../api'
import { useUserStore } from '../stores/user'
import { storeToRefs } from 'pinia'

const props = defineProps({ targetId: Number, targetType: String })
const emit = defineEmits(['refresh'])

const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const comments = ref([])
const total = ref(0)
const content = ref('')
const loading = ref(false)

async function fetchComments() {
  const res = await getComments({ target_id: props.targetId, target_type: props.targetType, pageSize: 50 })
  if (res.code === 200) {
    const list = res.data.list
    const map = {}
    const roots = []
    list.forEach(c => {
      map[c.id] = { ...c.toJSON?.() || c, replies: [] }
    })
    Object.values(map).forEach(c => {
      if (c.parent_id && map[c.parent_id]) map[c.parent_id].replies.push(c)
      else roots.push(c)
    })
    comments.value = roots
    total.value = res.data.total
  }
}

async function submitComment() {
  if (!content.value.trim()) return
  loading.value = true
  try {
    await createComment({ target_id: props.targetId, target_type: props.targetType, content: content.value })
    content.value = ''
    await fetchComments()
    emit('refresh')
  } finally { loading.value = false }
}

function formatTime(t) {
  if (!t) return ''
  return new Date(t).toLocaleDateString('zh-CN')
}

onMounted(fetchComments)
</script>

<style scoped>
.comment-section {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 32px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}
.section-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 24px;
  color: var(--text);
}
.comment-form {
  background: #f8fafc;
  border-radius: var(--radius);
  padding: 24px;
  margin-bottom: 28px;
  border: 1px solid var(--border);
}
.form-user {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.form-avatar {
  background: var(--primary-bg) !important;
  color: #fff !important;
  font-weight: 600;
}
.form-name { font-weight: 500; font-size: 14px; }
.comment-input { margin-bottom: 16px; }
.form-actions { display: flex; justify-content: flex-end; }
.submit-btn {
  background: var(--primary-bg) !important;
  border: none !important;
  border-radius: var(--radius-sm) !important;
  box-shadow: 0 2px 8px rgba(99,102,241,0.3);
}
.login-tip {
  padding: 24px;
  background: #f8fafc;
  border-radius: var(--radius);
  margin-bottom: 24px;
  font-size: 14px;
  color: var(--text-secondary);
  text-align: center;
  border: 1px dashed var(--border);
}
.comment-item {
  padding: 24px 0;
  border-bottom: 1px solid #f1f5f9;
}
.comment-item:last-child { border-bottom: none; }
.comment-header {
  display: flex;
  align-items: center;
  gap: 12px;
}
.comment-avatar {
  background: var(--primary-bg) !important;
  color: #fff !important;
  font-weight: 600;
  flex-shrink: 0;
}
.comment-info { display: flex; flex-direction: column; }
.comment-author { font-size: 14px; font-weight: 600; color: var(--text); }
.comment-time { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
.comment-content {
  margin-top: 12px;
  font-size: 14px;
  padding-left: 48px;
  line-height: 1.7;
  color: var(--text);
}
.replies {
  margin-top: 16px;
  margin-left: 48px;
  padding: 16px;
  background: #f8fafc;
  border-radius: var(--radius-sm);
  border: 1px solid #f1f5f9;
}
.reply-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  padding: 8px 0;
}
.reply-avatar {
  background: var(--accent) !important;
  color: #fff !important;
  font-weight: 600;
  flex-shrink: 0;
}
.reply-author { color: var(--primary); font-weight: 600; white-space: nowrap; }
.reply-text { color: var(--text); flex: 1; }

@media (max-width: 640px) {
  .comment-section { padding: 20px 16px; }
  .comment-form { padding: 16px; }
  .comment-content { padding-left: 0; margin-top: 8px; }
  .replies { margin-left: 16px; padding: 12px; }
  .reply-item { flex-wrap: wrap; gap: 4px; }
  .reply-text { flex-basis: 100%; padding-left: 32px; }
}
</style>
