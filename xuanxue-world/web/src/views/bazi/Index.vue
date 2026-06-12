<template>
  <div class="bazi-page">
    <section class="bazi-shell">
      <header class="bazi-hero">
        <div class="bazi-hero__mark">命</div>
        <div class="bazi-hero__title">四柱八字</div>
        <p class="bazi-hero__subtitle">传统命理精髓，五行干支揭示命运密码</p>
      </header>

      <div class="bazi-toolbar">
        <div class="toolbar-copy">
          <span class="toolbar-copy__eyebrow">四柱分析</span>
          <p>保留当前主分析入口，先填写出生信息，再进入结果解读。</p>
        </div>
        <button type="button" class="quick-fill-btn" @click="fillDemoData">快速填写</button>
      </div>

      <section class="panel-card panel-card--form">
        <div class="panel-card__header">
          <div>
            <h2>填写出生信息</h2>
            <p>依次选择生日、时辰、时间类型和报告类型，系统会生成你的四柱命盘与分析结果。</p>
          </div>
        </div>

        <div class="field-grid field-grid--two">
          <label class="field-block">
            <span class="field-label">出生日期（公历）</span>
            <div class="triple-select">
              <el-select v-model="form.year" filterable size="large" placeholder="年份">
                <el-option v-for="year in yearOptions" :key="year" :label="`${year} 年`" :value="year" />
              </el-select>
              <el-select v-model="form.month" size="large" placeholder="月份">
                <el-option v-for="month in 12" :key="month" :label="`${month} 月`" :value="month" />
              </el-select>
              <el-select v-model="form.day" size="large" placeholder="日期">
                <el-option v-for="day in 31" :key="day" :label="`${day} 日`" :value="day" />
              </el-select>
            </div>
          </label>

          <label class="field-block">
            <span class="field-label">性别</span>
            <el-select v-model="form.gender" size="large" placeholder="请选择性别">
              <el-option label="男" value="男" />
              <el-option label="女" value="女" />
            </el-select>
          </label>
        </div>

        <div class="section-row">
          <span class="field-label">时间类型</span>
          <div class="choice-group choice-group--three">
            <button
              v-for="item in timeModes"
              :key="item.value"
              type="button"
              :class="['choice-chip', { 'choice-chip--active': timeMode === item.value }]"
              @click="timeMode = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <template v-if="timeMode === 'mainland'">
          <div class="field-grid field-grid--two">
            <label class="field-block">
              <span class="field-label">出生时辰</span>
              <div class="double-select">
                <el-select v-model="form.hour" size="large" placeholder="时辰">
                  <el-option v-for="hour in hourOptions" :key="hour.value" :label="hour.label" :value="hour.value" />
                </el-select>
                <el-select v-model="form.minute" size="large" placeholder="分钟">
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

        <template v-else-if="timeMode === 'oversea'">
          <div class="field-grid field-grid--two">
            <label class="field-block">
              <span class="field-label">出生钟表时间</span>
              <div class="double-select">
                <el-select v-model="form.hour" size="large" placeholder="时">
                  <el-option v-for="hour in hourOptions" :key="hour.value" :label="hour.label" :value="hour.value" />
                </el-select>
                <el-select v-model="form.minute" size="large" placeholder="分">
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
          <div class="field-grid field-grid--two">
            <label class="field-block">
              <span class="field-label">出生时辰（真太阳时）</span>
              <el-select v-model="form.trueSolarShichen" size="large" placeholder="选择时辰">
                <el-option v-for="sc in shichenOptions" :key="sc.value" :label="sc.label" :value="sc.value" />
              </el-select>
            </label>
          </div>
        </template>

        <div class="section-row">
          <span class="field-label">报告类型</span>
          <div class="choice-group choice-group--two">
            <button
              v-for="item in reportTypes"
              :key="item.value"
              type="button"
              :class="['choice-chip', { 'choice-chip--active': reportType === item.value }]"
              @click="reportType = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <div class="submit-row">
          <button type="button" class="submit-btn" :disabled="loading" @click="handleCalculate">
            {{ loading ? '分析中...' : '开始分析' }}
          </button>
        </div>
      </section>

      <section v-if="result" class="result-stack">
        <article class="panel-card summary-card">
          <div class="summary-card__header">
            <div>
              <h2>{{ result.name || '四柱八字分析结果' }}</h2>
              <p>{{ result.gender }} · {{ result.region || '未设置地区' }} · {{ reportTypeLabel }}</p>
            </div>
            <button type="button" class="ghost-btn" @click="expanded = !expanded">
              {{ expanded ? '收起命盘' : '展开命盘' }}
            </button>
          </div>

          <div class="summary-meta">
            <div class="summary-meta__item">
              <small>阳历</small>
              <strong>
                {{ result.solar.year }}年{{ result.solar.month }}月{{ result.solar.day }}日
                {{ String(result.solar.hour).padStart(2, '0') }}:{{ String(result.solar.minute).padStart(2, '0') }}
              </strong>
            </div>
            <div class="summary-meta__item">
              <small>农历</small>
              <strong>
                {{ result.lunar.year }}年{{ result.lunar.isLeap ? '闰' : '' }}{{ result.lunar.month }}月{{ result.lunar.day }}日
              </strong>
            </div>
            <div class="summary-meta__item">
              <small>真太阳时</small>
              <strong>{{ result.trueSolarTime.hour }}时{{ result.trueSolarTime.minute }}分</strong>
            </div>
          </div>

          <div v-if="!expanded" class="brief-pillars">
            <div v-for="pillar in pillars" :key="pillar.key" class="brief-pillar">
              <span>{{ pillar.label }}</span>
              <strong :class="getWuXingClass(result.bazi[pillar.key].gan)">
                {{ result.bazi[pillar.key].gan }}{{ result.bazi[pillar.key].zhi }}
              </strong>
            </div>
          </div>

          <div v-else class="table-wrap">
            <table class="bazi-table">
              <thead>
                <tr>
                  <th></th>
                  <th v-for="pillar in pillars" :key="pillar.key">{{ pillar.key === 'day' ? '日主' : pillar.label }}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>主星</td>
                  <td v-for="pillar in pillars" :key="`${pillar.key}-main`">
                    {{ pillar.key === 'day' ? result.bazi.day.gan : (result.shiShen?.[pillar.key]?.gan || '-') }}
                  </td>
                </tr>
                <tr>
                  <td>天干</td>
                  <td v-for="pillar in pillars" :key="`${pillar.key}-gan`" :class="getWuXingClass(result.bazi[pillar.key].gan)">
                    {{ result.bazi[pillar.key].gan }}
                  </td>
                </tr>
                <tr>
                  <td>地支</td>
                  <td v-for="pillar in pillars" :key="`${pillar.key}-zhi`" :class="getWuXingClass(result.bazi[pillar.key].zhi)">
                    {{ result.bazi[pillar.key].zhi }}
                  </td>
                </tr>
                <tr>
                  <td>纳音</td>
                  <td v-for="pillar in pillars" :key="`${pillar.key}-nayin`">{{ result.bazi[pillar.key].nayin }}</td>
                </tr>
                <tr>
                  <td>空亡</td>
                  <td v-for="pillar in pillars" :key="`${pillar.key}-kong`">{{ result.bazi[pillar.key].kong }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>

        <article v-if="result.wuxing" class="panel-card">
          <div class="panel-card__header">
            <div>
              <h2>五行能量</h2>
              <p>观察木火土金水的分布与强弱。</p>
            </div>
          </div>

          <div class="wuxing-bars">
            <div v-for="wx in wuxingList" :key="wx.name" class="wuxing-row">
              <span>{{ wx.name }}</span>
              <div class="wuxing-track">
                <div class="wuxing-fill" :style="{ width: `${result.wuxing.percent[wx.name] || 0}%`, background: wx.color }"></div>
              </div>
              <strong>{{ result.wuxing.count[wx.name] || 0 }}</strong>
            </div>
          </div>
        </article>

        <article v-if="result.dayun?.length" class="panel-card">
          <div class="panel-card__header">
            <div>
              <h2>大运流年</h2>
              <p>查看阶段运势与年份节奏。</p>
            </div>
          </div>

          <div class="fortune-list">
            <div v-for="(dy, index) in result.dayun" :key="index" class="fortune-item">
              <strong>{{ dy.ganZhi }}</strong>
              <span>{{ dy.startAge }} - {{ dy.endAge }} 岁</span>
              <em>{{ dy.startYear }} - {{ dy.endYear }}</em>
            </div>
          </div>

          <div v-if="result.liuNian?.length" class="liunian-list">
            <div v-for="ln in result.liuNian" :key="ln.year" class="liunian-item">
              <span>{{ ln.year }}</span>
              <strong>{{ ln.ganZhi }}</strong>
            </div>
          </div>
        </article>

        <article v-if="result.interpretation" class="panel-card">
          <div class="panel-card__header">
            <div>
              <h2>命理解读</h2>
              <p>从性格、事业、婚姻、健康等维度进行梳理。</p>
            </div>
          </div>

          <div class="interp-list">
            <div v-for="section in interpSections" :key="section.key" class="interp-item">
              <strong>{{ section.title }}</strong>
              <p>{{ result.interpretation[section.key] }}</p>
            </div>
          </div>
        </article>
      </section>
    </section>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { calculateBazi } from '../../api'
import { showQuotaDialog as openQuotaShopDialog } from '../../utils/quotaDialog'
import CityCascader from '../../components/CityCascader.vue'

const loading = ref(false)
const result = ref(null)
const expanded = ref(true)
const timeMode = ref('mainland')
const reportType = ref('natal')

const pillars = [
  { key: 'year', label: '年柱' },
  { key: 'month', label: '月柱' },
  { key: 'day', label: '日柱' },
  { key: 'hour', label: '时柱' },
]

const wuxingList = [
  { name: '木', color: '#5aa86a' },
  { name: '火', color: '#eb6d57' },
  { name: '土', color: '#d7a54b' },
  { name: '金', color: '#8e97a8' },
  { name: '水', color: '#5d88d9' },
]

const interpSections = [
  { key: 'personality', title: '性格分析' },
  { key: 'career', title: '事业方向' },
  { key: 'marriage', title: '婚姻感情' },
  { key: 'health', title: '健康建议' },
  { key: 'summary', title: '综合总评' },
]

const timeModes = [
  { value: 'mainland', label: '中国大陆北京时间' },
  { value: 'oversea', label: '钟表时间（中国大陆之外）' },
  { value: 'solar', label: '真太阳时' },
]

const reportTypes = [
  { value: 'natal', label: '本命报告' },
  { value: 'decade', label: '10年大运报告' },
]

const now = new Date()
const form = ref({
  name: '',
  gender: '男',
  birthType: 'solar',
  year: now.getFullYear(),
  month: now.getMonth() + 1,
  day: now.getDate(),
  hour: 12,
  minute: 0,
  isLeapMonth: false,
  region: '',
  longitude: 120,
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

const onMainlandCityChange = ({ lng }) => {
  if (lng) form.value.longitude = lng
}

const yearOptions = computed(() => {
  const list = []
  for (let year = 2100; year >= 1900; year -= 1) list.push(year)
  return list
})

const hourOptions = Array.from({ length: 24 }, (_, hour) => ({
  value: hour,
  label: `${String(hour).padStart(2, '0')} 时`,
}))

const minuteOptions = Array.from({ length: 60 }, (_, minute) => minute)

const reportTypeLabel = computed(() => reportTypes.find(item => item.value === reportType.value)?.label || '本命报告')

const fillDemoData = () => {
  form.value = {
    ...form.value,
    name: '青禾',
    gender: '女',
    year: 1994,
    month: 9,
    day: 22,
    hour: 11,
    minute: 36,
    region: '北京市',
    longitude: 116.4,
  }
}

async function handleCalculate() {
  loading.value = true
  try {
    const res = await calculateBazi(form.value)
    if (res.code === 200) {
      result.value = res.data
      ElMessage.success('分析完成')
    } else if (/额度|429|上限/.test(res.msg)) {
      openQuotaShopDialog(res.msg)
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    loading.value = false
  }
}

const wuXingGan = { 甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth', 己: 'earth', 庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water' }
const wuXingZhi = { 子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire', 午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water' }

function getWuXingClass(char) {
  return wuXingGan[char] || wuXingZhi[char] || ''
}
</script>

<style scoped>
.bazi-page {
  min-height: 100%;
  padding: 8px 0 40px;
  background:
    radial-gradient(circle at top, rgba(214, 231, 220, 0.35), transparent 32%),
    linear-gradient(180deg, rgba(251, 250, 245, 0.98), #fff);
  color: #1d342e;
}

.bazi-shell {
  max-width: 1080px;
  margin: 0 auto;
  padding: 4px 20px 0;
}

.bazi-hero {
  padding: 14px 0 10px;
  text-align: center;
}

.bazi-hero__mark {
  width: 42px;
  height: 42px;
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid rgba(192, 163, 94, 0.32);
  background: linear-gradient(180deg, #fffef7, #f3ecdb);
  color: #b58835;
  font-weight: 700;
}

.bazi-hero__title {
  color: #2b433a;
  font-size: 34px;
  font-weight: 700;
  letter-spacing: 0.18em;
}

.bazi-hero__subtitle {
  margin: 12px 0 0;
  color: #7d8d85;
  font-size: 15px;
}

.bazi-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 18px auto 18px;
  max-width: 920px;
}

.toolbar-copy__eyebrow {
  display: inline-block;
  margin-bottom: 6px;
  color: #b58835;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.toolbar-copy p {
  margin: 0;
  color: #7d8d85;
  font-size: 14px;
}

.quick-fill-btn,
.ghost-btn {
  height: 38px;
  padding: 0 16px;
  border-radius: 12px;
  border: 1px solid #d7dfd8;
  background: rgba(255, 255, 255, 0.92);
  color: #54736a;
  font-weight: 600;
  cursor: pointer;
  transition: 0.22s ease;
}

.quick-fill-btn:hover,
.ghost-btn:hover {
  transform: translateY(-1px);
}

.panel-card {
  max-width: 920px;
  margin: 0 auto 18px;
  padding: 26px 28px;
  border: 1px solid rgba(207, 216, 210, 0.9);
  border-radius: 26px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 249, 245, 0.98)),
    linear-gradient(135deg, rgba(235, 241, 233, 0.45), rgba(243, 235, 211, 0.24));
  box-shadow: 0 24px 50px rgba(127, 153, 140, 0.1);
}

.panel-card--form {
  padding-top: 24px;
}

.panel-card__header,
.summary-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.panel-card__header h2,
.summary-card__header h2 {
  margin: 0;
  font-size: 28px;
  color: #24352f;
}

.panel-card__header p,
.summary-card__header p {
  margin: 8px 0 0;
  color: #7c8a84;
  line-height: 1.8;
}

.field-grid {
  display: grid;
  gap: 18px;
  margin-bottom: 22px;
}

.field-grid--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.field-grid--three {
  grid-template-columns: 1.05fr 1fr 1fr;
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.field-label {
  color: #546a62;
  font-size: 14px;
  font-weight: 700;
}

.triple-select,
.double-select {
  display: grid;
  gap: 12px;
}

.triple-select {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.double-select {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.section-row {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 22px;
}

.choice-group {
  display: grid;
  gap: 12px;
}

.choice-group--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.choice-group--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.choice-chip {
  min-height: 46px;
  padding: 0 16px;
  border-radius: 14px;
  border: 1px solid rgba(198, 207, 200, 0.9);
  background: rgba(255, 255, 255, 0.9);
  color: #587067;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.choice-chip--active {
  border-color: #c7a44f;
  background: linear-gradient(135deg, #c89d33, #efb24a);
  color: #fff;
  box-shadow: 0 10px 24px rgba(200, 157, 51, 0.2);
}

.field-hint {
  margin: -8px 0 18px;
  color: #7d8d85;
  font-size: 13px;
}

.shichen-table {
  margin-top: 18px;
  padding: 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(211, 219, 214, 0.9);
}

.shichen-table__title {
  margin-bottom: 14px;
  color: #546a62;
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
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(211, 219, 214, 0.7);
}

.shichen-table__name {
  color: #2b433a;
  font-size: 14px;
  font-weight: 700;
}

.shichen-table__time {
  color: #7d8d85;
  font-size: 12px;
}

.submit-row {
  display: flex;
  justify-content: center;
  padding-top: 4px;
}

.submit-btn {
  min-width: 220px;
  height: 52px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #d0a646, #f0c96b);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 16px 30px rgba(208, 166, 70, 0.2);
}

.submit-btn:disabled {
  cursor: wait;
  opacity: 0.7;
}

.result-stack {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.summary-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.summary-meta__item {
  padding: 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(211, 219, 214, 0.9);
}

.summary-meta__item small {
  display: block;
  color: #8a948f;
  margin-bottom: 8px;
}

.summary-meta__item strong {
  color: #283934;
  line-height: 1.7;
}

.brief-pillars {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.brief-pillar {
  padding: 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(210, 218, 214, 0.9);
  text-align: center;
}

.brief-pillar span {
  display: block;
  margin-bottom: 8px;
  color: #819089;
}

.brief-pillar strong {
  font-size: 24px;
}

.table-wrap {
  overflow-x: auto;
}

.bazi-table {
  width: 100%;
  border-collapse: collapse;
  overflow: hidden;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
}

.bazi-table th,
.bazi-table td {
  padding: 14px 12px;
  text-align: center;
  border: 1px solid rgba(216, 223, 219, 0.9);
}

.wuxing-bars,
.fortune-list,
.liunian-list,
.interp-list {
  display: grid;
  gap: 12px;
}

.wuxing-row,
.fortune-item,
.liunian-item,
.interp-item {
  padding: 16px;
  border-radius: 16px;
  border: 1px solid rgba(213, 221, 216, 0.9);
  background: rgba(255, 255, 255, 0.9);
}

.wuxing-row {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) 28px;
  align-items: center;
  gap: 12px;
}

.wuxing-track {
  height: 10px;
  border-radius: 999px;
  background: rgba(227, 233, 229, 0.95);
  overflow: hidden;
}

.wuxing-fill {
  height: 100%;
  border-radius: inherit;
}

.fortune-list {
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
}

.fortune-item strong,
.liunian-item strong,
.interp-item strong {
  display: block;
  margin-bottom: 8px;
  color: #293934;
}

.fortune-item span,
.fortune-item em,
.interp-item p {
  color: #798982;
  font-style: normal;
  line-height: 1.8;
  margin: 0;
}

.liunian-list {
  margin-top: 14px;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
}

.liunian-item {
  text-align: center;
}

.wood { color: #4d9b5e; }
.fire { color: #d7664d; }
.earth { color: #b28632; }
.metal { color: #748096; }
.water { color: #4d79cc; }

:deep(.el-input__wrapper),
:deep(.el-select__wrapper) {
  min-height: 46px;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(207, 216, 210, 0.9) inset !important;
}

:deep(.el-input__wrapper.is-focus),
:deep(.el-select__wrapper.is-focused) {
  box-shadow: 0 0 0 1px #c7a44f inset !important;
}

@media (max-width: 900px) {
  .field-grid--two,
  .field-grid--three,
  .choice-group--three,
  .choice-group--two,
  .summary-meta,
  .brief-pillars {
    grid-template-columns: 1fr;
  }

  .bazi-toolbar,
  .panel-card__header,
  .summary-card__header {
    flex-direction: column;
  }

  .shichen-table__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
