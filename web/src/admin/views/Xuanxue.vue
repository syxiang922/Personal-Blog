<template>
  <div>
    <h2 class="page-title">{{ pageTitle }}</h2>
    <div class="admin-card chat-container">
      <div class="chat-messages" ref="chatMessages">
        <div v-if="messages.length === 0" class="chat-empty">
          <div class="empty-icon">🔮</div>
          <div class="empty-text">输入问题开始对话</div>
          <div class="empty-hint">系统会自动携带排盘信息作为上下文</div>
        </div>
        <div v-for="(msg, idx) in messages" :key="idx" :class="['chat-msg', msg.role === 'user' ? 'msg-user' : 'msg-assistant']">
          <div class="msg-avatar">{{ msg.role === 'user' ? '👤' : '🔮' }}</div>
          <div class="msg-bubble">
            <div v-if="msg.loading" class="msg-loading">
              <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            </div>
            <div v-else class="msg-content" v-html="renderMd(msg.content)"></div>
          </div>
        </div>
      </div>
      <div class="chat-input-area">
        <el-input
          v-model="inputText"
          type="textarea"
          :rows="2"
          :placeholder="placeholder"
          @keydown.enter.meta="sendMsg"
          @keydown.enter.ctrl="sendMsg"
          resize="none"
          class="chat-input"
        />
        <el-button type="primary" :loading="sending" @click="sendMsg" class="send-btn">
          发送
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getAiApiKeys } from '../../api'

const route = useRoute()

const pageTitle = computed(() => {
  const map = {
    '/admin/bazi': '八字解析',
    '/admin/meihua': '梅花解析',
    '/admin/liuyao': '六爻解析',
    '/admin/ziwei': '紫微解析',
  }
  return map[route.path] || '玄学世界'
})

const placeholder = computed(() => {
  const map = {
    '/admin/bazi': '输入八字相关问题，如：帮我解读一下这个八字...',
    '/admin/meihua': '输入梅花易数相关问题...',
    '/admin/liuyao': '输入六爻占卜相关问题...',
    '/admin/ziwei': '输入紫微斗数相关问题...',
  }
  return map[route.path] || '输入您的问题...'
})

const typeKey = computed(() => {
  const map = {
    '/admin/bazi': 'bazi',
    '/admin/meihua': 'meihua',
    '/admin/liuyao': 'liuyao',
    '/admin/ziwei': 'ziwei',
  }
  return map[route.path] || 'bazi'
})

const messages = ref([])
const inputText = ref('')
const sending = ref(false)
const chatMessages = ref(null)
const externalApiKey = ref('')
const XUANXUE_MODEL = 'deepseek-v4-flash'
const XUANXUE_API_KEY_NAME = '玄学世界'

const renderMd = (text) => {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
    .replace(/\n/g, '<br>')
}

const scrollToBottom = async () => {
  await nextTick()
  if (chatMessages.value) {
    chatMessages.value.scrollTop = chatMessages.value.scrollHeight
  }
}

const loadExternalApiKey = async () => {
  try {
    const res = await getAiApiKeys()
    if (res.code !== 200) return
    const matched = (res.data || []).find(item =>
      item.name === XUANXUE_API_KEY_NAME &&
      item.is_active &&
      item.plain_key_available &&
      item.plain_key &&
      (!item.allowed_models || !item.allowed_models.length || item.allowed_models.includes(XUANXUE_MODEL))
    )
    externalApiKey.value = matched?.plain_key || ''
  } catch {}
}

const sendMsg = async () => {
  const text = inputText.value.trim()
  if (!text || sending.value) return
  if (!externalApiKey.value) {
    ElMessage.error(`未找到名为“${XUANXUE_API_KEY_NAME}”且允许 ${XUANXUE_MODEL} 的启用对外 API 密钥`)
    return
  }
  messages.value.push({ role: 'user', content: text })
  inputText.value = ''
  scrollToBottom()
  sending.value = true

  const assistantMsg = { role: 'assistant', content: '', loading: true }
  messages.value.push(assistantMsg)
  scrollToBottom()

  try {
    const res = await fetch('/api/ai/external/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': externalApiKey.value,
      },
      body: JSON.stringify({
        model: XUANXUE_MODEL,
        messages: messages.value.filter(m => !m.loading).map(m => ({ role: m.role, content: m.content })),
        context_type: typeKey.value,
        stream: true,
      }),
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({ msg: `请求失败: ${res.status}` }))
      throw new Error(errData.msg || `请求失败: ${res.status}`)
    }

    const contentType = res.headers.get('content-type') || ''
    let fullContent = ''

    if (contentType.includes('text/event-stream') || res.body) {
      const decoder = new TextDecoder()
      let buffer = ''
      for await (const chunk of res.body) {
        const text = decoder.decode(chunk, { stream: true })
        buffer += text
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue
          const data = trimmed.slice(5).trim()
          if (data === '[DONE]') continue
          try {
            const json = JSON.parse(data)
            const delta = json.choices?.[0]?.delta?.content
            if (delta) {
              fullContent += delta
              assistantMsg.content = fullContent
              assistantMsg.loading = false
              scrollToBottom()
            }
          } catch {}
        }
      }
      if (buffer.trim()) {
        const trimmed = buffer.trim()
        if (trimmed.startsWith('data:')) {
          const data = trimmed.slice(5).trim()
          if (data !== '[DONE]') {
            try {
              const json = JSON.parse(data)
              const delta = json.choices?.[0]?.delta?.content
              if (delta) { fullContent += delta; assistantMsg.content = fullContent }
            } catch {}
          }
        }
      }
    } else {
      const data = await res.json()
      let content = ''
      if (data.data) {
        content = data.data
      } else if (data.choices?.[0]?.message?.content) {
        content = data.choices[0].message.content
      } else if (data.content?.[0]?.text) {
        content = data.content[0].text
      } else if (typeof data === 'string') {
        content = data
      } else {
        content = JSON.stringify(data, null, 2)
      }
      fullContent = content
      assistantMsg.content = fullContent
    }

    if (!assistantMsg.content && !fullContent) {
      assistantMsg.content = 'AI 未返回内容，请稍后重试。'
    }
  } catch (e) {
    assistantMsg.content = `请求出错: ${e.message}`
  } finally {
    assistantMsg.loading = false
    sending.value = false
    scrollToBottom()
  }
}

onMounted(loadExternalApiKey)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.chat-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 180px);
  min-height: 400px;
  padding: 0;
  overflow: hidden;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.chat-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-muted);
}
.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}
.empty-text {
  font-size: 16px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}
.empty-hint {
  font-size: 13px;
  color: var(--text-muted);
}

.chat-msg {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  animation: fadeInUp 0.3s ease;
}
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.msg-user {
  flex-direction: row-reverse;
}
.msg-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
  background: #f3f4f6;
}
.msg-user .msg-avatar {
  background: linear-gradient(135deg, #6366f1, #818cf8);
}

.msg-bubble {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.7;
}
.msg-user .msg-bubble {
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: #fff;
  border-bottom-right-radius: 4px;
}
.msg-assistant .msg-bubble {
  background: #f3f4f6;
  color: var(--text);
  border-bottom-left-radius: 4px;
}

.msg-content {
  :deep(h2) { font-size: 16px; font-weight: 700; margin: 12px 0 8px; }
  :deep(h3) { font-size: 15px; font-weight: 600; margin: 10px 0 6px; }
  :deep(h4) { font-size: 14px; font-weight: 600; margin: 8px 0 4px; }
  :deep(li) { margin-left: 18px; margin-bottom: 2px; }
  :deep(code) { background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px; font-size: 13px; }
  :deep(strong) { font-weight: 600; }
}

.msg-loading {
  display: flex;
  gap: 6px;
  padding: 4px 0;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--primary-light);
  animation: bounce 1.4s infinite both;
}
.dot:nth-child(2) { animation-delay: 0.16s; }
.dot:nth-child(3) { animation-delay: 0.32s; }
@keyframes bounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-8px); }
}

.chat-input-area {
  display: flex;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid var(--border);
  background: #fff;
  align-items: flex-end;
}
.chat-input {
  flex: 1;
  :deep(.el-textarea__inner) {
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 14px;
  }
}
.send-btn {
  height: 56px;
  border-radius: 10px;
  padding: 0 24px;
  font-weight: 600;
}

@media (max-width: 640px) {
  .chat-container { height: calc(100vh - 160px); }
  .msg-bubble { max-width: 85%; }
  .chat-input-area { padding: 12px 16px; }
}
</style>
