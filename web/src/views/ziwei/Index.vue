<template>
  <div class="ziwei-page">
    <div class="tabs">
      <div :class="['tab', { active: activeTab === 'input' }]" @click="activeTab = 'input'">
        <el-icon><EditPen /></el-icon><span>排盘页面</span>
      </div>
      <div :class="['tab', { active: activeTab === 'result' }]" @click="activeTab = 'result'" v-if="result">
        <el-icon><Compass /></el-icon><span>命盘解析</span>
      </div>
    </div>

    <!-- 排盘输入 -->
    <div v-show="activeTab === 'input'">
      <div class="form-card">
        <div class="card-header">
          <div class="card-title">紫微斗数排盘</div>
          <div class="card-desc">输入阳历出生信息，排出紫微命盘</div>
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
                    <el-option v-for="y in yearOptions" :key="y" :label="y+'年'" :value="y" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="4">
                <el-form-item label="月">
                  <el-select v-model="form.month" placeholder="月" size="large" style="width:100%">
                    <el-option v-for="m in 12" :key="m" :label="m+'月'" :value="m" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="4">
                <el-form-item label="日">
                  <el-select v-model="form.day" placeholder="日" size="large" style="width:100%">
                    <el-option v-for="d in 31" :key="d" :label="d+'日'" :value="d" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="5">
                <el-form-item label="时">
                  <el-select v-model="form.hour" placeholder="时辰" size="large" style="width:100%">
                    <el-option v-for="h in 24" :key="h-1" :label="`${String(h-1).padStart(2,'0')}时`" :value="h-1" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="6">
                <el-form-item label="地区经度">
                  <el-input-number v-model="form.longitude" :precision="2" :step="0.1" :min="73" :max="136" size="large" style="width:100%" />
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

    <!-- 命盘结果 -->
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
            <div class="date-label">阴历</div>
            <div class="date-value">{{ result.lunar.year }}年{{ result.lunar.month }}月{{ result.lunar.day }}日</div>
          </div>
          <div class="date-divider"></div>
          <div class="date-item">
            <div class="date-label">命宫</div>
            <div class="date-value">{{ result.mingGong.zhi }} · {{ result.wuxingJu.label }}</div>
          </div>
        </div>
      </div>

      <!-- 紫微命盘 12宫 -->
      <div class="result-card">
        <div class="panel-title">紫微命盘</div>
        <div class="chart-grid">
          <div class="chart-cell" v-for="gong in chartLayout" :key="gong.pos" :class="{ 'ming-gong': gong.data?.isMingGong, 'shen-gong': gong.data?.isShenGong }">
            <template v-if="gong.data">
              <div class="cell-header">
                <span class="cell-gong-name">{{ gong.data.gongName }}</span>
                <span class="cell-ganzhi">{{ gong.data.ganZhi }}</span>
              </div>
              <div class="cell-stars">
                <span v-for="star in gong.data.stars" :key="star.name"
                  class="star-tag"
                  :class="[star.type, star.hua ? 'hua-' + star.hua : '']">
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

      <!-- 大限 -->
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

      <!-- 命理解读 -->
      <div class="result-card" v-if="result.interpretation">
        <div class="panel-title">命盘解读</div>
        <div class="interp-list">
          <div class="interp-item">
            <div class="interp-icon">⭐</div>
            <div class="interp-content">
              <div class="interp-title">性格分析</div>
              <div class="interp-text">{{ result.interpretation.personality }}</div>
            </div>
          </div>
          <div class="interp-item">
            <div class="interp-icon">💼</div>
            <div class="interp-content">
              <div class="interp-title">事业方向</div>
              <div class="interp-text">{{ result.interpretation.career }}</div>
            </div>
          </div>
          <div class="interp-item">
            <div class="interp-icon">📋</div>
            <div class="interp-content">
              <div class="interp-title">综合总评</div>
              <div class="interp-text">{{ result.interpretation.summary }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { calculateZiwei } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const CARD_SHOP_URL = 'https://www.kufaka.com/shop/U94VUKO5'

const showQuotaDialog = (msg) => {
  ElMessageBox.alert(
    `<p style="margin:0 0 12px;font-size:15px;color:#1e293b">${msg || '您的额度积分用完啦'}</p>
     <p style="margin:0 0 8px;font-size:14px;color:#64748b">如需继续使用，请前往购买兑换卡密：</p>
     <a href="${CARD_SHOP_URL}" target="_blank" rel="noopener"
        style="display:inline-block;padding:10px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-top:4px">
       前往购买卡密
     </a>`,
    '额度不足',
    { dangerouslyUseHTMLString: true, confirmButtonText: '我知道了' }
  )
}
import { EditPen, Compass, MagicStick } from '@element-plus/icons-vue'

const activeTab = ref('input')
const loading = ref(false)
const result = ref(null)

const now = new Date()
const form = ref({
  name: '', gender: '男',
  year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate(),
  hour: 12, longitude: 120,
})

const yearOptions = computed(() => { const a = []; for (let y = 2100; y >= 1900; y--) a.push(y); return a })

const chartLayout = computed(() => {
  if (!result.value?.gongData) return []

  const gongMap = {}
  result.value.gongData.forEach(g => { gongMap[g.gongZhiIdx] = g })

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
    if (res.code === 200) { result.value = res.data; activeTab.value = 'result'; ElMessage.success('排盘成功') }
    else if (/额度|429|上限/.test(res.msg)) { showQuotaDialog(res.msg) }
    else ElMessage.error(res.msg)
  } finally { loading.value = false }
}
</script>

<style scoped>
.tabs { display: flex; gap: 4px; margin-bottom: 20px; border-bottom: 2px solid #e4e7ed; }
.tab { padding: 12px 24px; cursor: pointer; font-size: 14px; font-weight: 500; color: #909399; border-bottom: 2px solid transparent; margin-bottom: -2px; transition: all 0.25s; display: flex; align-items: center; gap: 6px; }
.tab:hover { color: #409eff; }
.tab.active { color: #409eff; border-bottom-color: #409eff; }

.form-card, .result-card { background: #fff; border-radius: 12px; padding: 28px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); margin-bottom: 20px; }
.card-header { margin-bottom: 24px; }
.card-title { font-size: 18px; font-weight: 700; color: #1d1d1f; }
.card-desc { font-size: 13px; color: #909399; margin-top: 4px; }
.form-section { margin-bottom: 20px; padding: 20px; background: #f8f9fb; border-radius: 10px; }
.section-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 16px; padding-left: 10px; border-left: 3px solid #409eff; }
.radio-group { width: 100%; }
.radio-group :deep(.el-radio-button) { flex: 1; }
.radio-group :deep(.el-radio-button__inner) { width: 100%; }
.form-actions { text-align: center; padding-top: 8px; }
.submit-btn { padding: 12px 48px; font-size: 16px; border-radius: 8px; }

.result-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.result-name { font-size: 20px; font-weight: 700; color: #1d1d1f; }
.result-meta { display: flex; gap: 8px; }
.date-info { display: flex; justify-content: center; align-items: center; padding: 20px; background: linear-gradient(135deg, #f5f7fa, #e8ecf1); border-radius: 10px; }
.date-item { text-align: center; flex: 1; }
.date-label { font-size: 12px; color: #909399; margin-bottom: 6px; font-weight: 500; }
.date-value { font-size: 15px; color: #303133; font-weight: 600; }
.date-divider { width: 1px; height: 36px; background: #dcdfe6; }
.panel-title { font-size: 16px; font-weight: 700; color: #1d1d1f; margin-bottom: 20px; text-align: center; }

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
.chart-cell.ming-gong { background: #fff8f0; }
.chart-cell.shen-gong { background: #f0f8ff; }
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
.center-name { font-size: 18px; font-weight: 700; color: #1d1d1f; margin-bottom: 8px; }
.center-info { font-size: 13px; color: #606266; margin-bottom: 4px; }

.cell-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.cell-gong-name { font-size: 11px; font-weight: 600; color: #409eff; }
.cell-ganzhi { font-size: 10px; color: #909399; }
.cell-stars { display: flex; flex-wrap: wrap; gap: 2px; flex: 1; align-content: flex-start; }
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
.star-tag sup { font-size: 8px; margin-left: 1px; }
.cell-zhi { text-align: center; font-size: 12px; font-weight: 700; color: #606266; margin-top: 2px; }

.daxian-scroll { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 12px; }
.daxian-item { flex-shrink: 0; text-align: center; padding: 14px 16px; background: #f8f9fb; border-radius: 10px; min-width: 90px; }
.dx-name { font-size: 12px; color: #909399; margin-bottom: 4px; }
.dx-gz { font-size: 18px; font-weight: 800; color: #1d1d1f; margin-bottom: 4px; }
.dx-age { font-size: 11px; color: #409eff; font-weight: 600; }
.dx-year { font-size: 10px; color: #b0b0b0; }

.interp-list { display: flex; flex-direction: column; gap: 16px; }
.interp-item { display: flex; gap: 16px; padding: 20px; background: #f8f9fb; border-radius: 10px; }
.interp-icon { font-size: 28px; flex-shrink: 0; }
.interp-content { flex: 1; }
.interp-title { font-size: 15px; font-weight: 700; color: #1d1d1f; margin-bottom: 8px; }
.interp-text { font-size: 14px; color: #4b5563; line-height: 1.7; }

@media (max-width: 768px) {
  .chart-grid { font-size: 11px; }
  .star-tag { font-size: 9px; padding: 1px 2px; }
  .cell-gong-name { font-size: 10px; }
}

@media (max-width: 640px) {
  .form-card, .result-card { padding: 20px 16px; }
  .form-section { padding: 16px 12px; }
  .tabs { overflow-x: auto; }
  .tab { padding: 10px 16px; font-size: 13px; white-space: nowrap; }
  .chart-grid {
    font-size: 9px;
    gap: 1px;
    overflow-x: auto;
    min-width: 480px;
  }
  .chart-cell { padding: 4px; }
  .star-tag { font-size: 8px; padding: 1px 2px; }
  .cell-gong-name { font-size: 8px; }
  .cell-ganzhi { font-size: 7px; }
  .cell-zhi { font-size: 9px; }
  .center-name { font-size: 14px; }
  .center-info { font-size: 10px; }
  .date-info { flex-wrap: wrap; gap: 12px; }
  .date-divider { display: none; }
  .result-top { flex-direction: column; gap: 8px; align-items: flex-start; }
  .interp-item { padding: 16px; }
  .submit-btn { padding: 12px 32px; font-size: 15px; }
}
</style>
