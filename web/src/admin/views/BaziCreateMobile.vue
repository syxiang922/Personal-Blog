<template>
  <div class="mobile-create-page">
    <header class="mobile-create-topbar">
      <button type="button" class="mobile-create-topbar__back" @click="router.push('/admin/bazi')">‹</button>
      <span>新建命盘</span>
      <div class="mobile-create-topbar__spacer"></div>
    </header>

    <section class="mobile-create-hero">
      <h1>命盘推演</h1>
      <p>输入生辰信息，探析八字命理，洞悉人生轨迹与运势变化。</p>
    </section>

    <section class="mobile-create-card">
      <div class="mobile-create-card__title">
        <span class="mobile-create-card__bar"></span>
        <strong>排盘信息</strong>
      </div>

      <div class="mobile-create-field">
        <label>姓名</label>
        <el-input v-model="form.name" placeholder="输入姓名（选填）" />
      </div>

      <div class="mobile-create-field">
        <label>历法</label>
        <div class="mobile-calendar-toggle">
          <button
            type="button"
            :class="['mobile-calendar-button', { 'mobile-calendar-button--active': form.birthType === 'solar' }]"
            @click="form.birthType = 'solar'"
          >阳历</button>
          <button
            type="button"
            :class="['mobile-calendar-button', { 'mobile-calendar-button--active': form.birthType === 'lunar' }]"
            @click="form.birthType = 'lunar'"
          >农历</button>
        </div>
      </div>

      <div class="mobile-create-grid mobile-create-grid--date">
        <div class="mobile-create-field">
          <label>出生日期</label>
          <div v-if="form.birthType === 'solar'" class="mobile-date-shell">
            <span class="mobile-date-shell__value">{{ birthDateLabel }}</span>
            <span class="mobile-date-shell__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="3.5" y="5" width="17" height="15" rx="3"></rect>
                <path d="M7 3.5v3M17 3.5v3M3.5 9.5h17"></path>
              </svg>
            </span>
            <input v-model="birthDate" type="date" class="mobile-date-input" />
          </div>
          <div v-else class="mobile-lunar-date">
            <el-select v-model="form.year" placeholder="年" filterable class="mobile-lunar-date__year">
              <el-option v-for="y in yearOptions" :key="y" :label="toLunarYear(y)" :value="y" />
            </el-select>
            <el-select v-model="form.month" placeholder="月" class="mobile-lunar-date__md">
              <el-option v-for="m in 12" :key="m" :label="lunarMonthLabels[m - 1]" :value="m" />
            </el-select>
            <el-select v-model="form.day" placeholder="日" class="mobile-lunar-date__md">
              <el-option v-for="d in 30" :key="d" :label="lunarDayLabels[d - 1]" :value="d" />
            </el-select>
          </div>
        </div>

        <div class="mobile-create-field mobile-create-field--shrink">
          <label>出生时辰</label>
          <el-select v-model="form.hour" placeholder="选择时辰">
            <el-option label="时辰未知" :value="-1" />
            <el-option
              v-for="hour in 24"
              :key="hour - 1"
              :label="`${String(hour - 1).padStart(2, '0')}时`"
              :value="hour - 1"
            />
          </el-select>
        </div>
      </div>

      <div class="mobile-create-field" v-if="form.birthType === 'lunar'">
        <label>闰月</label>
        <div class="mobile-gender-toggle">
          <button
            type="button"
            :class="['mobile-gender-button', { 'mobile-gender-button--active': !form.isLeapMonth }]"
            @click="form.isLeapMonth = false"
          >否</button>
          <button
            type="button"
            :class="['mobile-gender-button', { 'mobile-gender-button--active': form.isLeapMonth }]"
            @click="form.isLeapMonth = true"
          >是</button>
        </div>
      </div>

      <div class="mobile-create-field">
        <label>出生城市</label>
        <el-select v-model="form.region" filterable remote :remote-method="searchCityOptions" :loading="citySearchLoading" placeholder="选择出生城市（真太阳时）" clearable @change="onCitySelected">
          <el-option v-for="c in cityOptions" :key="c.label" :label="c.label" :value="c.label" />
        </el-select>
      </div>

      <div class="mobile-create-field">
        <label>性别</label>
        <div class="mobile-gender-toggle">
          <button
            type="button"
            :class="['mobile-gender-button', { 'mobile-gender-button--active': form.gender === '男' }]"
            @click="form.gender = '男'"
          >
            <span>♂</span>
            男
          </button>
          <button
            type="button"
            :class="['mobile-gender-button', { 'mobile-gender-button--active': form.gender === '女' }]"
            @click="form.gender = '女'"
          >
            <span>♀</span>
            女
          </button>
        </div>
      </div>

      <button type="button" class="mobile-submit-button" :disabled="submitting" @click="submitCreate">
        <span>◔</span>
        {{ submitting ? '排盘中...' : '开始排盘' }}
      </button>
    </section>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { searchCities } from '../../api'

const MOBILE_BAZI_DRAFT_KEY = 'mobile-bazi-create-draft'

const router = useRouter()
const submitting = ref(false)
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
  latitude: 30,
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
    form.value.latitude = city.lat
  } else {
    form.value.longitude = 120
    form.value.latitude = 30
  }
}

const yearOptions = computed(() => { const arr = []; for (let y = 2100; y >= 1900; y--) arr.push(y); return arr })

const lunarMonthLabels = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月']
const lunarDayLabels = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十', '三十一',
]

const CN_DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九']
const toLunarYear = year => String(year).split('').map(d => CN_DIGITS[Number(d)] || d).join('') + '年'

const birthDate = computed({
  get() {
    const year = String(form.value.year).padStart(4, '0')
    const month = String(form.value.month).padStart(2, '0')
    const day = String(form.value.day).padStart(2, '0')
    return `${year}-${month}-${day}`
  },
  set(value) {
    if (!value) return
    const [year, month, day] = value.split('-').map(Number)
    if ([year, month, day].every(Number.isFinite)) {
      form.value.year = year
      form.value.month = month
      form.value.day = day
    }
  },
})

const birthDateLabel = computed(() => {
  const year = String(form.value.year).padStart(4, '0')
  const month = String(form.value.month).padStart(2, '0')
  const day = String(form.value.day).padStart(2, '0')
  return `${year}/${month}/${day}`
})

const submitCreate = async () => {
  if (!birthDate.value) {
    ElMessage.warning('请先填写出生日期')
    return
  }

  submitting.value = true
  try {
    sessionStorage.setItem(MOBILE_BAZI_DRAFT_KEY, JSON.stringify(form.value))
    await router.push({ path: '/admin/bazi', query: { mobileCreate: '1' } })  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.mobile-create-page {
  min-height: calc(100dvh - 32px);
  padding-bottom: 18px;
  color: #1c1917;
}

.mobile-create-topbar {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  height: 48px;
  margin-bottom: 18px;
}

.mobile-create-topbar span {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1c1917;
}

.mobile-create-topbar__back,
.mobile-create-topbar__spacer {
  width: 40px;
  height: 40px;
}

.mobile-create-topbar__back {
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #78716c;
  font-size: 28px;
  line-height: 1;
}

.mobile-create-hero {
  margin-bottom: 22px;
}

.mobile-create-hero h1 {
  margin: 0;
  font-size: 26px;
  line-height: 1.15;
  font-weight: 700;
  color: #1c1917;
}

.mobile-create-hero p {
  margin: 12px 0 0;
  max-width: 300px;
  font-size: 15px;
  line-height: 1.75;
  color: #78716c;
}

.mobile-create-card {
  padding: 22px 18px 20px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.mobile-create-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  color: #1c1917;
  font-size: 18px;
}

.mobile-create-card__bar {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}

.mobile-create-field {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 18px;
}

.mobile-create-field label {
  font-size: 14px;
  font-weight: 600;
  color: #57534e;
}

.mobile-create-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}

.mobile-create-grid--date {
  grid-template-columns: 3fr 2fr;
}

.mobile-create-field--shrink {
  min-width: 0;
}

.mobile-date-shell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  height: 52px;
  padding: 0 14px 0 16px;
  border-radius: 14px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  overflow: hidden;
}

.mobile-date-shell__value {
  color: #1c1917;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

.mobile-date-shell__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 10px;
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
}

.mobile-date-shell__icon svg {
  width: 16px;
  height: 16px;
}

.mobile-date-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  border: none;
}

.mobile-date-input::-webkit-calendar-picker-indicator {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.mobile-gender-toggle {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}

.mobile-calendar-toggle {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}

.mobile-calendar-button {
  height: 50px;
  border-radius: 14px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  color: #57534e;
  font-size: 16px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.mobile-calendar-button--active {
  border-color: #d97706;
  background: rgba(217, 119, 6, 0.08);
  color: #b45309;
  box-shadow: inset 0 0 0 1px rgba(217, 119, 6, 0.2);
}

.mobile-lunar-date {
  display: flex;
  gap: 6px;
}

.mobile-lunar-date__year {
  flex: 3;
  min-width: 0;
}

.mobile-lunar-date__md {
  flex: 2;
  min-width: 0;
}

.mobile-gender-button {
  height: 50px;
  border-radius: 14px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  color: #57534e;
  font-size: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: all 0.2s ease;
}

.mobile-gender-button--active {
  border-color: #d97706;
  background: rgba(217, 119, 6, 0.08);
  color: #b45309;
  box-shadow: inset 0 0 0 1px rgba(217, 119, 6, 0.2);
}

.mobile-submit-button {
  width: 100%;
  height: 56px;
  margin-top: 6px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-shadow: 0 8px 20px rgba(180, 83, 9, 0.2);
  transition: all 0.2s ease;
}

.mobile-submit-button:active {
  transform: scale(0.98);
}

.mobile-submit-button:disabled {
  opacity: 0.7;
}

.mobile-create-page :deep(.el-input__wrapper),
.mobile-create-page :deep(.el-select__wrapper) {
  min-height: 52px;
  border-radius: 14px;
  background: #fffbf5;
  box-shadow: 0 0 0 1px #e7e0d6 inset !important;
}

.mobile-create-page :deep(.el-input__inner),
.mobile-create-page :deep(.el-select__placeholder),
.mobile-create-page :deep(.el-select__selected-item) {
  color: #1c1917;
  font-size: 16px;
}
</style>
