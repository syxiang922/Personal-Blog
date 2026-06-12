<template>
  <div class="ziwei-page">
    <section class="ziwei-hero">
      <div class="ziwei-hero__badge">✦</div>
      <div class="ziwei-hero__title">紫微斗数</div>
      <p class="ziwei-hero__subtitle">天下第一神数，洞悉您的先天格局与后天运势</p>
      <button type="button" class="quick-fill-btn" @click="fillDemoData">快速填写</button>
    </section>

    <div class="ziwei-tabs">
      <button type="button" :class="['ziwei-tab', { 'ziwei-tab--active': activeTab === 'input' }]" @click="activeTab = 'input'">
        排盘
      </button>
      <button v-if="result" type="button" :class="['ziwei-tab', { 'ziwei-tab--active': activeTab === 'result' }]" @click="activeTab = 'result'">
        命盘
      </button>
      <button type="button" :class="['ziwei-tab', { 'ziwei-tab--active': activeTab === 'history' }]" @click="switchToHistory">
        历史
      </button>
    </div>

    <section v-show="activeTab === 'input'" class="ziwei-input">
      <div class="timeline-form">
        <div v-for="section in sections" :key="section.step" class="timeline-row">
          <div class="timeline-step">
            <div class="timeline-step__dot">{{ section.step }}</div>
            <div class="timeline-step__line"></div>
          </div>

          <div class="timeline-panel">
            <div class="panel-heading">
              <h3>{{ section.title }}</h3>
              <p>{{ section.desc }}</p>
            </div>

            <template v-if="section.step === '01'">
              <div class="field-grid field-grid--two">
                <label class="field-block">
                  <span class="field-label">姓名</span>
                  <el-input v-model="form.name" placeholder="请输入姓名" size="large" />
                </label>

                <label class="field-block">
                  <span class="field-label">性别</span>
                  <el-select v-model="form.gender" placeholder="选择性别" size="large">
                    <el-option label="男" value="男" />
                    <el-option label="女" value="女" />
                  </el-select>
                </label>
              </div>

              <div class="field-grid field-grid--three">
                <label class="field-block">
                  <span class="field-label">出生年份</span>
                  <el-select v-model="form.year" filterable placeholder="选择年份" size="large">
                    <el-option v-for="y in yearOptions" :key="y" :label="`${y} 年`" :value="y" />
                  </el-select>
                </label>

                <label class="field-block">
                  <span class="field-label">出生月份</span>
                  <el-select v-model="form.month" placeholder="选择月份" size="large">
                    <el-option v-for="m in 12" :key="m" :label="`${m} 月`" :value="m" />
                  </el-select>
                </label>

                <label class="field-block">
                  <span class="field-label">出生日期</span>
                  <el-select v-model="form.day" placeholder="选择日期" size="large">
                    <el-option v-for="d in 31" :key="d" :label="`${d} 日`" :value="d" />
                  </el-select>
                </label>
              </div>

              <div class="choice-row">
                <div class="field-label">时间类型</div>
                <div class="choice-group">
                  <button
                    v-for="item in timeTypeOptions"
                    :key="item.value"
                    type="button"
                    :class="['choice-chip', { 'choice-chip--active': timeType === item.value }]"
                    @click="timeType = item.value"
                  >
                    {{ item.label }}
                  </button>
                </div>
              </div>

              <template v-if="timeType === 'standard-mainland'">
                <div class="field-grid field-grid--three">
                  <label class="field-block">
                    <span class="field-label">出生时辰</span>
                    <div class="double-select">
                      <el-select v-model="form.hour" placeholder="时辰" size="large">
                        <el-option v-for="hour in hourOptions" :key="hour.value" :label="hour.label" :value="hour.value" />
                      </el-select>
                      <el-select v-model="form.minute" placeholder="分钟" size="large">
                        <el-option
                          v-for="minute in minuteOptions"
                          :key="minute"
                          :label="`${String(minute).padStart(2, '0')} 分`"
                          :value="minute"
                        />
                      </el-select>
                    </div>
                  </label>

                  <label class="field-block">
                    <span class="field-label">出生城市</span>
                    <CityCascader v-model="form.region" @cityChange="onMainlandCityChange" placeholder="选择出生城市" />
                  </label>
                </div>
              </template>

              <template v-else-if="timeType === 'standard-oversea'">
                <div class="field-grid field-grid--three">
                  <label class="field-block">
                    <span class="field-label">出生钟表时间</span>
                    <div class="double-select">
                      <el-select v-model="form.hour" placeholder="时" size="large">
                        <el-option v-for="hour in hourOptions" :key="hour.value" :label="hour.label" :value="hour.value" />
                      </el-select>
                      <el-select v-model="form.minute" placeholder="分" size="large">
                        <el-option
                          v-for="minute in minuteOptions"
                          :key="minute"
                          :label="`${String(minute).padStart(2, '0')} 分`"
                          :value="minute"
                        />
                      </el-select>
                    </div>
                  </label>

                  <label class="field-block">
                    <span class="field-label">出生城市</span>
                    <el-input v-model="form.region" placeholder="输入国家或地区+城市，例如：美国纽约" size="large" />
                  </label>
                </div>
                <p class="field-hint">请输入国家或地区+城市，例如：美国纽约、日本东京、英国伦敦</p>
              </template>

              <template v-else>
                <div class="field-grid field-grid--three">
                  <label class="field-block">
                    <span class="field-label">出生时辰（真太阳时）</span>
                    <el-select v-model="form.trueSolarShichen" placeholder="选择时辰" size="large">
                      <el-option v-for="sc in shichenOptions" :key="sc.value" :label="sc.label" :value="sc.value" />
                    </el-select>
                  </label>
                </div>
              </template>
            </template>

            <template v-else-if="section.step === '02'">
              <div class="report-cards">
                <button
                  v-for="item in reportStyleOptions"
                  :key="item.value"
                  type="button"
                  :class="['report-card', { 'report-card--active': reportStyle === item.value }]"
                  @click="reportStyle = item.value"
                >
                  <strong>{{ item.title }}</strong>
                  <span>{{ item.desc }}</span>
                </button>
              </div>
            </template>

            <template v-else>
              <div class="choice-group">
                <button
                  v-for="item in reportTypeOptions"
                  :key="item.value"
                  type="button"
                  :class="['choice-chip', { 'choice-chip--active': reportType === item.value }]"
                  @click="reportType = item.value"
                >
                  {{ item.label }}
                </button>
              </div>

              <div class="form-actions">
                <el-button type="primary" class="submit-btn" :loading="loading" @click="handleCalculate">
                  开始解析
                </el-button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </section>

    <section v-if="activeTab === 'result' && result" class="result-stack">
      <div class="result-card result-card--summary">
        <div class="result-summary__title">{{ result.name || '紫微命盘' }}</div>
        <div class="result-summary__tags">
          <span>{{ result.gender }}</span>
          <span>{{ result.wuxingJu.label }}</span>
          <span>{{ result.yearGanZhi }}年</span>
        </div>
        <div class="result-summary__meta">
          <div>
            <small>阳历</small>
            <strong>{{ result.solar.year }}年{{ result.solar.month }}月{{ result.solar.day }}日 {{ result.hourZhi }}时</strong>
          </div>
          <div>
            <small>农历</small>
            <strong>{{ result.lunar.year }}年{{ result.lunar.month }}月{{ result.lunar.day }}日</strong>
          </div>
          <div>
            <small>命宫</small>
            <strong>{{ result.mingGong.zhi }} · {{ result.wuxingJu.label }}</strong>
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
            <div class="interp-icon">总</div>
            <div class="interp-content">
              <div class="interp-title">综合总评</div>
              <div class="interp-text">{{ result.interpretation.summary }}</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section v-show="activeTab === 'history'" class="result-card">
      <div class="panel-title">历史记录</div>
      <div v-if="historyLoading" class="history-loading">
        <el-icon class="is-loading" :size="24"><Loading /></el-icon>
        <p>加载中...</p>
      </div>
      <div v-else-if="historyList.length === 0" class="history-empty">
        <div class="history-empty-icon">◎</div>
        <div class="history-empty-text">还没有排盘记录</div>
        <div class="history-empty-sub">先去排一次命盘，这里就会沉淀你的历史结果</div>
      </div>
      <div v-else class="history-list">
        <div v-for="item in historyList" :key="item.id" class="history-item" @click="loadHistoryDetail(item.id)">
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
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Loading } from '@element-plus/icons-vue'
import {
  calculateZiwei,
  deleteZiweiHistory,
  getZiweiHistory,
  getZiweiHistoryDetail,
  searchCities,
} from '../../api'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'
import CityCascader from '../../components/CityCascader.vue'
import { showQuotaDialog as openQuotaShopDialog } from '../../utils/quotaDialog'

const activeTab = ref('input')
const loading = ref(false)
const result = ref(null)
const timeType = ref('standard-mainland')
const reportStyle = ref('trinity')
const reportType = ref('natal')

const now = new Date()
const form = ref({
  name: '',
  gender: '男',
  year: now.getFullYear(),
  month: now.getMonth() + 1,
  day: now.getDate(),
  hour: 12,
  minute: 0,
  longitude: 120,
  region: '',
  trueSolarShichen: '',
})

const shichenOptions = [
  { value: '早子', label: '早子时（23:00-00:00）' },
  { value: '晚子', label: '晚子时（00:00-01:00）' },
  { value: '丑', label: '丑时（01:00-03:00）' },
  { value: '寅', label: '寅时（03:00-05:00）' },
  { value: '卯', label: '卯时（05:00-07:00）' },
  { value: '辰', label: '辰时（07:00-09:00）' },
  { value: '巳', label: '巳时（09:00-11:00）' },
  { value: '午', label: '午时（11:00-13:00）' },
  { value: '未', label: '未时（13:00-15:00）' },
  { value: '申', label: '申时（15:00-17:00）' },
  { value: '酉', label: '酉时（17:00-19:00）' },
  { value: '戌', label: '戌时（19:00-21:00）' },
  { value: '亥', label: '亥时（21:00-23:00）' },
]

const shichenTable = [
  { name: '子时', time: '23:00 - 01:00' },
  { name: '丑时', time: '01:00 - 03:00' },
  { name: '寅时', time: '03:00 - 05:00' },
  { name: '卯时', time: '05:00 - 07:00' },
  { name: '辰时', time: '07:00 - 09:00' },
  { name: '巳时', time: '09:00 - 11:00' },
  { name: '午时', time: '11:00 - 13:00' },
  { name: '未时', time: '13:00 - 15:00' },
  { name: '申时', time: '15:00 - 17:00' },
  { name: '酉时', time: '17:00 - 19:00' },
  { name: '戌时', time: '19:00 - 21:00' },
  { name: '亥时', time: '21:00 - 23:00' },
]

const sections = [
  { step: '01', title: '填写出生信息', desc: '输入基础资料与出生地点，用于生成排盘依据。' },
  { step: '02', title: '选择解读流派', desc: '输入信息相同，仅切换报告视角。' },
  { step: '03', title: '报告类型', desc: '先从本命盘开始，后面再看大限与流年。' },
]

const timeTypeOptions = [
  { value: 'standard-mainland', label: '中国大陆钟表时间' },
  { value: 'standard-oversea', label: '中国大陆以外钟表时间' },
  { value: 'solar', label: '真太阳时' },
]

const reportStyleOptions = [
  { value: 'trinity', title: '三合派报告', desc: '格局结构 · 性情底色' },
  { value: 'flying-star', title: '飞星派报告', desc: '飞星四化 · 阶段变化' },
]

const reportTypeOptions = [
  { value: 'natal', label: '本命盘报告' },
  { value: 'decade', label: '10年大限报告' },
  { value: 'yearly', label: '流年报告' },
]

const cityOptions = ref([])
const citySearchLoading = ref(false)
const provinceLabel = computed(() => {
  const match = cityOptions.value.find(item => item.label === form.value.region)
  if (!match?.label) return '选择城市后自动带出'
  return match.label.split(/[\s-]/)[0] || '已匹配'
})

let citySearchTimer = null

const searchCityOptions = query => {
  clearTimeout(citySearchTimer)
  if (!query) {
    cityOptions.value = []
    return
  }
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

const onCitySelected = label => {
  const city = cityOptions.value.find(item => item.label === label)
  form.value.longitude = city?.lng || 120
}

const onMainlandCityChange = ({ lng }) => {
  if (lng) form.value.longitude = lng
}

const yearOptions = computed(() => {
  const years = []
  for (let y = 2100; y >= 1900; y -= 1) years.push(y)
  return years
})

const hourOptions = Array.from({ length: 24 }, (_, index) => ({
  value: index,
  label: `${String(index).padStart(2, '0')} 时`,
}))

const minuteOptions = Array.from({ length: 60 }, (_, minute) => minute)

const chartLayout = computed(() => {
  if (!result.value?.gongData) return []

  const gongMap = {}
  result.value.gongData.forEach(item => {
    gongMap[item.gongZhiIdx] = item
  })

  const positions = [
    { pos: 'si', zhi: 5 }, { pos: 'wu', zhi: 6 }, { pos: 'wei', zhi: 7 }, { pos: 'shen', zhi: 8 },
    { pos: 'chen', zhi: 4 }, { pos: 'center', zhi: -1 }, { pos: 'empty1', zhi: -2 }, { pos: 'you', zhi: 9 },
    { pos: 'mao', zhi: 3 }, { pos: 'empty2', zhi: -3 }, { pos: 'empty3', zhi: -4 }, { pos: 'xu', zhi: 10 },
    { pos: 'yin', zhi: 2 }, { pos: 'chou', zhi: 1 }, { pos: 'zi', zhi: 0 }, { pos: 'hai', zhi: 11 },
  ]

  return positions.map(position => ({
    pos: position.pos,
    data: position.zhi >= 0 ? gongMap[position.zhi] || null : null,
  }))
})

function huaLabel(type) {
  return { lu: '禄', quan: '权', ke: '科', ji: '忌' }[type] || ''
}

const fillDemoData = () => {
  form.value = {
    ...form.value,
    name: '青岚',
    gender: '女',
    year: 1998,
    month: 8,
    day: 16,
    hour: 9,
    region: '广东省 深圳市',
    longitude: 114.0579,
  }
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

const historyList = ref([])
const historyLoading = ref(false)
const historyTotal = ref(0)
const historyPage = ref(1)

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
  historyPage.value += 1
  try {
    const res = await getZiweiHistory({ page: historyPage.value, pageSize: 20 })
    if (res.code === 200) {
      historyList.value.push(...res.data.list)
      historyTotal.value = res.data.total
    }
  } catch {}
}

const loadHistoryDetail = async id => {
  try {
    const res = await getZiweiHistoryDetail(id)
    if (res.code === 200) {
      const data = res.data
      result.value = {
        name: data.name,
        gender: data.gender,
        solar: { year: data.birth.year, month: data.birth.month, day: data.birth.day, hour: data.birth.hour, minute: data.birth.minute || 0 },
        lunar: {},
        hourZhi: '',
        yearGanZhi: data.yearGanzhi,
        mingGong: data.mingGong,
        shenGong: data.shenGong,
        wuxingJu: data.wuxingJu,
        mainStar: data.mainStar,
        gongData: data.gongData,
        daxian: data.daxian,
        sihua: data.sihua,
        interpretation: data.interpretation,
        region: data.region,
        longitude: data.longitude,
        latitude: data.latitude,
        historyId: data.id,
      }
      activeTab.value = 'result'
    } else {
      ElMessage.error(res.msg || '加载失败')
    }
  } catch {
    ElMessage.error('加载失败')
  }
}

const handleDeleteHistory = async id => {
  try {
    await ElMessageBox.confirm('确定删除这条排盘记录吗？', '提示', { type: 'warning' })
    const res = await deleteZiweiHistory(id)
    if (res.code === 200) {
      historyList.value = historyList.value.filter(item => item.id !== id)
      historyTotal.value -= 1
      ElMessage.success('已删除')
    }
  } catch {}
}

const formatHistoryTime = value => {
  if (!value) return ''
  const date = new Date(value)
  const current = new Date()
  const diff = current - date
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  return `${date.getMonth() + 1}/${date.getDate()}`
}
</script>

<style scoped>
.ziwei-page {
  color: #4f8578;
}

.ziwei-hero {
  position: relative;
  padding: 12px 0 18px;
  text-align: center;
}

.ziwei-hero__badge {
  width: 34px;
  height: 34px;
  margin: 0 auto 12px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #c8ddd5;
  color: #5d9a8b;
  background: #f4faf7;
}

.ziwei-hero__title {
  font-size: 34px;
  font-weight: 700;
  letter-spacing: 0.34em;
  color: #4f8578;
}

.ziwei-hero__subtitle {
  margin: 14px 0 0;
  color: #99b4aa;
  font-size: 16px;
}

.quick-fill-btn {
  position: absolute;
  right: 18px;
  top: 48px;
  min-width: 92px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid #d8e4da;
  background: #fff;
  color: #5e9185;
  font-weight: 700;
  cursor: pointer;
}

.ziwei-tabs {
  display: none;
}

.timeline-form {
  max-width: 980px;
  margin: 0 auto;
}

.timeline-row {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr);
  gap: 26px;
}

.timeline-step {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.timeline-step__dot {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eef7f2;
  border: 1px solid #d7e6de;
  color: #4e887a;
  font-weight: 700;
}

.timeline-step__line {
  width: 1px;
  flex: 1;
  min-height: 156px;
  background: #dbe8e1;
  margin-top: 8px;
}

.timeline-row:last-child .timeline-step__line {
  display: none;
}

.timeline-panel {
  padding-bottom: 24px;
}

.panel-heading {
  margin-bottom: 18px;
}

.panel-heading h3 {
  margin: 0 0 6px;
  color: #4f8578;
  font-size: 24px;
}

.panel-heading p {
  margin: 0;
  color: #9db3aa;
  font-size: 14px;
}

.field-grid {
  display: grid;
  gap: 14px;
  margin-bottom: 16px;
}

.field-grid--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.field-grid--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.double-select {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  color: #6f958b;
  font-size: 15px;
  font-weight: 700;
}

.choice-row {
  margin-bottom: 16px;
}

.choice-group {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.choice-chip,
.report-card {
  border: 1px solid #d8e4da;
  background: #fff;
  color: #527f74;
  cursor: pointer;
}

.choice-chip {
  min-height: 42px;
  padding: 0 16px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 700;
}

.choice-chip--active {
  border-color: #5f9f8f;
  background: linear-gradient(135deg, #5f9f8f, #d2b977);
  color: #fff;
  box-shadow: 0 14px 28px rgba(95, 159, 143, 0.18);
}

.report-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.report-card {
  min-height: 82px;
  padding: 18px 20px;
  border-radius: 14px;
  text-align: left;
}

.report-card strong {
  display: block;
  margin-bottom: 8px;
  font-size: 16px;
}

.report-card span {
  font-size: 13px;
  color: #9dafaa;
}

.report-card--active {
  border-color: #5f9f8f;
  background: linear-gradient(135deg, #5f9f8f, #d2b977);
  box-shadow: 0 16px 32px rgba(95, 159, 143, 0.22);
}

.report-card--active strong,
.report-card--active span {
  color: #fff;
}

.field-hint {
  margin: -8px 0 18px;
  color: #99b4aa;
  font-size: 13px;
}

.shichen-table {
  margin-top: 18px;
  padding: 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid #e3eee8;
}

.shichen-table__title {
  margin-bottom: 14px;
  color: #4f8578;
  font-size: 14px;
  font-weight: 700;
  text-align: center;
}

.shichen-table__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.shichen-table__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 8px;
  border-radius: 10px;
  background: #f7fbf8;
  border: 1px solid #e2ede7;
}

.shichen-table__name {
  color: #4f8578;
  font-size: 14px;
  font-weight: 700;
}

.shichen-table__time {
  color: #99b4aa;
  font-size: 12px;
}

.form-actions {
  margin-top: 18px;
  text-align: center;
}

.submit-btn {
  min-width: 180px;
  height: 46px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #5f9f8f, #d2b977);
  box-shadow: 0 16px 32px rgba(95, 159, 143, 0.2);
}

.result-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.result-card {
  padding: 24px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid #e3eee8;
  box-shadow: 0 18px 38px rgba(188, 214, 205, 0.18);
}

.result-card--summary {
  background: linear-gradient(135deg, #fbf7ff, #ffffff);
}

.result-summary__title {
  font-size: 28px;
  font-weight: 700;
  color: #4f8578;
}

.result-summary__tags {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.result-summary__tags span {
  min-height: 34px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: #eef7f2;
  color: #4f8578;
  font-weight: 700;
}

.result-summary__meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}

.result-summary__meta div {
  padding: 18px;
  border-radius: 18px;
  background: #fff;
  border: 1px solid #e4eee8;
}

.result-summary__meta small {
  display: block;
  margin-bottom: 8px;
  color: #9cb4ab;
}

.result-summary__meta strong {
  color: #4f8578;
  line-height: 1.6;
}

.panel-title {
  margin-bottom: 18px;
  color: #4f8578;
  font-size: 20px;
  font-weight: 700;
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
  background: #d8e7e0;
  border-radius: 20px;
  overflow: hidden;
  max-width: 840px;
  margin: 0 auto;
  aspect-ratio: 1;
}

.chart-cell {
  background: #fff;
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.chart-cell.ming-gong {
  background: #f8f0ff;
}

.chart-cell.shen-gong {
  background: #f4f9ff;
}

.chart-center {
  grid-column: 2 / 4;
  grid-row: 2 / 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f6fbf8, #ffffff);
}

.center-name {
  color: #4f8578;
  font-size: 22px;
  font-weight: 700;
}

.center-info {
  margin-top: 8px;
  color: #91a99f;
}

.cell-header {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}

.cell-gong-name {
  color: #4f8578;
  font-size: 11px;
  font-weight: 700;
}

.cell-ganzhi {
  color: #9ab1a8;
  font-size: 10px;
}

.cell-stars {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  flex: 1;
  align-content: flex-start;
  margin: 4px 0;
}

.star-tag {
  padding: 1px 4px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
}

.star-tag.ziwei { background: #edf7f3; color: #4f8578; }
.star-tag.tianfu { background: #edf9ef; color: #16934b; }
.star-tag.fu { background: #eef0f4; color: #566273; }
.star-tag.hua-lu { background: #dcfce7; color: #15803d; }
.star-tag.hua-quan { background: #dbeafe; color: #1d4ed8; }
.star-tag.hua-ke { background: #f3e8ff; color: #7c3aed; }
.star-tag.hua-ji { background: #fee2e2; color: #dc2626; }

.cell-zhi {
  color: #6f958b;
  font-size: 12px;
  font-weight: 700;
  text-align: center;
}

.daxian-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
}

.daxian-item {
  min-width: 110px;
  padding: 16px;
  border-radius: 18px;
  background: #f7fbf8;
  border: 1px solid #e2ede7;
  text-align: center;
}

.dx-name {
  color: #98afa7;
  font-size: 12px;
}

.dx-gz {
  margin: 6px 0;
  color: #4f8578;
  font-size: 20px;
  font-weight: 800;
}

.dx-age {
  color: #5e9185;
  font-size: 12px;
  font-weight: 700;
}

.dx-year {
  margin-top: 4px;
  color: #a7b8b2;
  font-size: 11px;
}

.interp-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.interp-item {
  display: flex;
  gap: 16px;
  padding: 18px;
  border-radius: 20px;
  background: #f7fbf8;
}

.interp-icon {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #5f9f8f, #d2b977);
  color: #fff;
  font-weight: 700;
  flex-shrink: 0;
}

.interp-title {
  margin-bottom: 8px;
  color: #4f8578;
  font-size: 16px;
  font-weight: 700;
}

.interp-text {
  color: #68847c;
  line-height: 1.8;
}

.history-loading,
.history-empty {
  padding: 42px 0;
  text-align: center;
}

.history-loading p,
.history-empty-sub {
  color: #9fb2ab;
}

.history-empty-icon {
  margin-bottom: 12px;
  color: #7ca497;
  font-size: 36px;
}

.history-empty-text {
  color: #4f8578;
  font-weight: 700;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-item {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
  padding: 16px 18px;
  border-radius: 18px;
  background: #f7fbf8;
  cursor: pointer;
}

.history-item-name {
  color: #4f8578;
  font-weight: 700;
}

.history-item-meta,
.history-item-time {
  color: #9fb2ab;
  font-size: 13px;
}

.history-item-dot {
  margin: 0 4px;
}

.history-item-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.history-more {
  padding-top: 14px;
  text-align: center;
}

:deep(.el-input__wrapper),
:deep(.el-select__wrapper) {
  min-height: 46px;
  border-radius: 12px;
  box-shadow: 0 0 0 1px #dce8e1 inset !important;
}

:deep(.el-input__wrapper.is-focus),
:deep(.el-select__wrapper.is-focused) {
  box-shadow: 0 0 0 1px #5f9f8f inset !important;
}

@media (max-width: 960px) {
  .quick-fill-btn {
    position: static;
    margin-top: 18px;
  }

  .field-grid--two,
  .field-grid--three,
  .report-cards,
  .choice-group,
  .result-summary__meta {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .ziwei-page {
    margin: -16px;
    padding: 14px 14px calc(90px + env(safe-area-inset-bottom, 0px));
    background:
      radial-gradient(circle at top, rgba(183, 148, 244, 0.18), transparent 26%),
      #fffafb;
  }

  .ziwei-hero {
    padding-top: 6px;
  }

  .ziwei-hero__title {
    font-size: 28px;
    letter-spacing: 0.18em;
  }

  .ziwei-hero__subtitle {
    font-size: 14px;
    line-height: 1.7;
  }

  .ziwei-tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin: 18px 0;
  }

  .ziwei-tab {
    min-height: 42px;
    border: 1px solid #d8e4da;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.92);
    color: #5e9185;
    font-weight: 700;
  }

  .ziwei-tab--active {
    background: linear-gradient(135deg, #5f9f8f, #d2b977);
    border-color: #5f9f8f;
    color: #fff;
  }

  .timeline-row {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .timeline-step {
    flex-direction: row;
    align-items: center;
    gap: 10px;
  }

  .timeline-step__line {
    width: auto;
    height: 1px;
    min-height: 0;
    flex: 1;
    margin-top: 0;
  }

  .timeline-panel,
  .result-card {
    padding: 20px 16px;
    border-radius: 22px;
  }

  .chart-grid {
    min-width: 560px;
  }

  .history-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .shichen-table__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
