<template>
  <div class="xuanxue-page">
    <section class="mobile-chat-shell">
      <div class="mobile-chat-hero">
        <span class="mobile-chat-eyebrow">玄学对话</span>
        <h1>{{ toolMeta.title }}</h1>
        <p>{{ toolMeta.description }}</p>
      </div>
      <div class="mobile-chat-prompts">
        <button
          v-for="prompt in quickPrompts"
          :key="prompt"
          type="button"
          class="mobile-chat-prompt"
          @click="applyQuickPrompt(prompt)"
        >
          {{ prompt }}
        </button>
      </div>
    </section>

    <h2 class="page-title">{{ pageTitle }}</h2>

    <div class="admin-card chat-container">
      <div class="chat-messages" ref="chatMessages">
        <div v-if="messages.length === 0" class="chat-empty">
          <div class="empty-icon">星</div>
          <div class="empty-text">输入问题开始对话</div>
          <div class="empty-hint">把背景说完整一些，系统会结合当前工具类型持续回答。</div>
        </div>

        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          :class="['chat-msg', msg.role === 'user' ? 'msg-user' : 'msg-assistant']"
        >
          <div class="msg-avatar">{{ msg.role === 'user' ? '问' : '玄' }}</div>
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

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'
import { showQuotaDialog as openQuotaShopDialog } from '../../utils/quotaDialog'
import { calculateLiuyao, calculateMeihua } from '../../api'

const CARD_SHOP_URL = 'https://www.kufaka.com/shop/U94VUKO5'

const showQuotaDialog = (msg) => {
  ElMessageBox.alert(
    `<p style="margin:0 0 12px;font-size:15px;color:#1e293b">${msg || '您的额度已用完。'}</p>
     <p style="margin:0 0 8px;font-size:14px;color:#64748b">如需继续使用，请前往购买兑换卡密。</p>
     <a href="${CARD_SHOP_URL}" target="_blank" rel="noopener"
        style="display:inline-block;padding:10px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-top:4px">
       前往购买卡密
     </a>`,
    '额度不足',
    { dangerouslyUseHTMLString: true, confirmButtonText: '我知道了' }
  )
}

const route = useRoute()

const pageTitle = computed(() => {
  const map = {
    '/admin/bazi': '八字解析',
    '/admin/meihua': '梅花解析',
    '/admin/liuyao': '六爻解析',
    '/admin/ziwei': '紫微解析',
  }
  return map[route.path] || '玄学工具'
})

const toolMeta = computed(() => {
  const map = {
    '/admin/meihua': {
      title: '梅花问事',
      description: '适合快速起意判断，把问题说清楚，直接进入结果导向的对话。',
    },
    '/admin/liuyao': {
      title: '六爻占断',
      description: '围绕一件事持续追问，重点看应期、转机和事情的最终落点。',
    },
    '/admin/bazi': {
      title: '八字追问',
      description: '基于固定命盘继续深聊，适合补问财运、感情、事业和流年变化。',
    },
    '/admin/ziwei': {
      title: '紫微问盘',
      description: '围绕宫位与主星持续提问，更适合看性格结构与人生主题。',
    },
  }
  return map[route.path] || {
    title: '玄学工具',
    description: '选择一个方向开始提问，把背景说完整，回答会更稳定。',
  }
})

const placeholder = computed(() => {
  const map = {
    '/admin/bazi': '输入八字相关问题，如：帮我看一下未来两年的财运重点',
    '/admin/meihua': '输入梅花易数相关问题...',
    '/admin/liuyao': '输入六爻占卜相关问题...',
    '/admin/ziwei': '输入紫微斗数相关问题...',
  }
  return map[route.path] || '输入您的问题...'
})

const quickPrompts = computed(() => {
  const map = {
    '/admin/meihua': ['这件事会顺利吗', '什么时候会有结果', '对方现在怎么想'],
    '/admin/liuyao': ['这次合作能成吗', '最近适合换工作吗', '这段关系后面怎么走'],
    '/admin/bazi': ['未来两年财运重点', '感情里要注意什么', '适合往哪个方向发展'],
    '/admin/ziwei': ['命宫重点怎么看', '事业宫给了什么信号', '接下来运势侧重点是什么'],
  }
  return map[route.path] || ['帮我看一下整体情况']
})

const typeKey = computed(() => {
  const map = {
    '/admin/bazi': 'bazi_interpretation',
    '/admin/meihua': 'meihua',
    '/admin/liuyao': 'liuyao',
    '/admin/ziwei': 'ziwei',
  }
  return map[route.path] || 'bazi_interpretation'
})

const messages = ref([])
const inputText = ref('')
const sending = ref(false)
const chatMessages = ref(null)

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

const applyQuickPrompt = (prompt) => {
  inputText.value = prompt
}

const isFormalDivinationRoute = computed(() => route.path === '/admin/meihua' || route.path === '/admin/liuyao')

const runFormalDivination = async (text) => {
  const api = route.path === '/admin/meihua' ? calculateMeihua : calculateLiuyao
  const res = await api({ question: text })
  if (res.code !== 200) throw new Error(res.msg || '起卦失败')
  return res.data?.analysis || ''
}

const sendMsg = async () => {
  const text = inputText.value.trim()
  if (!text || sending.value) return

  const token = localStorage.getItem('token')
  if (!token) {
    ElMessage.error('登录状态已失效，请重新登录后再试')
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
    if (isFormalDivinationRoute.value && messages.value.filter(item => item.role === 'user').length === 1) {
      assistantMsg.content = await runFormalDivination(text)
      assistantMsg.loading = false
      return
    }

    const res = await fetch('/api/ai/external/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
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
      const extractDelta = json => {
        if (json.choices?.[0]?.delta?.content) return json.choices[0].delta.content
        if (json.type === 'content_block_delta' && json.delta?.text) return json.delta.text
        return ''
      }
      for await (const chunk of res.body) {
        const textChunk = decoder.decode(chunk, { stream: true })
        buffer += textChunk
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue
          const data = trimmed.slice(5).trim()
          if (data === '[DONE]') continue
          try {
            const json = JSON.parse(data)
            const delta = extractDelta(json)
            if (delta) {
              fullContent += delta
              assistantMsg.content = fullContent
              assistantMsg.loading = false
              scrollToBottom()
            }
          } catch {}
        }
      }

      if (buffer.trim().startsWith('data:')) {
        const data = buffer.trim().slice(5).trim()
        if (data !== '[DONE]') {
          try {
            const json = JSON.parse(data)
            const delta = extractDelta(json)
            if (delta) {
              fullContent += delta
              assistantMsg.content = fullContent
            }
          } catch {}
        }
      }
    } else {
      const data = await res.json()
      let content = ''
      if (data.data) content = data.data
      else if (data.choices?.[0]?.message?.content) content = data.choices[0].message.content
      else if (data.content?.[0]?.text) content = data.content[0].text
      else if (typeof data === 'string') content = data
      else content = JSON.stringify(data, null, 2)
      fullContent = content
      assistantMsg.content = fullContent
    }

    if (!assistantMsg.content && !fullContent) {
      assistantMsg.content = 'AI 未返回内容，请稍后重试。'
    }
  } catch (e) {
    if (/额度|429|上限/.test(e.message)) {
      openQuotaShopDialog(e.message)
      assistantMsg.content = ''
    } else {
      assistantMsg.content = `请求出错: ${e.message}`
    }
  } finally {
    assistantMsg.loading = false
    sending.value = false
    scrollToBottom()
  }
}
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.xuanxue-page {
  display: flex;
  flex-direction: column;
}

.mobile-chat-shell {
  display: none;
}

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
  font-size: 14px;
  font-weight: 700;
  flex-shrink: 0;
  background: #f3f4f6;
  color: #0f172a;
}

.msg-user .msg-avatar {
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: #fff;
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
  .xuanxue-page {
    background: #120d1a;
    margin: -24px;
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px));
    min-height: 100dvh;
  }

  .page-title {
    display: none;
  }

  .mobile-chat-shell {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 12px;
  }

  .mobile-chat-hero {
    padding: 18px 18px 16px;
    border-radius: 24px;
    background:
      radial-gradient(circle at top right, rgba(201, 169, 110, 0.14), transparent 32%),
      linear-gradient(145deg, #171222 0%, #1d172c 58%, #251d37 100%);
    border: 1px solid #2d2540;
    box-shadow: 0 20px 42px rgba(0, 0, 0, 0.28);
  }

  .mobile-chat-eyebrow {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(201, 169, 110, 0.12);
    color: #c9a96e;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
  }

  .mobile-chat-hero h1 {
    margin: 10px 0 8px;
    color: #f0efff;
    font-size: 25px;
    line-height: 1.15;
  }

  .mobile-chat-hero p {
    margin: 0;
    color: #9b93b5;
    font-size: 13px;
    line-height: 1.7;
  }

  .mobile-chat-prompts {
    display: flex;
    gap: 10px;
    overflow-x: auto;
    padding-bottom: 2px;
  }

  .mobile-chat-prompt {
    flex-shrink: 0;
    border: 1px solid #2d2540;
    border-radius: 999px;
    padding: 10px 14px;
    background: #1a1428;
    color: #e0c78e;
    box-shadow: none;
    font-size: 12px;
    font-weight: 600;
  }

  .chat-container {
    height: calc(100vh - 260px);
    min-height: 0;
    border-radius: 28px;
    border: 1px solid #2d2540;
    box-shadow: 0 22px 44px rgba(0, 0, 0, 0.3);
    background: linear-gradient(180deg, #171222 0%, #1a1428 14%, #1a1428 100%);
  }

  .chat-messages {
    padding: 18px 14px 14px;
  }

  .chat-empty {
    padding: 28px 12px;
  }

  .empty-icon {
    font-size: 38px;
  }

  .empty-text {
    font-size: 18px;
    font-weight: 700;
    color: #f0efff;
  }

  .empty-hint {
    max-width: 240px;
    line-height: 1.7;
    text-align: center;
    color: #9b93b5;
  }

  .chat-msg {
    gap: 10px;
    margin-bottom: 16px;
  }

  .msg-avatar {
    width: 32px;
    height: 32px;
    font-size: 13px;
    background: #231d36;
    color: #e0c78e;
  }

  .msg-bubble {
    max-width: 88%;
    padding: 12px 14px;
    border-radius: 18px;
    font-size: 13px;
    line-height: 1.8;
  }

  .msg-user .msg-bubble {
    background: linear-gradient(135deg, #c9a96e, #8b7348);
    color: #120d1a;
  }

  .msg-assistant .msg-bubble {
    background: #231d36;
    border: 1px solid #2d2540;
    color: #f0efff;
  }

  .chat-input-area {
    gap: 10px;
    padding: 12px;
    border-top-color: #2d2540;
    background: rgba(26, 20, 40, 0.96);
    backdrop-filter: blur(12px);
  }

  .chat-input :deep(.el-textarea__inner) {
    min-height: 92px !important;
    border-radius: 18px;
    padding: 14px;
    background: #120d1a;
    color: #f0efff;
    box-shadow: 0 0 0 1px #3d3558 inset !important;
  }

  .send-btn {
    height: 92px;
    min-width: 56px;
    padding: 0 16px;
    border-radius: 18px;
    background: linear-gradient(135deg, #c9a96e, #8b7348);
    color: #120d1a;
    border: none;
  }
}
</style>
