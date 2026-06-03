<template>
  <div class="bazi-page">
    <div class="tabs">
      <div :class="['tab', { active: activeTab === 'input' }]" @click="activeTab = 'input'">
        <el-icon><EditPen /></el-icon><span>排盘页面</span>
      </div>
      <div :class="['tab', { active: activeTab === 'history' }]" @click="activeTab = 'history'; fetchHistory()">
        <el-icon><Clock /></el-icon><span>历史排盘</span>
      </div>
      <div :class="['tab', { active: activeTab === 'result' }]" @click="activeTab = 'result'" v-if="result">
        <el-icon><DataAnalysis /></el-icon><span>八字解析</span>
      </div>
    </div>

    <!-- 排盘页面 -->
    <div v-show="activeTab === 'input'">
      <div class="form-card">
        <div class="card-header">
          <div class="card-title">八字排盘</div>
          <div class="card-desc">输入出生信息，计算八字四柱、五行十神、大运流年</div>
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
                  <el-radio-group v-model="form.birthType" size="large" class="radio-group">
                    <el-radio-button value="solar">阳历</el-radio-button>
                    <el-radio-button value="lunar">阴历</el-radio-button>
                  </el-radio-group>
                </el-form-item>
              </el-col>
            </el-row>
          </div>
          <div class="form-section">
            <div class="section-title">出生日期</div>
            <el-row :gutter="16">
              <el-col :xs="12" :sm="7">
                <el-form-item label="年">
                  <el-select v-model="form.year" placeholder="选择年" size="large" filterable style="width:100%">
                    <el-option v-for="y in yearOptions" :key="y" :label="y + '年'" :value="y" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="5">
                <el-form-item label="月">
                  <el-select v-model="form.month" placeholder="月" size="large" style="width:100%">
                    <el-option v-for="m in 12" :key="m" :label="m + '月'" :value="m" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="5">
                <el-form-item label="日">
                  <el-select v-model="form.day" placeholder="日" size="large" style="width:100%">
                    <el-option v-for="d in 31" :key="d" :label="d + '日'" :value="d" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="7" v-if="form.birthType === 'lunar'">
                <el-form-item label="闰月"><el-switch v-model="form.isLeapMonth" active-text="是" inactive-text="否" size="large" /></el-form-item>
              </el-col>
            </el-row>
          </div>
          <div class="form-section">
            <div class="section-title">出生时辰</div>
            <el-row :gutter="16">
              <el-col :xs="12" :sm="12">
                <el-form-item label="时">
                  <el-select v-model="form.hour" placeholder="时辰" size="large" style="width:100%">
                    <el-option v-for="h in 24" :key="h-1" :label="`${String(h-1).padStart(2,'0')}时 (${zhiLabel(h-1)})`" :value="h-1" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="12" :sm="12">
                <el-form-item label="分">
                  <el-select v-model="form.minute" placeholder="分" size="large" style="width:100%">
                    <el-option v-for="m in 60" :key="m-1" :label="`${String(m-1).padStart(2,'0')}分`" :value="m-1" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
          </div>
          <div class="form-section">
            <div class="section-title">出生地区（用于计算真太阳时）</div>
            <el-row :gutter="16">
              <el-col :xs="24" :sm="8">
                <el-form-item label="地区"><el-input v-model="form.region" placeholder="如：北京" size="large" /></el-form-item>
              </el-col>
              <el-col :xs="12" :sm="8">
                <el-form-item label="经度"><el-input-number v-model="form.longitude" :precision="2" :step="0.1" :min="73" :max="136" size="large" style="width:100%" /></el-form-item>
              </el-col>
              <el-col :xs="12" :sm="8">
                <el-form-item label="纬度"><el-input-number v-model="form.latitude" :precision="2" :step="0.1" :min="3" :max="54" size="large" style="width:100%" /></el-form-item>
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

    <!-- 历史排盘 -->
    <div v-show="activeTab === 'history'">
      <div class="history-card">
        <div class="card-header">
          <div class="card-title">历史排盘</div>
          <div class="card-desc">共 {{ historyTotal }} 条记录</div>
        </div>
        <el-table :data="historyList" stripe class="history-table">
          <el-table-column prop="name" label="姓名" width="100">
            <template #default="{ row }"><span class="cell-bold">{{ row.name || '未命名' }}</span></template>
          </el-table-column>
          <el-table-column prop="gender" label="性别" width="60" align="center" />
          <el-table-column prop="birthDate" label="出生日期" width="120" />
          <el-table-column label="八字四柱" min-width="200">
            <template #default="{ row }">
              <div class="bazi-pill-group">
                <span class="bazi-pill">{{ row.year.gan }}{{ row.year.zhi }}</span>
                <span class="bazi-pill">{{ row.month.gan }}{{ row.month.zhi }}</span>
                <span class="bazi-pill">{{ row.day.gan }}{{ row.day.zhi }}</span>
                <span class="bazi-pill">{{ row.hour.gan }}{{ row.hour.zhi }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="排盘时间" width="170">
            <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="140" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="viewHistory(row.id)">查看</el-button>
              <el-popconfirm title="确定删除此记录？" @confirm="doDelete(row.id)">
                <template #reference><el-button type="danger" link>删除</el-button></template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
        <div class="pagination">
          <el-pagination v-model:current-page="historyPage" :page-size="20" :total="historyTotal" layout="prev, pager, next" @current-change="fetchHistory" />
        </div>
      </div>
    </div>

    <!-- 八字解析 -->
    <div v-if="activeTab === 'result' && result">
      <div class="result-card">
        <div class="result-top">
          <div class="result-name">{{ result.name || '八字排盘结果' }}</div>
          <div class="result-meta">
            <el-tag size="small">{{ result.gender }}</el-tag>
            <el-tag size="small" type="info">{{ result.region || '未设置' }}</el-tag>
          </div>
        </div>
        <div class="date-info">
          <div class="date-item">
            <div class="date-label">阳历</div>
            <div class="date-value">{{ result.solar.year }}年{{ result.solar.month }}月{{ result.solar.day }}日 {{ String(result.solar.hour).padStart(2,'0') }}:{{ String(result.solar.minute).padStart(2,'0') }}</div>
          </div>
          <div class="date-divider"></div>
          <div class="date-item">
            <div class="date-label">阴历</div>
            <div class="date-value">{{ result.lunar.year }}年{{ result.lunar.isLeap ? '闰' : '' }}{{ result.lunar.month }}月{{ result.lunar.day }}日</div>
          </div>
          <div class="date-divider"></div>
          <div class="date-item">
            <div class="date-label">真太阳时</div>
            <div class="date-value">{{ result.trueSolarTime.hour }}时{{ result.trueSolarTime.minute }}分 <small>(修正{{ result.trueSolarTime.diff.toFixed(1) }}分)</small></div>
          </div>
        </div>
      </div>

      <!-- 四柱八字 -->
      <div class="result-card">
        <div class="panel-title">四柱八字</div>
        <div class="bazi-columns">
          <div class="bazi-col" v-for="p in pillars" :key="p.key">
            <div class="col-header">{{ p.label }}</div>
            <div class="col-body">
              <div class="gz-cell" :class="[getWuXingClass(result.bazi[p.key].gan)]">{{ result.bazi[p.key].gan }}</div>
              <div class="gz-cell" :class="[getWuXingClass(result.bazi[p.key].zhi)]">{{ result.bazi[p.key].zhi }}</div>
            </div>
            <div class="col-label" v-if="result.shiShen">
              <div class="ss-tag">{{ result.shiShen[p.key].gan }}</div>
              <div class="ss-tag">{{ result.shiShen[p.key].zhi }}</div>
            </div>
            <div class="col-canggan" v-if="result.shiShen">
              <div class="canggan-label">藏干</div>
              <div class="canggan-list">
                <span class="cg-item" v-for="cg in result.shiShen[p.key].cangGan" :key="cg.gan">
                  {{ cg.gan }}<small>{{ cg.shiShen }}</small>
                </span>
              </div>
            </div>
            <div class="col-kong">空亡: {{ result.bazi[p.key].kong }}</div>
            <div class="col-shensha">
              <span class="shensha-tag" v-for="s in result.bazi[p.key].shensha" :key="s">{{ s }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 五行分析 -->
      <div class="result-card" v-if="result.wuxing">
        <div class="panel-title">五行分析</div>
        <div class="wuxing-summary">
          <div class="wx-pattern">日主五行: <strong>{{ result.wuxing.dayWx }}</strong> | 格局: <strong :class="result.wuxing.pattern === '身强' ? 'text-red' : 'text-blue'">{{ result.wuxing.pattern }}</strong></div>
          <div class="wx-gods">
            <span class="god-tag god-yong">用神: {{ result.wuxing.yongShen }}</span>
            <span class="god-tag god-xi">喜神: {{ result.wuxing.xiShen }}</span>
            <span class="god-tag god-ji">忌神: {{ result.wuxing.jiShen }}</span>
          </div>
        </div>
        <div class="wuxing-bars">
          <div class="wx-bar-item" v-for="wx in wuxingList" :key="wx.name">
            <div class="wx-bar-label">{{ wx.name }}</div>
            <div class="wx-bar-track">
              <div class="wx-bar-fill" :style="{ width: (result.wuxing.percent[wx.name] || 0) + '%', background: wx.color }"></div>
            </div>
            <div class="wx-bar-num">{{ result.wuxing.count[wx.name] || 0 }}</div>
          </div>
        </div>
      </div>

      <!-- 大运流年 -->
      <div class="result-card" v-if="result.dayun?.length">
        <div class="panel-title">大运流年</div>
        <div class="dayun-scroll">
          <div class="dayun-item" v-for="(dy, idx) in result.dayun" :key="idx">
            <div class="dy-gz">{{ dy.ganZhi }}</div>
            <div class="dy-age">{{ dy.startAge }}-{{ dy.endAge }}岁</div>
            <div class="dy-year">{{ dy.startYear }}-{{ dy.endYear }}</div>
          </div>
        </div>
        <div class="liunian-section" v-if="result.liuNian?.length">
          <div class="section-sub-title">近年流年</div>
          <div class="liunian-list">
            <div class="ln-item" v-for="ln in result.liuNian" :key="ln.year">
              <div class="ln-year">{{ ln.year }}</div>
              <div class="ln-gz">{{ ln.ganZhi }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 命理解读 -->
      <div class="result-card" v-if="result.interpretation">
        <div class="panel-title">命理解读</div>
        <div class="interp-list">
          <div class="interp-item" v-for="section in interpSections" :key="section.key">
            <div class="interp-icon">{{ section.icon }}</div>
            <div class="interp-content">
              <div class="interp-title">{{ section.title }}</div>
              <div class="interp-text">{{ result.interpretation[section.key] }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { calculateBazi, getBaziHistory, getBaziHistoryDetail, deleteBaziHistory } from '../../api'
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
import { EditPen, Clock, DataAnalysis, MagicStick } from '@element-plus/icons-vue'

const activeTab = ref('input')
const loading = ref(false)
const result = ref(null)

const pillars = [
  { key: 'year', label: '年柱' },
  { key: 'month', label: '月柱' },
  { key: 'day', label: '日柱' },
  { key: 'hour', label: '时柱' },
]

const wuxingList = [
  { name: '木', color: '#22c55e' },
  { name: '火', color: '#ef4444' },
  { name: '土', color: '#eab308' },
  { name: '金', color: '#94a3b8' },
  { name: '水', color: '#3b82f6' },
]

const interpSections = [
  { key: 'personality', title: '性格分析', icon: '🎭' },
  { key: 'career', title: '事业方向', icon: '💼' },
  { key: 'marriage', title: '婚姻感情', icon: '💕' },
  { key: 'health', title: '健康建议', icon: '🏥' },
  { key: 'summary', title: '综合总评', icon: '📋' },
]

const now = new Date()
const form = ref({
  name: '', gender: '男', birthType: 'solar',
  year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate(),
  hour: 12, minute: 0, isLeapMonth: false,
  region: '', longitude: 120, latitude: 30,
})

const yearOptions = computed(() => { const arr = []; for (let y = 2100; y >= 1900; y--) arr.push(y); return arr })

function zhiLabel(hour) {
  return ['子','丑','丑','寅','寅','卯','卯','辰','辰','巳','巳','午','午','未','未','申','申','酉','酉','戌','戌','亥','亥','子'][hour] || '子'
}

const historyList = ref([])
const historyPage = ref(1)
const historyTotal = ref(0)

async function handleCalculate() {
  loading.value = true
  try {
    const res = await calculateBazi(form.value)
    if (res.code === 200) { result.value = res.data; activeTab.value = 'result'; ElMessage.success('排盘成功') }
    else if (/额度|429|上限/.test(res.msg)) { showQuotaDialog(res.msg) }
    else ElMessage.error(res.msg)
  } finally { loading.value = false }
}

async function fetchHistory() {
  try {
    const res = await getBaziHistory({ page: historyPage.value, pageSize: 20 })
    if (res.code === 200) { historyList.value = res.data.list; historyTotal.value = res.data.total }
  } catch (e) {}
}

async function viewHistory(id) {
  try {
    const res = await getBaziHistoryDetail(id)
    if (res.code === 200) {
      const ts = res.data.trueSolarTime
      result.value = {
        name: res.data.name, gender: res.data.gender, region: res.data.region,
        solar: res.data.solar, lunar: res.data.lunar,
        trueSolarTime: { hour: parseInt(String(ts).split(':')[0]), minute: parseInt(String(ts).split(':')[1]), diff: 0 },
        bazi: res.data.bazi, shiShen: null, wuxing: null, dayun: null, liuNian: null, interpretation: null,
      }
      activeTab.value = 'result'
    }
  } catch (e) {}
}

async function doDelete(id) {
  const res = await deleteBaziHistory(id)
  if (res.code === 200) { ElMessage.success('删除成功'); fetchHistory() }
}

function formatDate(date) { if (!date) return ''; return new Date(date).toLocaleString('zh-CN') }

const wuXingGan = { '甲': 'wood', '乙': 'wood', '丙': 'fire', '丁': 'fire', '戊': 'earth', '己': 'earth', '庚': 'metal', '辛': 'metal', '壬': 'water', '癸': 'water' }
const wuXingZhi = { '子': 'water', '丑': 'earth', '寅': 'wood', '卯': 'wood', '辰': 'earth', '巳': 'fire', '午': 'fire', '未': 'earth', '申': 'metal', '酉': 'metal', '戌': 'earth', '亥': 'water' }
function getWuXingClass(char) { return wuXingGan[char] || wuXingZhi[char] || '' }
</script>

<style scoped>
.tabs { display: flex; gap: 4px; margin-bottom: 20px; border-bottom: 2px solid #e4e7ed; }
.tab { padding: 12px 24px; cursor: pointer; font-size: 14px; font-weight: 500; color: #909399; border-bottom: 2px solid transparent; margin-bottom: -2px; transition: all 0.25s; display: flex; align-items: center; gap: 6px; }
.tab:hover { color: #409eff; }
.tab.active { color: #409eff; border-bottom-color: #409eff; }

.form-card, .history-card, .result-card { background: #fff; border-radius: 12px; padding: 28px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); margin-bottom: 20px; }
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

.bazi-pill-group { display: flex; gap: 6px; }
.bazi-pill { display: inline-flex; align-items: center; justify-content: center; padding: 4px 10px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; border-radius: 6px; font-size: 13px; font-weight: 600; letter-spacing: 2px; }
.cell-bold { font-weight: 600; }
.pagination { margin-top: 20px; display: flex; justify-content: center; }

.result-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.result-name { font-size: 20px; font-weight: 700; color: #1d1d1f; }
.result-meta { display: flex; gap: 8px; }

.date-info { display: flex; justify-content: center; align-items: center; padding: 20px; background: linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%); border-radius: 10px; }
.date-item { text-align: center; flex: 1; }
.date-label { font-size: 12px; color: #909399; margin-bottom: 6px; font-weight: 500; }
.date-value { font-size: 15px; color: #303133; font-weight: 600; }
.date-value small { font-weight: 400; color: #909399; font-size: 12px; }
.date-divider { width: 1px; height: 36px; background: #dcdfe6; }

.panel-title { font-size: 16px; font-weight: 700; color: #1d1d1f; margin-bottom: 20px; text-align: center; }

.bazi-columns { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.bazi-col { text-align: center; background: #f8f9fb; border-radius: 10px; padding: 16px 12px; }
.col-header { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 10px; }
.col-body { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
.gz-cell { width: 56px; height: 56px; margin: 0 auto; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800; border-radius: 8px; }
.gz-cell.wood { background: #dcf8e8; color: #16a34a; }
.gz-cell.fire { background: #fde3e3; color: #dc2626; }
.gz-cell.earth { background: #fef3cd; color: #a16207; }
.gz-cell.metal { background: #e8eaed; color: #475569; }
.gz-cell.water { background: #d6eaff; color: #2563eb; }

.col-label { display: flex; gap: 4px; justify-content: center; margin-bottom: 6px; }
.ss-tag { font-size: 11px; padding: 2px 8px; border-radius: 10px; background: #f0f0f0; color: #606266; }
.col-canggan { margin-bottom: 8px; }
.canggan-label { font-size: 11px; color: #909399; margin-bottom: 4px; }
.canggan-list { display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; }
.cg-item { font-size: 12px; font-weight: 600; color: #303133; }
.cg-item small { font-size: 10px; color: #909399; margin-left: 2px; }
.col-kong { font-size: 12px; color: #909399; margin-bottom: 6px; }
.col-shensha { min-height: 24px; }
.shensha-tag { display: inline-block; padding: 2px 8px; margin: 2px; font-size: 11px; background: #ecf5ff; color: #409eff; border-radius: 10px; }

.wuxing-summary { text-align: center; margin-bottom: 24px; }
.wx-pattern { font-size: 15px; color: #303133; margin-bottom: 12px; }
.text-red { color: #dc2626; }
.text-blue { color: #2563eb; }
.wx-gods { display: flex; justify-content: center; gap: 12px; }
.god-tag { padding: 4px 16px; border-radius: 16px; font-size: 13px; font-weight: 600; }
.god-yong { background: #dcfce7; color: #16a34a; }
.god-xi { background: #dbeafe; color: #2563eb; }
.god-ji { background: #fee2e2; color: #dc2626; }

.wuxing-bars { max-width: 500px; margin: 0 auto; }
.wx-bar-item { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.wx-bar-label { width: 30px; font-size: 14px; font-weight: 600; text-align: center; }
.wx-bar-track { flex: 1; height: 20px; background: #f0f0f0; border-radius: 10px; overflow: hidden; }
.wx-bar-fill { height: 100%; border-radius: 10px; transition: width 0.5s; min-width: 4px; }
.wx-bar-num { width: 36px; font-size: 13px; color: #606266; text-align: right; }

.dayun-scroll { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 12px; }
.dayun-item { flex-shrink: 0; text-align: center; padding: 16px 20px; background: linear-gradient(135deg, #f5f7fa, #e8ecf1); border-radius: 10px; min-width: 100px; }
.dy-gz { font-size: 22px; font-weight: 800; color: #1d1d1f; margin-bottom: 6px; }
.dy-age { font-size: 12px; color: #409eff; font-weight: 600; }
.dy-year { font-size: 11px; color: #909399; }

.liunian-section { margin-top: 20px; }
.section-sub-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 12px; }
.liunian-list { display: flex; gap: 12px; flex-wrap: wrap; }
.ln-item { text-align: center; padding: 10px 16px; background: #f8f9fb; border-radius: 8px; min-width: 80px; }
.ln-year { font-size: 13px; color: #909399; }
.ln-gz { font-size: 16px; font-weight: 700; color: #1d1d1f; }

.interp-list { display: flex; flex-direction: column; gap: 20px; }
.interp-item { display: flex; gap: 16px; padding: 20px; background: #f8f9fb; border-radius: 10px; }
.interp-icon { font-size: 28px; flex-shrink: 0; }
.interp-content { flex: 1; }
.interp-title { font-size: 15px; font-weight: 700; color: #1d1d1f; margin-bottom: 8px; }
.interp-text { font-size: 14px; color: #4b5563; line-height: 1.7; }

@media (max-width: 768px) {
  .bazi-columns { grid-template-columns: repeat(2, 1fr); }
  .date-info { flex-wrap: wrap; gap: 12px; }
  .date-divider { display: none; }
  .result-top { flex-direction: column; gap: 8px; align-items: flex-start; }
}

@media (max-width: 640px) {
  .form-card, .history-card, .result-card { padding: 20px 16px; }
  .form-section { padding: 16px 12px; }
  .tabs { overflow-x: auto; }
  .tab { padding: 10px 16px; font-size: 13px; white-space: nowrap; }
  .gz-cell { width: 44px; height: 44px; font-size: 22px; }
  .bazi-columns { gap: 8px; }
  .bazi-col { padding: 12px 8px; }
  .wx-gods { flex-wrap: wrap; gap: 8px; }
  .god-tag { font-size: 12px; padding: 3px 12px; }
  .interp-item { padding: 16px; gap: 12px; }
  .interp-icon { font-size: 22px; }
  .interp-text { font-size: 13px; }
  .history-table { overflow-x: auto; }
  .submit-btn { padding: 12px 32px; font-size: 15px; }
}
</style>
