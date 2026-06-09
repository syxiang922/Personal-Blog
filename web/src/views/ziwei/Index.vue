<template>
  <div class="ziwei-page">
    <section class="mobile-ziwei-shell">
      <div class="mobile-ziwei-hero">
        <span class="mobile-ziwei-eyebrow">紫微斗数</span>
        <h1>宫位全盘，适合从结构看人生主题</h1>
        <p>手机端把重点拆成更轻的卡片阅读，先排盘，再分段看宫位、运势和解读。</p>
      </div>
      <div class="mobile-ziwei-switch">
        <button
          type="button"
          :class="['mobile-ziwei-pill', { 'mobile-ziwei-pill--active': activeTab === 'input' }]"
          @click="activeTab = 'input'"
        >
          排盘
        </button>
        <button
          v-if="result"
          type="button"
          :class="['mobile-ziwei-pill', { 'mobile-ziwei-pill--active': activeTab === 'result' }]"
          @click="activeTab = 'result'"
        >
          命盘
        </button>
        <button
          type="button"
          :class="['mobile-ziwei-pill', { 'mobile-ziwei-pill--active': activeTab === 'history' }]"
          @click="switchToHistory"
        >
          历史
        </button>
      </div>
    </section>

    <div class="tabs">
      <div :class="['tab', { active: activeTab === 'input' }]" @click="activeTab = 'input'">
        <el-icon><EditPen /></el-icon><span>排盘页面</span>
      </div>
      <div :class="['tab', { active: activeTab === 'result' }]" @click="activeTab = 'result'" v-if="result">
        <el-icon><Compass /></el-icon><span>命盘解析</span>
      </div>
      <div :class="['tab', { active: activeTab === 'history' }]" @click="switchToHistory">
        <el-icon><Clock /></el-icon><span>历史记录</span>
      </div>
    </div>

    <div v-show="activeTab === 'input'">
      <div class="form-card">
        <div class="card-header">
          <div class="card-title">紫微斗数排盘</div>
          <div class="card-desc">输入阳历出生信息，生成完整紫微命盘。</div>
        </div>
        <el-form :model="form" label-position="top" class="form">
          <div class="form-section">
            <div class="section-title">基本信息</div>
            <el-row :gutter="24">
              <el-col :xs="24" :sm="8">
                <el-form-item label="姓名"><el-input v-model="form.name" placeholder="请输入姓名" size="large" /></el-form-item>
              </el-col>
              <el-col :xs="24" :sm="8">
                <el-form-item label="性别">
                  <el-radio-group v-model="form.gender" size="large" class="radio-group">
                    <el-radio-button value="男">男</el-radio-button>
                    <el-radio-button value="女">女</el-radio-button>
                  </el-radio-group>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="8">
                <el-form-item label="历法">
                  <el-tag type="info" size="large" style="width:100%;text-align:center">仅支持阳历</el-tag>
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-section">
            <div class="section-title">出生日期与时辰</div>
            <el-row :gutter="16">
              <el-col :xs="12" :sm="5">
                <el-form-item label="年">
                  <el-select v-model="form.year" placeholder="年" size="large" filterable style="width:100%">
                    <el-option v-for="y in yearOptions" :key="y" :label="`${y}年`" :value="y" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="4">
                <el-form-item label="月">
                  <el-select v-model="form.month" placeholder="月" size="large" style="width:100%">
                    <el-option v-for="m in 12" :key="m" :label="`${m}月`" :value="m" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="4">
                <el-form-item label="日">
                  <el-select v-model="form.day" placeholder="日" size="large" style="width:100%">
                    <el-option v-for="d in 31" :key="d" :label="`${d}日`" :value="d" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="5">
                <el-form-item label="时">
                  <el-select v-model="form.hour" placeholder="时辰" size="large" style="width:100%">
                    <el-option v-for="h in 24" :key="h - 1" :label="`${String(h - 1).padStart(2, '0')}时`" :value="h - 1" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="6">
                <el-form-item label="出生城市">
                  <el-select v-model="form.region" filterable remote :remote-method="searchCityOptions" :loading="citySearchLoading" placeholder="选择城市（真太阳时）" clearable size="large" style="width:100%" @change="onCitySelected">
                    <el-option v-for="c in cityOptions" :key="c.label" :label="c.label" :value="c.label" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-actions">
            <el-button type="primary" @click="handleCalculate" :loading="loading" size="large" class="submit-btn">
              <el-icon><MagicStick /></el-icon>开始排盘
            </el-button>
          </div>
        </el-form>
      </div>
    </div>

    <div v-if="activeTab === 'result' && result">
      <div class="result-card">
        <div class="result-top">
          <div class="result-name">{{ result.name || '紫微命盘' }}</div>
          <div class="result-meta">
            <el-tag size="small">{{ result.gender }}</el-tag>
            <el-tag size="small" type="info">{{ result.wuxingJu.label }}</el-tag>
            <el-tag size="small" type="warning">{{ result.yearGanZhi }}年</el-tag>
          </div>
        </div>
        <div class="date-info">
          <div class="date-item">
            <div class="date-label">阳历</div>
            <div class="date-value">{{ result.solar.year }}年{{ result.solar.month }}月{{ result.solar.day }}日 {{ result.hourZhi }}时</div>
          </div>
          <div class="date-divider"></div>
          <div class="date-item">
            <div class="date-label">农历</div>
            <div class="date-value">{{ result.lunar.year }}年{{ result.lunar.month }}月{{ result.lunar.day }}日</div>
          </div>
          <div class="date-divider"></div>
          <div class="date-item">
            <div class="date-label">命宫</div>
            <div class="date-value">{{ result.mingGong.zhi }} · {{ result.wuxingJu.label }}</div>
          </div>
        </div>
      </div>

      <div class="result-card">
        <div class="panel-title">紫微命盘</div>
        <div class="chart-scroll">
          <div class="chart-grid">
            <div class="chart-cell" v-for="gong in chartLayout" :key="gong.pos" :class="{ 'ming-gong': gong.data?.isMingGong, 'shen-gong': gong.data?.isShenGong }">
              <template v-if="gong.data">
                <div class="cell-header">
                  <span class="cell-gong-name">{{ gong.data.gongName }}</span>
                  <span class="cell-ganzhi">{{ gong.data.ganZhi }}</span>
                </div>
                <div class="cell-stars">
                  <span
                    v-for="star in gong.data.stars"
                    :key="star.name"
                    class="star-tag"
                    :class="[star.type, star.hua ? 'hua-' + star.hua : '']"
                  >
                    {{ star.name }}<sup v-if="star.hua">{{ huaLabel(star.hua) }}</sup>
                  </span>
                </div>
                <div class="cell-zhi">{{ gong.data.gongZhi }}</div>
              </template>
            </div>
            <div class="chart-center">
              <div class="center-name">{{ result.name || '命盘' }}</div>
              <div class="center-info">{{ result.gender }} · {{ result.wuxingJu.label }}</div>
              <div class="center-info">{{ result.yearGanZhi }}年</div>
            </div>
          </div>
        </div>
      </div>

      <div class="result-card" v-if="result.daxian?.length">
        <div class="panel-title">大限运势</div>
        <div class="daxian-scroll">
          <div class="daxian-item" v-for="dx in result.daxian" :key="dx.startAge">
            <div class="dx-name">{{ dx.gongName }}</div>
            <div class="dx-gz">{{ dx.gongZhi }}</div>
            <div class="dx-age">{{ dx.startAge }}-{{ dx.endAge }}岁</div>
            <div class="dx-year">{{ dx.startYear }}-{{ dx.endYear }}</div>
          </div>
        </div>
      </div>

      <div class="result-card" v-if="result.interpretation">
        <div class="panel-title">命盘解读</div>
        <div class="interp-list">
          <div class="interp-item">
            <div class="interp-icon">性</div>
            <div class="interp-content">
              <div class="interp-title">性格分析</div>
              <div class="interp-text">{{ result.interpretation.personality }}</div>
            </div>
          </div>
          <div class="interp-item">
            <div class="interp-icon">业</div>
            <div class="interp-content">
              <div class="interp-title">事业方向</div>
              <div class="interp-text">{{ result.interpretation.career }}</div>
            </div>
          </div>
          <div class="interp-item">
            <div class="interp-icon">评</div>
            <div class="interp-content">
              <div class="interp-title">综合总评</div>
              <div class="interp-text">{{ result.interpretation.summary }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 历史记录 Tab -->
    <div v-show="activeTab === 'history'">
      <div class="result-card">
        <div class="panel-title">历史记录</div>
        <div v-if="historyLoading" style="text-align:center;padding:40px 0;">
          <el-icon class="is-loading" :size="24"><Loading /></el-icon>
          <p style="color:#909399;margin-top:8px;">加载中...</p>
        </div>
        <div v-else-if="historyList.length === 0" class="history-empty">
          <div class="history-empty-icon">🔮</div>
          <div class="history-empty-text">还没有排盘记录</div>
          <div class="history-empty-sub">切换到"排盘"创建命盘</div>
        </div>
        <div v-else class="history-list">
          <div
            v-for="item in historyList"
            :key="item.id"
            class="history-item"
            @click="loadHistoryDetail(item.id)"
          >
            <div class="history-item-left">
              <div class="history-item-name">{{ item.name || '匿名' }} · {{ item.gender }}</div>
              <div class="history-item-meta">
                <span>{{ item.birthDate }}</span>
                <span class="history-item-dot">·</span>
                <span>{{ item.yearGanzhi }}年</span>
                <span class="history-item-dot">·</span>
                <span>命宫{{ item.mingGong }}</span>
                <span class="history-item-dot">·</span>
                <span>{{ item.mainStar }}</span>
              </div>
            </div>
            <div class="history-item-right">
              <div class="history-item-time">{{ formatHistoryTime(item.createdAt) }}</div>
              <el-button size="small" type="danger" text @click.stop="handleDeleteHistory(item.id)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
        <div v-if="historyTotal > historyList.length" class="history-more">
          <el-button text @click="loadMoreHistory">加载更多</el-button>
        </div>
      </div>
    </div>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { calculateZiwei, searchCities, getZiweiHistory, getZiweiHistoryDetail, deleteZiweiHistory, saveZiweiSession } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { EditPen, Compass, MagicStick, Clock, Delete, Loading } from '@element-plus/icons-vue'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'
import { showQuotaDialog as openQuotaShopDialog } from '../../utils/quotaDialog'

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

const activeTab = ref('input')
const loading = ref(false)
const result = ref(null)

const now = new Date()
const form = ref({
  name: '',
  gender: '男',
  year: now.getFullYear(),
  month: now.getMonth() + 1,
  day: now.getDate(),
  hour: 12,
  longitude: 120,
  region: '',
})

// 城市搜索
const cityOptions = ref([])
const citySearchLoading = ref(false)
let citySearchTimer = null

const searchCityOptions = (query) => {
  clearTimeout(citySearchTimer)
  if (!query) { cityOptions.value = []; return }
  citySearchTimer = setTimeout(async () => {
    citySearchLoading.value = true
    try {
      const res = await searchCities({ keyword: query })
      if (res.code === 200) cityOptions.value = res.data || []
    } catch {} finally {
      citySearchLoading.value = false
    }
  }, 300)
}

const onCitySelected = (label) => {
  const city = cityOptions.value.find(c => c.label === label)
  if (city) {
    form.value.longitude = city.lng
  } else {
    form.value.longitude = 120
  }
}

const yearOptions = computed(() => {
  const years = []
  for (let y = 2100; y >= 1900; y--) years.push(y)
  return years
})

const chartLayout = computed(() => {
  if (!result.value?.gongData) return []

  const gongMap = {}
  result.value.gongData.forEach(g => {
    gongMap[g.gongZhiIdx] = g
  })

  const positions = [
    { pos: 'si', zhi: 5 }, { pos: 'wu', zhi: 6 }, { pos: 'wei', zhi: 7 }, { pos: 'shen', zhi: 8 },
    { pos: 'chen', zhi: 4 }, { pos: 'center', zhi: -1 }, { pos: 'empty1', zhi: -2 }, { pos: 'you', zhi: 9 },
    { pos: 'mao', zhi: 3 }, { pos: 'empty2', zhi: -3 }, { pos: 'empty3', zhi: -4 }, { pos: 'xu', zhi: 10 },
    { pos: 'yin', zhi: 2 }, { pos: 'chou', zhi: 1 }, { pos: 'zi', zhi: 0 }, { pos: 'hai', zhi: 11 },
  ]

  return positions.map(p => ({
    pos: p.pos,
    data: p.zhi >= 0 ? gongMap[p.zhi] || null : null,
  }))
})

function huaLabel(type) {
  return { lu: '禄', quan: '权', ke: '科', ji: '忌' }[type] || ''
}

async function handleCalculate() {
  loading.value = true
  try {
    const res = await calculateZiwei({ ...form.value, birthType: 'solar' })
    if (res.code === 200) {
      result.value = res.data
      activeTab.value = 'result'
      ElMessage.success('排盘成功')
    } else if (/额度|429|上限/.test(res.msg)) {
      openQuotaShopDialog(res.msg)
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    loading.value = false
  }
}

// --- 历史记录 ---
const historyList = ref([])
const historyLoading = ref(false)
const historyTotal = ref(0)
const historyPage = ref(1)
const currentHistoryId = ref(null)
const aiSession = ref(null)

const switchToHistory = () => {
  activeTab.value = 'history'
  if (historyList.value.length === 0) loadHistory()
}

const loadHistory = async () => {
  historyLoading.value = true
  try {
    const res = await getZiweiHistory({ page: historyPage.value, pageSize: 20 })
    if (res.code === 200) {
      historyList.value = res.data.list
      historyTotal.value = res.data.total
    }
  } finally {
    historyLoading.value = false
  }
}

const loadMoreHistory = async () => {
  historyPage.value++
  try {
    const res = await getZiweiHistory({ page: historyPage.value, pageSize: 20 })
    if (res.code === 200) {
      historyList.value.push(...res.data.list)
      historyTotal.value = res.data.total
    }
  } catch {}
}

const loadHistoryDetail = async (id) => {
  try {
    const res = await getZiweiHistoryDetail(id)
    if (res.code === 200) {
      currentHistoryId.value = id
      const d = res.data
      // 将历史数据映射到 result 结构
      result.value = {
        name: d.name,
        gender: d.gender,
        solar: { year: d.birth.year, month: d.birth.month, day: d.birth.day, hour: d.birth.hour, minute: d.birth.minute || 0 },
        lunar: {},
        hourZhi: '',
        yearGanZhi: d.yearGanzhi,
        mingGong: d.mingGong,
        shenGong: d.shenGong,
        wuxingJu: d.wuxingJu,
        mainStar: d.mainStar,
        gongData: d.gongData,
        daxian: d.daxian,
        sihua: d.sihua,
        interpretation: d.interpretation,
        region: d.region,
        longitude: d.longitude,
        latitude: d.latitude,
        historyId: d.id,
      }
      aiSession.value = d.aiSession
      activeTab.value = 'result'
    } else {
      ElMessage.error(res.msg || '加载失败')
    }
  } catch (e) {
    ElMessage.error('加载失败')
  }
}

const handleDeleteHistory = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除这条排盘记录？', '提示', { type: 'warning' })
    const res = await deleteZiweiHistory(id)
    if (res.code === 200) {
      historyList.value = historyList.value.filter(h => h.id !== id)
      historyTotal.value--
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
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  return `${d.getMonth() + 1}/${d.getDate()}`
}
</script>

<style scoped>
.ziwei-page {
  display: flex;
  flex-direction: column;
}

.mobile-ziwei-shell {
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

.tab:hover {
  color: #409eff;
}

.tab.active {
  color: #409eff;
  border-bottom-color: #409eff;
}

.form-card,
.result-card {
  background: #fff;
  border-radius: 12px;
  padding: 28px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  margin-bottom: 20px;
}

.card-header {
  margin-bottom: 24px;
}

.card-title {
  font-size: 18px;
  font-weight: 700;
  color: #1d1d1f;
}

.card-desc {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}

.form-section {
  margin-bottom: 20px;
  padding: 20px;
  background: #f8f9fb;
  border-radius: 10px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
  padding-left: 10px;
  border-left: 3px solid #409eff;
}

.radio-group {
  width: 100%;
}

.radio-group :deep(.el-radio-button) {
  flex: 1;
}

.radio-group :deep(.el-radio-button__inner) {
  width: 100%;
}

.form-actions {
  text-align: center;
  padding-top: 8px;
}

.submit-btn {
  padding: 12px 48px;
  font-size: 16px;
  border-radius: 8px;
}

.result-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.result-name {
  font-size: 20px;
  font-weight: 700;
  color: #1d1d1f;
}

.result-meta {
  display: flex;
  gap: 8px;
}

.date-info {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa, #e8ecf1);
  border-radius: 10px;
}

.date-item {
  text-align: center;
  flex: 1;
}

.date-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
  font-weight: 500;
}

.date-value {
  font-size: 15px;
  color: #303133;
  font-weight: 600;
}

.date-divider {
  width: 1px;
  height: 36px;
  background: #dcdfe6;
}

.panel-title {
  font-size: 16px;
  font-weight: 700;
  color: #1d1d1f;
  margin-bottom: 20px;
  text-align: center;
}

.chart-scroll {
  overflow-x: auto;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(4, 1fr);
  gap: 2px;
  background: #303133;
  border-radius: 8px;
  overflow: hidden;
  max-width: 800px;
  margin: 0 auto;
  aspect-ratio: 1;
}

.chart-cell {
  background: #fff;
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 0;
  position: relative;
}

.chart-cell.ming-gong {
  background: #fff8f0;
}

.chart-cell.shen-gong {
  background: #f0f8ff;
}

.chart-center {
  grid-column: 2 / 4;
  grid-row: 2 / 4;
  background: linear-gradient(135deg, #f8f9fb, #e8ecf1);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.center-name {
  font-size: 18px;
  font-weight: 700;
  color: #1d1d1f;
  margin-bottom: 8px;
}

.center-info {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
}

.cell-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.cell-gong-name {
  font-size: 11px;
  font-weight: 600;
  color: #409eff;
}

.cell-ganzhi {
  font-size: 10px;
  color: #909399;
}

.cell-stars {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  flex: 1;
  align-content: flex-start;
}

.star-tag {
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 600;
  white-space: nowrap;
}

.star-tag.ziwei { background: #fef3cd; color: #a16207; }
.star-tag.tianfu { background: #dcf8e8; color: #16a34a; }
.star-tag.fu { background: #e8eaed; color: #475569; }
.star-tag.hua-lu { background: #dcfce7; color: #15803d; }
.star-tag.hua-quan { background: #dbeafe; color: #1d4ed8; }
.star-tag.hua-ke { background: #f3e8ff; color: #7c3aed; }
.star-tag.hua-ji { background: #fee2e2; color: #dc2626; }

.star-tag sup {
  font-size: 8px;
  margin-left: 1px;
}

.cell-zhi {
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #606266;
  margin-top: 2px;
}

.daxian-scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 12px;
}

.daxian-item {
  flex-shrink: 0;
  text-align: center;
  padding: 14px 16px;
  background: #f8f9fb;
  border-radius: 10px;
  min-width: 90px;
}

.dx-name {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.dx-gz {
  font-size: 18px;
  font-weight: 800;
  color: #1d1d1f;
  margin-bottom: 4px;
}

.dx-age {
  font-size: 11px;
  color: #409eff;
  font-weight: 600;
}

.dx-year {
  font-size: 10px;
  color: #b0b0b0;
}

.interp-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.interp-item {
  display: flex;
  gap: 16px;
  padding: 20px;
  background: #f8f9fb;
  border-radius: 10px;
}

.interp-icon {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
  background: linear-gradient(135deg, #2563eb, #60a5fa);
}

.interp-content {
  flex: 1;
}

.interp-title {
  font-size: 15px;
  font-weight: 700;
  color: #1d1d1f;
  margin-bottom: 8px;
}

.interp-text {
  font-size: 14px;
  color: #4b5563;
  line-height: 1.7;
}

@media (max-width: 768px) {
  .ziwei-page {
    background: #120d1a;
    margin: -24px;
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px));
    min-height: 100dvh;
  }

  .mobile-ziwei-shell {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 12px;
  }

  .mobile-ziwei-hero {
    padding: 18px 18px 16px;
    border-radius: 26px;
    background:
      radial-gradient(circle at top right, rgba(201, 169, 110, 0.16), transparent 34%),
      linear-gradient(145deg, #171222 0%, #1d172c 58%, #251d37 100%);
    border: 1px solid #2d2540;
    box-shadow: 0 22px 42px rgba(0, 0, 0, 0.28);
    color: #fff;
  }

  .mobile-ziwei-eyebrow {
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

  .mobile-ziwei-hero h1 {
    margin: 10px 0 8px;
    font-size: 24px;
    line-height: 1.18;
  }

  .mobile-ziwei-hero p {
    margin: 0;
    color: #9b93b5;
    font-size: 13px;
    line-height: 1.7;
  }

  .mobile-ziwei-switch {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .mobile-ziwei-pill {
    min-height: 46px;
    border: 1px solid #2d2540;
    border-radius: 18px;
    background: #1a1428;
    color: #9b93b5;
    font-size: 14px;
    font-weight: 700;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
  }

  .mobile-ziwei-pill--active {
    background: linear-gradient(135deg, #c9a96e, #8b7348);
    border-color: #c9a96e;
    color: #120d1a;
  }

  .tabs {
    display: none;
  }

  .form-card,
  .result-card {
    padding: 18px 16px;
    border-radius: 24px;
    background: #1a1428;
    border: 1px solid #2d2540;
    box-shadow: 0 18px 34px rgba(0, 0, 0, 0.24);
  }

  .form-section {
    padding: 16px 12px;
    border-radius: 18px;
    background: #171222;
  }

  .submit-btn {
    width: 100%;
    border-radius: 18px;
    padding: 14px 24px;
    background: linear-gradient(135deg, #c9a96e, #8b7348);
    border: none;
    color: #120d1a;
  }

  .chart-grid {
    min-width: 520px;
  }

  .date-info {
    flex-wrap: wrap;
    gap: 12px;
    padding: 16px;
    border-radius: 18px;
    background: #171222;
  }

  .date-divider {
    display: none;
  }

  .result-top {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }

  .daxian-scroll {
    gap: 12px;
    scroll-snap-type: x proximity;
  }

  .daxian-item {
    min-width: 110px;
    border-radius: 18px;
    scroll-snap-align: start;
    background: #171222;
    border: 1px solid #2d2540;
  }

  .interp-item {
    padding: 16px;
    border-radius: 18px;
    background: #171222;
  }
}

/* 历史记录 */
.history-empty {
  text-align: center;
  padding: 48px 0;
}

.history-empty-icon {
  font-size: 40px;
  margin-bottom: 12px;
}

.history-empty-text {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.history-empty-sub {
  font-size: 13px;
  color: #909399;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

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

.history-item:hover {
  background: #eef1f6;
}

.history-item-left {
  flex: 1;
  min-width: 0;
}

.history-item-name {
  font-size: 14px;
  font-weight: 600;
  color: #1d1d1f;
  margin-bottom: 4px;
}

.history-item-meta {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-item-dot {
  margin: 0 4px;
}

.history-item-right {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  margin-left: 12px;
}

.history-item-time {
  font-size: 12px;
  color: #b0b0b0;
  white-space: nowrap;
}

.history-more {
  text-align: center;
  padding-top: 12px;
}

@media (max-width: 768px) {
  .history-item {
    padding: 12px 14px;
    background: #171222;
    border: 1px solid #2d2540;
    border-radius: 14px;
  }

  .history-item:hover {
    background: #1d172c;
  }

  .history-item-name {
    color: #e8e4f0;
  }

  .history-item-meta {
    color: #9b93b5;
  }

  .history-item-time {
    color: #6b5f80;
  }

  .history-empty-text {
    color: #e8e4f0;
  }

  .history-empty-sub {
    color: #9b93b5;
  }
}
</style>
