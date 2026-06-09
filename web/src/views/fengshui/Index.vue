<template>
  <div class="fengshui-page">
    <section class="mobile-fengshui-shell">
      <div class="mobile-fengshui-hero">
        <span class="mobile-fengshui-eyebrow">风水堪舆</span>
        <h1>上传户型图，AI 分析布局风水</h1>
        <p>拍照或上传户型图，获取专业风水分析与化解建议。</p>
      </div>
      <div class="mobile-fengshui-switch">
        <button
          type="button"
          :class="['mobile-fengshui-pill', { 'mobile-fengshui-pill--active': activeTab === 'upload' }]"
          @click="activeTab = 'upload'"
        >上传分析</button>
        <button
          v-if="analysisResult"
          type="button"
          :class="['mobile-fengshui-pill', { 'mobile-fengshui-pill--active': activeTab === 'result' }]"
          @click="activeTab = 'result'"
        >分析结果</button>
        <button
          type="button"
          :class="['mobile-fengshui-pill', { 'mobile-fengshui-pill--active': activeTab === 'history' }]"
          @click="switchToHistory"
        >历史记录</button>
      </div>
    </section>

    <div class="tabs">
      <div :class="['tab', { active: activeTab === 'upload' }]" @click="activeTab = 'upload'">
        <el-icon><Upload /></el-icon><span>上传分析</span>
      </div>
      <div v-if="analysisResult" :class="['tab', { active: activeTab === 'result' }]" @click="activeTab = 'result'">
        <el-icon><DataAnalysis /></el-icon><span>分析结果</span>
      </div>
      <div :class="['tab', { active: activeTab === 'history' }]" @click="switchToHistory">
        <el-icon><Clock /></el-icon><span>历史记录</span>
      </div>
    </div>

    <!-- 上传区域 -->
    <div v-show="activeTab === 'upload'">
      <div class="form-card">
        <div class="card-header">
          <div class="card-title">风水堪舆分析</div>
          <div class="card-desc">上传户型图或办公室照片，AI 识别布局并给出风水分析。</div>
        </div>

        <div class="upload-area" @click="triggerFileInput" :class="{ 'upload-area--has-image': previewUrl }">
          <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" @change="handleFileChange" style="display:none" />
          <template v-if="previewUrl">
            <img :src="previewUrl" class="upload-preview" />
            <div class="upload-replace">点击更换图片</div>
          </template>
          <template v-else>
            <div class="upload-icon">📷</div>
            <div class="upload-text">点击上传户型图</div>
            <div class="upload-hint">支持 JPG/PNG/WEBP，最大 10MB</div>
          </template>
        </div>

        <div class="style-switch" style="margin: 16px 0;">
          <span style="font-size:13px;color:#909399;margin-right:8px;">解读风格：</span>
          <button :class="['style-btn', { 'style-btn--active': style === 'plain' }]" @click="style = 'plain'">大白话</button>
          <button :class="['style-btn', { 'style-btn--active': style === 'traditional' }]" @click="style = 'traditional'">传统命理</button>
        </div>

        <el-button type="primary" @click="handleAnalyze" :loading="analyzing" :disabled="!previewUrl" size="large" class="submit-btn">
          <el-icon><MagicStick /></el-icon>开始分析
        </el-button>
      </div>
    </div>

    <!-- 分析结果 -->
    <div v-if="activeTab === 'result' && analysisResult">
      <div class="result-card">
        <div class="result-top">
          <div class="result-title">风水分析结果</div>
          <div class="result-score">
            <span class="score-label">综合评分</span>
            <span class="score-value">{{ analysisResult.analysis?.overview?.score || '--' }}</span>
            <span class="score-max">/100</span>
          </div>
        </div>
        <div v-if="previewUrl" class="result-image">
          <img :src="previewUrl" alt="户型图" />
        </div>
      </div>

      <div class="result-card" v-if="analysisResult.analysis?.pros?.length">
        <div class="panel-title">✅ 优点</div>
        <div class="pro-list">
          <div v-for="(pro, i) in analysisResult.analysis.pros" :key="i" class="pro-item">{{ pro }}</div>
        </div>
      </div>

      <div class="result-card" v-if="analysisResult.analysis?.cons?.length">
        <div class="panel-title">⚠️ 需注意</div>
        <div class="con-list">
          <div v-for="(con, i) in analysisResult.analysis.cons" :key="i" class="con-item">
            <div class="con-issue">{{ con.issue }}</div>
            <div class="con-affect" v-if="con.affect">影响：{{ con.affect }}</div>
            <div class="con-remedy" v-if="con.remedy">💡 建议：{{ con.remedy }}</div>
          </div>
        </div>
      </div>

      <div class="result-card" v-if="analysisResult.analysis?.suggestions?.length">
        <div class="panel-title">💡 布局建议</div>
        <div class="suggestion-list">
          <div v-for="(s, i) in analysisResult.analysis.suggestions" :key="i" class="suggestion-item">{{ s }}</div>
        </div>
      </div>

      <!-- 追问区域 -->
      <div class="result-card" v-if="currentHistoryId">
        <div class="panel-title">💬 继续追问</div>
        <div class="followup-messages">
          <div v-for="(msg, i) in followupMessages" :key="i" :class="['followup-msg', `followup-msg--${msg.role}`]">
            <div class="followup-msg-role">{{ msg.role === 'user' ? '你' : 'AI' }}</div>
            <div class="followup-msg-content">{{ msg.content }}</div>
          </div>
        </div>
        <div class="followup-input">
          <el-input v-model="followupText" placeholder="追问：卧室风水怎么改善？" @keyup.enter="handleFollowup" :disabled="followupLoading" />
          <el-button type="primary" @click="handleFollowup" :loading="followupLoading">发送</el-button>
        </div>
      </div>
    </div>

    <!-- 历史记录 -->
    <div v-show="activeTab === 'history'">
      <div class="result-card">
        <div class="panel-title">历史记录</div>
        <div v-if="historyLoading" style="text-align:center;padding:40px 0;">
          <el-icon class="is-loading" :size="24"><Loading /></el-icon>
        </div>
        <div v-else-if="historyList.length === 0" class="history-empty">
          <div class="history-empty-icon">🏠</div>
          <div class="history-empty-text">还没有分析记录</div>
          <div class="history-empty-sub">上传户型图开始分析</div>
        </div>
        <div v-else class="history-list">
          <div v-for="item in historyList" :key="item.id" class="history-item" @click="loadHistoryDetail(item.id)">
            <div class="history-item-left">
              <div class="history-item-name">{{ item.structure || '户型分析' }} · {{ item.orientation || '朝向未知' }}</div>
              <div class="history-item-meta">评分 {{ item.score || '--' }}/100 · {{ item.messageCount }}条对话</div>
            </div>
            <div class="history-item-right">
              <div class="history-item-time">{{ formatHistoryTime(item.createdAt) }}</div>
              <el-button size="small" type="danger" text @click.stop="handleDeleteHistory(item.id)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { uploadFengshuiImage, analyzeFengshui, fengshuiFollowup, getFengshuiHistory, getFengshuiHistoryDetail, deleteFengshuiHistory } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Upload, DataAnalysis, Clock, MagicStick, Delete, Loading } from '@element-plus/icons-vue'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const activeTab = ref('upload')
const fileInput = ref(null)
const previewUrl = ref('')
const uploadedImageUrl = ref('')
const analyzing = ref(false)
const analysisResult = ref(null)
const currentHistoryId = ref(null)
const style = ref('plain')

const followupText = ref('')
const followupLoading = ref(false)
const followupMessages = ref([])

const historyList = ref([])
const historyLoading = ref(false)
const historyTotal = ref(0)

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleFileChange = async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('文件大小不能超过10MB')
    return
  }
  previewUrl.value = URL.createObjectURL(file)

  // 上传
  const formData = new FormData()
  formData.append('image', file)
  try {
    const res = await uploadFengshuiImage(formData)
    if (res.code === 200) {
      uploadedImageUrl.value = res.data.url
    } else {
      ElMessage.error(res.msg || '上传失败')
    }
  } catch {
    ElMessage.error('上传失败')
  }
}

const handleAnalyze = async () => {
  if (!uploadedImageUrl.value) {
    ElMessage.warning('请先上传户型图')
    return
  }
  analyzing.value = true
  try {
    const res = await analyzeFengshui({
      imageUrl: uploadedImageUrl.value,
      prompt: '请分析这个户型图的风水布局，包括户型识别、八方定位、优缺点和化解建议',
      style: style.value,
    })
    if (res.code === 200) {
      analysisResult.value = res.data
      currentHistoryId.value = res.data.historyId
      activeTab.value = 'result'
      ElMessage.success('分析完成')
    } else {
      ElMessage.error(res.msg || '分析失败')
    }
  } catch (e) {
    ElMessage.error('分析失败: ' + (e.message || ''))
  } finally {
    analyzing.value = false
  }
}

const handleFollowup = async () => {
  if (!followupText.value.trim() || !currentHistoryId.value) return
  const msg = followupText.value.trim()
  followupText.value = ''
  followupMessages.value.push({ role: 'user', content: msg })
  followupLoading.value = true
  try {
    const res = await fengshuiFollowup(currentHistoryId.value, { message: msg, style: style.value })
    if (res.code === 200) {
      followupMessages.value.push({ role: 'assistant', content: res.data.content })
    } else {
      ElMessage.error(res.msg || '追问失败')
    }
  } catch {
    ElMessage.error('追问失败')
  } finally {
    followupLoading.value = false
  }
}

const switchToHistory = () => {
  activeTab.value = 'history'
  if (historyList.value.length === 0) loadHistory()
}

const loadHistory = async () => {
  historyLoading.value = true
  try {
    const res = await getFengshuiHistory({ page: 1, pageSize: 20 })
    if (res.code === 200) {
      historyList.value = res.data.list
      historyTotal.value = res.data.total
    }
  } finally {
    historyLoading.value = false
  }
}

const loadHistoryDetail = async (id) => {
  try {
    const res = await getFengshuiHistoryDetail(id)
    if (res.code === 200) {
      currentHistoryId.value = id
      previewUrl.value = res.data.imageUrl || ''
      uploadedImageUrl.value = res.data.imageUrl || ''
      let analysis = null
      try {
        const jsonMatch = res.data.analysis?.match(/\{[\s\S]*\}/)
        if (jsonMatch) analysis = JSON.parse(jsonMatch[0])
      } catch {}
      analysisResult.value = { analysis, content: res.data.analysis }
      followupMessages.value = res.data.aiSession?.displayMessages || []
      activeTab.value = 'result'
    }
  } catch {
    ElMessage.error('加载失败')
  }
}

const handleDeleteHistory = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除这条分析记录？', '提示', { type: 'warning' })
    const res = await deleteFengshuiHistory(id)
    if (res.code === 200) {
      historyList.value = historyList.value.filter(h => h.id !== id)
      ElMessage.success('已删除')
    }
  } catch {}
}

const formatHistoryTime = (t) => {
  if (!t) return ''
  const d = new Date(t)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return `${d.getMonth() + 1}/${d.getDate()}`
}
</script>

<style scoped>
.fengshui-page {
  display: flex;
  flex-direction: column;
}

.mobile-fengshui-shell {
  display: none;
}

.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 2px solid #e4e7ed;
}

.tab {
  padding: 12px 24px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: #909399;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  transition: all 0.25s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.tab:hover { color: #409eff; }
.tab.active { color: #409eff; border-bottom-color: #409eff; }

.form-card,
.result-card {
  background: #fff;
  border-radius: 12px;
  padding: 28px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  margin-bottom: 20px;
}

.card-header { margin-bottom: 24px; }
.card-title { font-size: 18px; font-weight: 700; color: #1d1d1f; }
.card-desc { font-size: 13px; color: #909399; margin-top: 4px; }

.upload-area {
  border: 2px dashed #dcdfe6;
  border-radius: 12px;
  padding: 48px 24px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s;
  position: relative;
}

.upload-area:hover { border-color: #409eff; }

.upload-area--has-image { padding: 0; border-style: solid; }

.upload-preview {
  width: 100%;
  max-height: 300px;
  object-fit: contain;
  border-radius: 10px;
}

.upload-replace {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.6);
  color: #fff;
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 12px;
}

.upload-icon { font-size: 40px; margin-bottom: 12px; }
.upload-text { font-size: 16px; font-weight: 600; color: #303133; margin-bottom: 4px; }
.upload-hint { font-size: 13px; color: #909399; }

.style-btn {
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  padding: 4px 12px;
  font-size: 12px;
  border-radius: 6px;
  cursor: pointer;
  color: #6b7280;
  transition: all 0.15s;
}

.style-btn--active {
  background: #f97316;
  color: #fff;
  border-color: #f97316;
}

.submit-btn {
  width: 100%;
  padding: 14px 24px;
  font-size: 16px;
  border-radius: 10px;
}

.result-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.result-title { font-size: 18px; font-weight: 700; color: #1d1d1f; }

.result-score { text-align: right; }
.score-label { font-size: 12px; color: #909399; display: block; }
.score-value { font-size: 32px; font-weight: 800; color: #f97316; }
.score-max { font-size: 14px; color: #909399; }

.result-image {
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 16px;
}

.result-image img {
  width: 100%;
  max-height: 300px;
  object-fit: contain;
}

.panel-title {
  font-size: 16px;
  font-weight: 700;
  color: #1d1d1f;
  margin-bottom: 16px;
}

.pro-list, .con-list, .suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pro-item, .suggestion-item {
  padding: 10px 14px;
  background: #f0fdf4;
  border-radius: 8px;
  font-size: 14px;
  color: #166534;
  line-height: 1.6;
}

.suggestion-item {
  background: #eff6ff;
  color: #1e40af;
}

.con-item {
  padding: 12px 14px;
  background: #fef2f2;
  border-radius: 8px;
}

.con-issue { font-size: 14px; font-weight: 600; color: #991b1b; margin-bottom: 4px; }
.con-affect { font-size: 13px; color: #7f1d1d; margin-bottom: 4px; }
.con-remedy { font-size: 13px; color: #166534; }

.followup-messages {
  max-height: 300px;
  overflow-y: auto;
  margin-bottom: 12px;
}

.followup-msg {
  margin-bottom: 10px;
}

.followup-msg--user { text-align: right; }
.followup-msg--assistant { text-align: left; }

.followup-msg-role {
  font-size: 11px;
  color: #909399;
  margin-bottom: 2px;
}

.followup-msg-content {
  display: inline-block;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.6;
  max-width: 85%;
  white-space: pre-wrap;
}

.followup-msg--user .followup-msg-content {
  background: #409eff;
  color: #fff;
}

.followup-msg--assistant .followup-msg-content {
  background: #f4f4f5;
  color: #303133;
}

.followup-input {
  display: flex;
  gap: 8px;
}

.followup-input .el-input {
  flex: 1;
}

/* 历史记录 */
.history-empty { text-align: center; padding: 48px 0; }
.history-empty-icon { font-size: 40px; margin-bottom: 12px; }
.history-empty-text { font-size: 16px; font-weight: 600; color: #303133; margin-bottom: 4px; }
.history-empty-sub { font-size: 13px; color: #909399; }

.history-list { display: flex; flex-direction: column; gap: 8px; }

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: #f8f9fb;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s;
}

.history-item:hover { background: #eef1f6; }

.history-item-left { flex: 1; min-width: 0; }

.history-item-name {
  font-size: 14px;
  font-weight: 600;
  color: #1d1d1f;
  margin-bottom: 4px;
}

.history-item-meta { font-size: 12px; color: #909399; }

.history-item-right {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  margin-left: 12px;
}

.history-item-time { font-size: 12px; color: #b0b0b0; white-space: nowrap; }

@media (max-width: 768px) {
  .fengshui-page {
    background: #120d1a;
    margin: -24px;
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px));
    min-height: 100dvh;
  }

  .mobile-fengshui-shell {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 12px;
  }

  .mobile-fengshui-hero {
    padding: 18px 18px 16px;
    border-radius: 26px;
    background:
      radial-gradient(circle at top right, rgba(34, 197, 94, 0.16), transparent 34%),
      linear-gradient(145deg, #171222 0%, #1d172c 58%, #251d37 100%);
    border: 1px solid #2d2540;
    box-shadow: 0 22px 42px rgba(0, 0, 0, 0.28);
    color: #fff;
  }

  .mobile-fengshui-eyebrow {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(34, 197, 94, 0.12);
    color: #22c55e;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
  }

  .mobile-fengshui-hero h1 { margin: 10px 0 8px; font-size: 24px; line-height: 1.18; }
  .mobile-fengshui-hero p { margin: 0; color: #9b93b5; font-size: 13px; line-height: 1.7; }

  .mobile-fengshui-switch {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .mobile-fengshui-pill {
    min-height: 46px;
    border: 1px solid #2d2540;
    border-radius: 18px;
    background: #1a1428;
    color: #9b93b5;
    font-size: 14px;
    font-weight: 700;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
  }

  .mobile-fengshui-pill--active {
    background: linear-gradient(135deg, #22c55e, #16a34a);
    border-color: #22c55e;
    color: #120d1a;
  }

  .tabs { display: none; }

  .form-card, .result-card {
    padding: 18px 16px;
    border-radius: 24px;
    background: #1a1428;
    border: 1px solid #2d2540;
    box-shadow: 0 18px 34px rgba(0, 0, 0, 0.24);
  }

  .card-title { color: #e8e4f0; }
  .card-desc { color: #9b93b5; }

  .upload-area {
    border-color: #2d2540;
    background: #171222;
  }

  .upload-text { color: #e8e4f0; }

  .submit-btn {
    border-radius: 18px;
    background: linear-gradient(135deg, #22c55e, #16a34a);
    border: none;
    color: #120d1a;
  }

  .result-title { color: #e8e4f0; }

  .panel-title { color: #e8e4f0; }

  .pro-item { background: rgba(34, 197, 94, 0.1); color: #4ade80; }
  .con-item { background: rgba(239, 68, 68, 0.1); }
  .con-issue { color: #fca5a5; }
  .con-affect { color: #fca5a5; }
  .con-remedy { color: #4ade80; }
  .suggestion-item { background: rgba(59, 130, 246, 0.1); color: #93c5fd; }

  .followup-msg--assistant .followup-msg-content { background: #171222; color: #e8e4f0; }

  .history-item { background: #171222; border: 1px solid #2d2540; border-radius: 14px; }
  .history-item:hover { background: #1d172c; }
  .history-item-name { color: #e8e4f0; }
  .history-item-meta { color: #9b93b5; }
  .history-item-time { color: #6b5f80; }
  .history-empty-text { color: #e8e4f0; }
  .history-empty-sub { color: #9b93b5; }
}
</style>
