<template>
  <div class="bazi-admin">
    <div class="bazi-left">
      <div class="left-scroll">
        <div class="pandi-trigger">
          <el-button type="primary" @click="paipanVisible = true" class="paipan-btn">
            🔮 快速排盘
          </el-button>
        </div>

        <div class="bazi-card" v-if="paipanResult">
          <div class="card-title">四柱八字</div>
          <div class sizhu-grid>
            <div class="sizhu-col" v-for="pos in ['year','month','day','hour']" :key="pos">
              <div class="sizhu-label">{{ {year:'年柱',month:'月柱',day:'日柱',hour:'时柱'}[pos] }}</div>
              <div class="sizhu-gan">{{ paipanResult.bazi[pos].gan }}</div>
              <div class="sizhu-zhi">{{ paipanResult.bazi[pos].zhi }}</div>
              <div class="sizhu-nayin">{{ paipanResult.bazi[pos].nayin }}</div>
              <div class="sizhu-wx">{{ wxMap[paipanResult.bazi[pos].gan] }} | {{ wxMap[paipanResult.bazi[pos].zhi] }}</div>
              <div class="sizhu-ss" v-if="paipanResult.shiShen?.[pos]">
                <span class="ss-gan">{{ paipanResult.shiShen[pos].gan }}</span>
                <span class="ss-zhi">{{ paipanResult.shiShen[pos].zhi }}</span>
              </div>
            </div>
          </div>
          <div class="wuxing-bar" v-if="paipanResult.wuxing">
            <div class="wx-item" v-for="wx in wxOrder" :key="wx" :class="'wx-' + wx">
              <div class="wx-count">{{ paipanResult.wuxing.count[wx] }}</div>
              <div class="wx-name">{{ wx }}</div>
            </div>
          </div>
          <div class="info-grid" v-if="paipanResult.wuxing">
            <div class="info-item"><span class="info-label">日主</span><span class="info-val">{{ paipanResult.wuxing.dayWx }}</span></div>
            <div class="info-item"><span class="info-label">格局</span><span class="info-val">{{ paipanResult.wuxing.pattern }}</span></div>
            <div class="info-item"><span class="info-label">用神</span><span class="info-val wx-{{ paipanResult.wuxing.yongShen }}">{{ paipanResult.wuxing.yongShen }}</span></div>
            <div class="info-item"><span class="info-label">喜神</span><span class="info-val">{{ paipanResult.wuxing.xiShen }}</span></div>
            <div class="info-item"><span class="info-label">忌神</span><span class="info-val">{{ paipanResult.wuxing.jiShen }}</span></div>
          </div>
        </div>

        <div class="history-section">
          <div class="history-head">
            <span class="history-title">历史排盘</span>
            <el-button link type="danger" size="small" v-if="historyList.length" @click="clearHistory">清空</el-button>
          </div>
          <div class="history-list" v-if="historyList.length">
            <div v-for="item in historyList" :key="item.id" class="history-item" @click="loadHistory(item)">
              <div class="hi-main">
                <span class="hi-name">{{ item.name || '未命名' }}</span>
                <span class="hi-gender">{{ item.gender }}</span>
              </div>
              <div class="hi-bazi">{{ item.bazi }}</div>
              <div class="hi-date">{{ formatDate(item.createdAt) }}</div>
            </div>
          </div>
          <div class="history-empty" v-else>暂无排盘记录</div>
        </div>
      </div>
    </div>

    <div class="bazi-chat">
      <div class="chat-messages" ref="chatMessages">
        <div v-if="messages.length === 0" class="chat-empty">
          <div class="empty-icon">🔮</div>
          <div class="empty-title">八字智能解析</div>
          <div class="empty-desc">点击左侧「快速排盘」或在下方输入问题开始对话</div>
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
        <el-input v-model="inputText" type="textarea" :rows="2" placeholder="输入八字相关问题，Enter 发送，Shift+Enter 换行..." @keydown.enter.exact="handleEnter" resize="none" class="chat-input" />
        <el-button type="primary" :loading="sending" @click="sendMsg" class="send-btn">发送</el-button>
      </div>
    </div>

    <el-dialog v-model="paipanVisible" title="八字排盘" width="480px" destroy-on-close>
      <el-form :model="form" label-width="60px" size="default">
        <el-form-item label="姓名">
          <el-input v-model="form.name" placeholder="请输入姓名（选填）" />
        </el-form-item>
        <el-form-item label="性别">
          <el-radio-group v-model="form.gender">
            <el-radio-button value="男">男</el-radio-button>
            <el-radio-button value="女">女</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="历法">
          <el-radio-group v-model="form.birthType">
            <el-radio-button value="solar">阳历</el-radio-button>
            <el-radio-button value="lunar">阴历</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-row :gutter="10">
          <el-col :span="8"><el-form-item label="年"><el-select v-model="form.year" filterable placeholder="年"><el-option v-for="y in yearOptions" :key="y" :label="y+'年'" :value="y" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="月"><el-select v-model="form.month" placeholder="月"><el-option v-for="m in 12" :key="m" :label="m+'月'" :value="m" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="日"><el-select v-model="form.day" placeholder="日"><el-option v-for="d in 31" :key="d" :label="d+'日'" :value="d" /></el-select></el-form-item></el-col>
        </el-row>
        <el-row :gutter="10">
          <el-col :span="12"><el-form-item label="时辰"><el-select v-model="form.hour" placeholder="时辰"><el-option v-for="h in 24" :key="h-1" :label="String(h-1).padStart(2,'0')+'时'" :value="h-1" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="分"><el-select v-model="form.minute" placeholder="分"><el-option v-for="m in 60" :key="m-1" :label="String(m-1).padStart(2,'0')+'分'" :value="m-1" /></el-select></el-form-item></el-col>
        </el-row>
        <el-row :gutter="10">
          <el-col :span="8"><el-form-item label="地区"><el-input v-model="form.region" placeholder="如：北京" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="经度"><el-input-number v-model="form.longitude" :precision="2" :step="0.1" :min="73" :max="136" controls-position="right" style="width:100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="纬度"><el-input-number v-model="form.latitude" :precision="2" :step="0.1" :min="3" :max="54" controls-position="right" style="width:100%" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="闰月" v-if="form.birthType === 'lunar'">
          <el-switch v-model="form.isLeapMonth" active-text="是" inactive-text="否" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="paipanVisible = false">取消</el-button>
        <el-button type="primary" :loading="calLoading" @click="handleCalculate">排盘并发送给AI</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { calculateBazi, getBaziHistory, getBaziHistoryDetail, deleteBaziHistory } from '../../api'

const messages = ref([])
const inputText = ref('')
const sending = ref(false)
const calLoading = ref(false)
const chatMessages = ref(null)
const historyList = ref([])
const paipanVisible = ref(false)
const paipanResult = ref(null)

const wxMap = { '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土','己':'土','庚':'金','辛':'金','壬':'水','癸':'水','子':'水','丑':'土','寅':'木','卯':'木','辰':'土','巳':'火','午':'火','未':'土','申':'金','酉':'金','戌':'土','亥':'水' }
const wxOrder = ['金','木','水','火','土']

const now = new Date()
const form = ref({
  name: '', gender: '男', birthType: 'solar',
  year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate(),
  hour: now.getHours(), minute: 0, isLeapMonth: false,
  region: '', longitude: 120, latitude: 30,
})

const yearOptions = computed(() => { const arr = []; for (let y = 2100; y >= 1900; y--) arr.push(y); return arr })

const renderMd = (text) => {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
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
  if (chatMessages.value) chatMessages.value.scrollTop = chatMessages.value.scrollHeight
}

const sendToAI = async (prompt) => {
  sending.value = true
  const assistantMsg = { role: 'assistant', content: '', loading: true }
  messages.value.push(assistantMsg)
  scrollToBottom()
  try {
    const allMessages = messages.value.filter(m => !m.loading).map(m => ({ role: m.role, content: m.content }))
    const token = localStorage.getItem('token')
    const res = await fetch('/api/ai/external/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': `Bearer ${token}` } : {}) },
      body: JSON.stringify({ messages: allMessages, context_type: 'bazi', stream: true }),
    })
    if (!res.ok) {
      const errData = await res.json().catch(() => ({ msg: `请求失败: ${res.status}` }))
      throw new Error(errData.msg || `请求失败: ${res.status}`)
    }
    let fullContent = ''
    const contentType = res.headers.get('content-type') || ''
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
            if (delta) { fullContent += delta; assistantMsg.content = fullContent; assistantMsg.loading = false; scrollToBottom() }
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
      fullContent = data.choices?.[0]?.message?.content || data.content?.[0]?.text || data.data?.choices?.[0]?.message?.content || ''
      assistantMsg.content = fullContent
    }

    if (!fullContent) assistantMsg.content = 'AI 未返回内容，请稍后重试。'
  } catch (e) {
    assistantMsg.content = `请求出错: ${e.message}`
  } finally {
    assistantMsg.loading = false
    sending.value = false
    scrollToBottom()
  }
}

const sendMsg = () => {
  const text = inputText.value.trim()
  if (!text || sending.value) return
  messages.value.push({ role: 'user', content: text })
  inputText.value = ''
  scrollToBottom()
  sendToAI(text)
}

const handleCalculate = async () => {
  calLoading.value = true
  try {
    const res = await calculateBazi(form.value)
    if (res.code === 200 && res.data) {
      paipanResult.value = res.data
      paipanVisible.value = false
      const d = res.data
      const b = d.bazi || {}
      const wx = d.wuxing || {}
      const ss = d.shiShen || {}
      const summary = `【八字排盘】${d.name || '未命名'}（${d.gender}）
阳历：${d.solar?.year}年${d.solar?.month}月${d.solar?.day}日 ${String(d.solar?.hour||0).padStart(2,'0')}:${String(d.solar?.minute||0).padStart(2,'0')}
四柱：${b.year?.gan||''}${b.year?.zhi||''}(${b.year?.nayin||''}) ${b.month?.gan||''}${b.month?.zhi||''}(${b.month?.nayin||''}) ${b.day?.gan||''}${b.day?.zhi||''}(${b.day?.nayin||''}) ${b.hour?.gan||''}${b.hour?.zhi||''}(${b.hour?.nayin||''})
十神：${ss.year?.gan||''}/${ss.year?.zhi||''} ${ss.month?.gan||''}/${ss.month?.zhi||''} ${ss.day?.gan||''}/${ss.day?.zhi||''} ${ss.hour?.gan||''}/${ss.hour?.zhi||''}
${wx.dayWx ? `日主${wx.dayWx}，${wx.pattern}格，用神${wx.yongShen}，喜神${wx.xiShen}，忌神${wx.jiShen}` : ''}`

      messages.value.push({ role: 'user', content: summary })
      scrollToBottom()
      sendToAI('请根据上面的八字排盘信息，详细分析此人的性格特点、事业财运、婚姻感情、健康状况，并给出综合建议。')
      fetchHistory()
    }
  } catch (e) {
    messages.value.push({ role: 'assistant', content: `排盘出错：${e.message}` })
    scrollToBottom()
  } finally {
    calLoading.value = false
  }
}

const loadHistory = async (item) => {
  try {
    const res = await getBaziHistoryDetail(item.id)
    if (res.code === 200 && res.data) {
      const d = res.data
      paipanResult.value = d
      const b = d.bazi || {}
      const ss = d.shiShen || {}
      const summary = `【历史排盘】${d.name || '未命名'}（${d.gender}）
四柱：${b.year?.gan||''}${b.year?.zhi||''} ${b.month?.gan||''}${b.month?.zhi||''} ${b.day?.gan||''}${b.day?.zhi||''} ${b.hour?.gan||''}${b.hour?.zhi||''}
十神：${ss.year?.gan||''}/${ss.year?.zhi||''} ${ss.month?.gan||''}/${ss.month?.zhi||''} ${ss.day?.gan||''}/${ss.day?.zhi||''} ${ss.hour?.gan||''}/${ss.hour?.zhi||''}`

      messages.value.push({ role: 'user', content: summary })
      scrollToBottom()
      sendToAI('请根据以上八字信息进行分析。')
    }
  } catch {}
}

const clearHistory = async () => {
  for (const item of historyList.value) {
    try { await deleteBaziHistory(item.id) } catch {}
  }
  historyList.value = []
  paipanResult.value = null
}

const fetchHistory = async () => {
  try {
    const res = await getBaziHistory({ page: 1, pageSize: 20 })
    if (res.code === 200) historyList.value = res.data.list || []
  } catch {}
}

const formatDate = (d) => d ? new Date(d).toLocaleDateString('zh-CN') : ''

onMounted(fetchHistory)
</script>

<style scoped lang="scss">
@use '../../assets/styles/admin.scss';

.bazi-admin {
  display: flex;
  gap: 16px;
  height: calc(100vh - 120px);
  min-height: 500px;
}

.bazi-left {
  width: 300px;
  flex-shrink: 0;
  background: #fff;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.left-scroll { flex: 1; overflow-y: auto; padding: 16px; }

.paipan-trigger { margin-bottom: 16px; }
.paipan-btn { width: 100%; font-weight: 600; }

.bazi-card {
  background: linear-gradient(135deg, #fef9f0, #fff7ed);
  border: 1px solid #f0d9b5;
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 16px;
}
.card-title {
  font-size: 14px;
  font-weight: 700;
  color: #92400e;
  margin-bottom: 10px;
  text-align: center;
}
.sizhu-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}
.sizhu-col {
  text-align: center;
  background: rgba(255,255,255,0.7);
  border-radius: 8px;
  padding: 6px 2px;
}
.sizhu-label {
  font-size: 11px;
  color: #92400e;
  font-weight: 600;
  margin-bottom: 4px;
}
.sizhu-gan {
  font-size: 22px;
  font-weight: 800;
  color: #1e293b;
  line-height: 1.2;
}
.sizhu-zhi {
  font-size: 22px;
  font-weight: 800;
  color: #334155;
  line-height: 1.2;
}
.sizhu-nayin {
  font-size: 10px;
  color: #b45309;
  margin-top: 2px;
}
.sizhu-wx {
  font-size: 10px;
  color: #64748b;
}
.sizhu-ss {
  font-size: 10px;
  color: #6366f1;
  margin-top: 2px;
  .ss-gan { margin-right: 2px; }
}

.wuxing-bar {
  display: flex;
  justify-content: space-around;
  margin-bottom: 10px;
  padding: 6px 0;
}
.wx-item {
  text-align: center;
  font-size: 11px;
}
.wx-count { font-weight: 700; font-size: 16px; }
.wx-name { color: #64748b; }
.wx-金 .wx-count { color: #d97706; }
.wx-木 .wx-count { color: #16a34a; }
.wx-水 .wx-count { color: #2563eb; }
.wx-火 .wx-count { color: #dc2626; }
.wx-土 .wx-count { color: #a16207; }

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.info-item {
  background: rgba(255,255,255,0.6);
  border-radius: 6px;
  padding: 4px 6px;
  text-align: center;
}
.info-label { font-size: 10px; color: #92400e; display: block; }
.info-val { font-size: 14px; font-weight: 700; color: #1e293b; }

.history-section {
  border-top: 1px solid var(--border);
  padding-top: 16px;
}
.history-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.history-title { font-size: 13px; font-weight: 600; color: var(--text); }
.history-list { max-height: 300px; overflow-y: auto; }
.history-item {
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
  margin-bottom: 4px;
  border: 1px solid transparent;
  &:hover { background: #f8fafc; border-color: #e2e8f0; }
}
.hi-main { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; }
.hi-name { font-size: 13px; font-weight: 600; color: var(--text); }
.hi-gender { font-size: 11px; color: var(--text-muted); }
.hi-bazi { font-size: 12px; color: #6366f1; font-weight: 500; margin-bottom: 2px; }
.hi-date { font-size: 11px; color: var(--text-muted); }
.history-empty { font-size: 13px; color: var(--text-muted); text-align: center; padding: 20px 0; }

.bazi-chat {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  overflow: hidden;
  min-width: 0;
}

.chat-messages { flex: 1; overflow-y: auto; padding: 20px 24px; }
.chat-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); }
.empty-icon { font-size: 48px; margin-bottom: 12px; }
.empty-title { font-size: 18px; font-weight: 600; color: var(--text); margin-bottom: 6px; }
.empty-desc { font-size: 13px; }

.chat-msg { display: flex; gap: 12px; margin-bottom: 20px; animation: fadeInUp 0.3s ease; }
@keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.msg-user { flex-direction: row-reverse; }
.msg-avatar { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; background: #f3f4f6; }
.msg-user .msg-avatar { background: linear-gradient(135deg, #6366f1, #818cf8); }
.msg-bubble { max-width: 70%; padding: 12px 16px; border-radius: 12px; font-size: 14px; line-height: 1.7; }
.msg-user .msg-bubble { background: linear-gradient(135deg, #6366f1, #818cf8); color: #fff; border-bottom-right-radius: 4px; }
.msg-assistant .msg-bubble { background: #f3f4f6; color: var(--text); border-bottom-left-radius: 4px; }
.msg-content {
  :deep(h2) { font-size: 16px; font-weight: 700; margin: 12px 0 8px; }
  :deep(h3) { font-size: 15px; font-weight: 600; margin: 10px 0 6px; }
  :deep(h4) { font-size: 14px; font-weight: 600; margin: 8px 0 4px; }
  :deep(li) { margin-left: 18px; margin-bottom: 2px; }
  :deep(code) { background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px; font-size: 13px; }
  :deep(strong) { font-weight: 600; }
}
.msg-loading { display: flex; gap: 6px; padding: 4px 0; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: #6366f1; animation: bounce 1.4s infinite both; }
.dot:nth-child(2) { animation-delay: 0.16s; }
.dot:nth-child(3) { animation-delay: 0.32s; }
@keyframes bounce { 0%, 80%, 100% { transform: translateY(0); } 40% { transform: translateY(-8px); } }

.chat-input-area { display: flex; gap: 12px; padding: 16px 24px; border-top: 1px solid var(--border); align-items: flex-end; }
.chat-input { flex: 1; :deep(.el-textarea__inner) { border-radius: 10px; padding: 10px 14px; font-size: 14px; } }
.send-btn { height: 56px; border-radius: 10px; padding: 0 24px; font-weight: 600; }

@media (max-width: 768px) {
  .bazi-admin { flex-direction: column; height: auto; }
  .bazi-left { width: 100%; max-height: 360px; }
  .bazi-chat { height: 500px; }
  .msg-bubble { max-width: 85%; }
}
</style>