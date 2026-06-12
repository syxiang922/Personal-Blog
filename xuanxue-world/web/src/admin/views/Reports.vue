<template>
  <div class="reports-page" v-loading="loading">
    <section class="reports-shell">
      <section class="overview-card">
        <div class="overview-copy">
          <span class="section-kicker">报告资料库</span>
          <h1>我的报告</h1>
          <p>您过往生成的所有命理报告都在这里，方便统一检索、归档和回看。</p>
        </div>

        <div class="overview-stats">
          <article v-for="item in overviewStats" :key="item.label" class="overview-stat">
            <strong>{{ item.value }}</strong>
            <span>{{ item.label }}</span>
          </article>
        </div>
      </section>

      <section class="filter-card">
        <div class="status-line">
          <span>最近创建 {{ latestDate }}</span>
          <span>正在生成 {{ generatingCount }}</span>
          <span>生成失败 {{ failedCount }}</span>
          <span>当前结果 {{ visibleReports.length }}</span>
        </div>

        <div class="filter-row">
          <el-input v-model="keyword" class="search-input" placeholder="搜索姓名、生日、报告或备注" clearable size="large">
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>

          <div class="filter-groups">
            <div class="filter-group">
              <span class="filter-group__label">状态</span>
              <button
                v-for="item in statusOptions"
                :key="item.value"
                type="button"
                :class="['filter-pill', { 'filter-pill--active': statusFilter === item.value }]"
                @click="statusFilter = item.value"
              >
                {{ item.label }}
              </button>
            </div>

            <div class="filter-group">
              <span class="filter-group__label">类型</span>
              <button
                v-for="item in typeOptions"
                :key="item.value"
                type="button"
                :class="['filter-pill', { 'filter-pill--active': typeFilter === item.value }]"
                @click="typeFilter = item.value"
              >
                {{ item.label }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="workspace-card">
        <aside class="profile-rail">
          <div class="rail-head">
            <div>
              <span class="rail-head__kicker">👥 档案列表</span>
              <h2>档案列表</h2>
            </div>
            <span class="rail-head__count">{{ filteredArchives.length }}</span>
          </div>

          <div v-if="filteredArchives.length" class="profile-list">
            <button
              v-for="archive in filteredArchives"
              :key="archive.key"
              type="button"
              :class="['profile-item', { 'profile-item--active': selectedArchiveKey === archive.key }]"
              @click="selectedArchiveKey = archive.key"
            >
              <div class="profile-item__avatar">{{ archive.gender === '女' ? '女' : '男' }}</div>
              <div class="profile-item__body">
                <strong>{{ archive.birthDate || '未填写生日' }}</strong>
                <span>{{ archive.gender || '未知' }} · {{ archive.birthHour || '未知时' }} · {{ archive.reports.length }}份报告</span>
              </div>
              <div class="profile-item__arrow">›</div>
            </button>
          </div>
          <div v-else class="empty-panel empty-panel--slim">
            <div class="empty-panel__icon">⌂</div>
            <p>暂时还没有匹配的档案</p>
          </div>
        </aside>

        <section class="detail-stage">
          <template v-if="selectedArchive">
            <div class="detail-head">
              <span class="detail-head__kicker">当前档案</span>
            </div>

            <div class="detail-tabs">
              <button
                type="button"
                :class="['detail-tab', { 'detail-tab--active': detailType === 'ziwei' }]"
                @click="detailType = 'ziwei'"
              >
                紫微斗数 · {{ selectedArchive.typeCounts.ziwei || 0 }}
              </button>
              <button
                type="button"
                :class="['detail-tab', { 'detail-tab--active': detailType === 'bazi' }]"
                @click="detailType = 'bazi'"
              >
                四柱八字 · {{ selectedArchive.typeCounts.bazi || 0 }}
              </button>
              <button
                type="button"
                :class="['detail-tab', { 'detail-tab--active': detailType === 'all' }]"
                @click="detailType = 'all'"
              >
                全部 · {{ selectedArchive.reports.length }}
              </button>
            </div>

            <div v-if="visibleReports.length" class="report-stack">
              <article v-for="report in visibleReports" :key="report.key" class="report-card">
                <div class="report-card__rail"></div>

                <div class="report-card__content">
                  <div class="report-card__header">
                    <div class="report-card__main">
                      <div class="report-card__badges">
                        <span class="badge badge--type">{{ report.typeLabel }}</span>
                        <span class="badge badge--status">生成完毕</span>
                      </div>
                      <h3>{{ report.title }}</h3>

                      <label class="note-box">
                        <span>📝</span>
                        <input v-model="reportNotes[report.key]" type="text" placeholder="点击添加备注..." />
                      </label>
                    </div>

                    <div class="report-card__actions">
                      <button type="button" class="action-btn action-btn--primary" @click="handleView(report)">查看</button>
                      <button type="button" class="action-btn action-btn--ghost" @click="handleShare(report)">分享</button>
                      <button type="button" class="action-btn action-btn--upgrade" @click="router.push('/admin/my-quota')">升级</button>
                      <button type="button" class="icon-btn" @click="handleDelete(report.key)">🗑</button>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            <div v-else class="empty-panel">
              <div class="empty-panel__icon">☰</div>
              <p>当前筛选下暂无报告</p>
            </div>
          </template>

          <div v-else class="empty-panel">
            <div class="empty-panel__icon">⌂</div>
            <p>还没有可查看的报告档案</p>
          </div>
        </section>
      </section>

      <section class="share-card">
        <div class="share-card__head">
          <div>
            <h2>🔗 分享管理</h2>
            <p>管理发出的权限，也查看别人分享给你的报告。</p>
          </div>
        </div>

        <div class="share-segment">
          <button type="button" :class="['share-segment__item', { 'share-segment__item--active': shareMode === 'mine' }]" @click="shareMode = 'mine'">
            我分享的报告 · {{ myShares.length }}
          </button>
          <button type="button" :class="['share-segment__item', { 'share-segment__item--active': shareMode === 'received' }]" @click="shareMode = 'received'">
            分享给我的报告 · {{ receivedShares.length }}
          </button>
        </div>

        <div v-if="activeShareList.length" class="share-list">
          <article v-for="share in activeShareList" :key="share.id" class="share-item">
            <div class="share-item__main">
              <strong>{{ share.title }}</strong>
              <span>{{ share.subjectName }} · {{ share.typeLabel }}</span>
              <em>{{ formatDateTime(share.createdAt) }}</em>
            </div>
            <div class="share-item__actions">
              <button type="button" class="mini-btn mini-btn--ghost" @click="copyShareUrl(share.url)">复制链接</button>
              <button type="button" class="mini-btn mini-btn--primary" @click="openShareUrl(share.url)">查看解析</button>
            </div>
          </article>
        </div>
        <div v-else class="empty-panel empty-panel--large">
          <div class="empty-panel__icon">▣</div>
          <h3>{{ shareMode === 'mine' ? '暂无分享的报告' : '暂未收到分享的报告' }}</h3>
          <p>{{ shareMode === 'mine' ? '你主动分享出去的报告会显示在这里。' : '他人分享给你的报告会显示在这里。' }}</p>
        </div>
      </section>

      <footer class="reports-footer">
        本站内容基于传统国学数据模型，仅供文化研究与娱乐参考，切勿迷信。使用本服务即代表您同意我们的
        <a href="javascript:void(0)" @click="openDisclaimer">《免责声明与服务条款》</a>
      </footer>
    </section>
  </div>

  <DisclaimerModal ref="disclaimerRef" />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { getBaziHistory, getZiweiHistory } from '../../api'
import {
  ensureInsight,
  ensureShareRecord,
  listMyShares,
  listReceivedShares,
} from '../../utils/reportInsight'
import DisclaimerModal from '../../components/DisclaimerModal.vue'

const router = useRouter()

const disclaimerRef = ref(null)
const openDisclaimer = () => {
  disclaimerRef.value?.open()
}

const loading = ref(false)
const keyword = ref('')
const typeFilter = ref('all')
const statusFilter = ref('all')
const detailType = ref('all')
const shareMode = ref('mine')
const selectedArchiveKey = ref('')
const reports = ref([])
const reportNotes = ref({})
const currentUser = ref(null)
const mySharesState = ref([])
const receivedSharesState = ref([])

const typeOptions = [
  { value: 'all', label: '全部' },
  { value: 'ziwei', label: '紫微斗数' },
  { value: 'bazi', label: '四柱八字' },
]

const statusOptions = [
  { value: 'all', label: '全部' },
  { value: 'completed', label: '生成完毕' },
  { value: 'generating', label: '正在生成' },
  { value: 'failed', label: '生成失败' },
]

const archives = computed(() => {
  const grouped = new Map()
  reports.value.forEach(report => {
    const key = `${report.name || '匿名'}|${report.birthDate || '未知'}|${report.gender || ''}|${report.birthHour || ''}`
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        name: report.name || '',
        birthDate: report.birthDate || '',
        birthHour: report.birthHour || '',
        gender: report.gender || '',
        reports: [],
        typeCounts: { ziwei: 0, bazi: 0 },
      })
    }
    const archive = grouped.get(key)
    archive.reports.push(report)
    archive.typeCounts[report.type] += 1
  })

  return Array.from(grouped.values())
    .map(archive => ({
      ...archive,
      reports: archive.reports.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
    }))
    .sort((a, b) => new Date(b.reports[0]?.createdAt || 0) - new Date(a.reports[0]?.createdAt || 0))
})

const filteredArchives = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return archives.value.filter(archive => {
    const texts = [
      archive.name,
      archive.birthDate,
      archive.birthHour,
      archive.gender,
      ...archive.reports.flatMap(report => [report.title, report.note || '', reportNotes.value[report.key] || '']),
    ].join(' ').toLowerCase()

    const matchKeyword = !kw || texts.includes(kw)
    const matchType = typeFilter.value === 'all' || archive.reports.some(report => report.type === typeFilter.value)
    const matchStatus = statusFilter.value === 'all' || archive.reports.some(report => report.status === statusFilter.value)

    return matchKeyword && matchType && matchStatus
  })
})

const selectedArchive = computed(() => filteredArchives.value.find(item => item.key === selectedArchiveKey.value) || filteredArchives.value[0] || null)

const visibleReports = computed(() => {
  if (!selectedArchive.value) return []
  return selectedArchive.value.reports.filter(report => detailType.value === 'all' || report.type === detailType.value)
})

const latestDate = computed(() => {
  const latest = reports.value[0]?.createdAt
  return latest ? new Date(latest).toLocaleDateString('zh-CN') : '--'
})

const generatingCount = computed(() => reports.value.filter(item => item.status === 'generating').length)
const failedCount = computed(() => reports.value.filter(item => item.status === 'failed').length)
const completedCount = computed(() => reports.value.filter(item => item.status === 'completed').length)

const overviewStats = computed(() => ([
  { label: '报告', value: reports.value.length },
  { label: '档案', value: archives.value.length },
  { label: '完成', value: completedCount.value },
  { label: '分享', value: mySharesState.value.length },
]))

const myShares = computed(() => mySharesState.value)
const receivedShares = computed(() => receivedSharesState.value)
const activeShareList = computed(() => (shareMode.value === 'mine' ? myShares.value : receivedShares.value))

const normalizeZiwei = item => ({
  key: `ziwei-${item.id}`,
  id: item.id,
  type: 'ziwei',
  status: 'completed',
  typeLabel: '紫微斗数',
  title: '本命报告 - 命盘根基与先天格局',
  name: item.name || '',
  gender: item.gender || '',
  birthDate: item.birthDate || '',
  birthHour: item.birthHour || item.birthTime || '未时',
  createdAt: item.createdAt,
  note: item.note || '',
})

const normalizeBazi = item => ({
  key: `bazi-${item.id}`,
  id: item.id,
  type: 'bazi',
  status: 'completed',
  typeLabel: '四柱八字',
  title: '本命报告 - 五行格局与运势脉络',
  name: item.name || '',
  gender: item.gender || '',
  birthDate: item.birthDate || '',
  birthHour: item.birthHour || item.birthTime || '未时',
  createdAt: item.createdAt,
  note: item.note || '',
})

const formatDateTime = value => (value ? new Date(value).toLocaleString('zh-CN') : '--')

const syncShareState = () => {
  const userId = String(currentUser.value?.id || '')
  if (!userId) {
    mySharesState.value = []
    receivedSharesState.value = []
    return
  }
  mySharesState.value = listMyShares(userId)
  receivedSharesState.value = listReceivedShares(userId)
}

const handleView = report => {
  const insight = ensureInsight({ ...report, note: reportNotes.value[report.key] || report.note || '' }, currentUser.value)
  router.push(`/report-insight/${insight.id}`)
}

const handleShare = async report => {
  const insight = ensureInsight({ ...report, note: reportNotes.value[report.key] || report.note || '' }, currentUser.value)
  const share = ensureShareRecord(insight, window.location.origin)
  syncShareState()
  try {
    await navigator.clipboard.writeText(share.url)
    ElMessage.success('已复制分享链接，并收录到分享管理')
  } catch {
    ElMessage.success('分享链接已生成，并收录到分享管理')
  }
}

const copyShareUrl = async url => {
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('链接已复制')
  } catch {
    ElMessage.warning('当前环境暂时无法自动复制')
  }
}

const openShareUrl = url => {
  const target = url.replace(window.location.origin, '')
  router.push(target)
}

const handleDelete = key => {
  reports.value = reports.value.filter(item => item.key !== key)
  if (!reports.value.some(item => item.key === key)) {
    selectedArchiveKey.value = filteredArchives.value[0]?.key || ''
  }
  ElMessage.success('已从当前列表移除')
}

const loadData = async () => {
  loading.value = true
  try {
    currentUser.value = JSON.parse(localStorage.getItem('user') || 'null')

    const [ziweiRes, baziRes] = await Promise.all([
      getZiweiHistory({ page: 1, pageSize: 50 }),
      getBaziHistory({ page: 1, pageSize: 50 }),
    ])

    const ziweiList = ziweiRes.code === 200 ? (ziweiRes.data?.list || []).map(normalizeZiwei) : []
    const baziList = baziRes.code === 200 ? (baziRes.data?.list || []).map(normalizeBazi) : []
    reports.value = [...ziweiList, ...baziList].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    selectedArchiveKey.value = archives.value[0]?.key || ''
    syncShareState()
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.reports-page {
  --report-ink: #2f2458;
  --report-muted: #857ca4;
  --report-line: #eadffb;
  --report-surface: rgba(255, 255, 255, 0.96);
  --report-accent: #7a5cff;
  --report-accent-soft: #f4f0ff;
  --report-shadow: 0 4px 20px rgba(122, 92, 255, 0.05);
  min-height: 100%;
  background:
    radial-gradient(circle at top left, rgba(122, 92, 255, 0.07), transparent 24%),
    linear-gradient(180deg, #fdfcff 0%, #f8f6ff 100%);
  color: var(--report-ink);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.reports-shell {
  max-width: 1220px;
  margin: 0 auto;
  padding: 10px 8px 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.overview-card,
.filter-card,
.workspace-card,
.share-card {
  border-radius: 12px;
  border: 1px solid var(--report-line);
  background: var(--report-surface);
  box-shadow: var(--report-shadow);
}

.overview-card {
  padding: 20px 24px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}

.section-kicker,
.rail-head__kicker,
.detail-head__kicker {
  display: inline-flex;
  align-items: center;
  color: #d37f67;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.overview-copy h1 {
  margin: 8px 0 8px;
  font-size: 38px;
  line-height: 1;
  color: var(--report-ink);
}

.overview-copy p,
.share-card__head p,
.reports-footer {
  margin: 0;
  color: var(--report-muted);
  font-size: 13px;
  line-height: 1.75;
}

.overview-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(84px, 1fr));
  min-width: 380px;
  border: 1px solid var(--report-line);
  border-radius: 12px;
  overflow: hidden;
}

.overview-stat {
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.72);
  border-right: 1px solid var(--report-line);
}

.overview-stat:last-child {
  border-right: none;
}

.overview-stat strong {
  display: block;
  margin-bottom: 4px;
  font-size: 26px;
  line-height: 1;
}

.overview-stat span {
  color: var(--report-muted);
  font-size: 12px;
}

.filter-card {
  padding: 16px 18px;
}

.status-line {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 14px;
  color: var(--report-muted);
  font-size: 12px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.search-input {
  flex: 1;
}

.filter-groups {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-group__label {
  color: var(--report-muted);
  font-size: 12px;
}

.filter-pill,
.detail-tab,
.share-segment__item,
.mini-btn {
  height: 32px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--report-line);
  background: #fff;
  color: #6e6491;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s ease;
}

.filter-pill--active,
.detail-tab--active,
.share-segment__item--active {
  border-color: rgba(122, 92, 255, 0.28);
  background: var(--report-accent-soft);
  color: var(--report-accent);
}

.workspace-card {
  display: grid;
  grid-template-columns: minmax(290px, 35%) minmax(0, 65%);
  overflow: hidden;
}

.profile-rail {
  padding: 18px 16px;
  border-right: 1px solid var(--report-line);
  background: linear-gradient(180deg, rgba(250, 247, 255, 0.86), rgba(255, 255, 255, 0.98));
}

.rail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.rail-head h2,
.share-card__head h2 {
  margin: 6px 0 0;
  font-size: 22px;
  color: var(--report-ink);
}

.rail-head__count {
  min-width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #eff5ef;
  color: #567166;
  font-size: 14px;
  font-weight: 700;
}

.profile-list {
  max-height: 520px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 4px;
}

.profile-list::-webkit-scrollbar {
  width: 6px;
}

.profile-list::-webkit-scrollbar-thumb {
  background: rgba(122, 92, 255, 0.22);
  border-radius: 999px;
}

.profile-item {
  width: 100%;
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--report-line);
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: 0.2s ease;
}

.profile-item--active {
  background: #f4f0ff;
  border-color: rgba(122, 92, 255, 0.2);
}

.profile-item__avatar {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(122, 92, 255, 0.1);
  color: var(--report-accent);
  font-size: 13px;
  font-weight: 700;
}

.profile-item__body strong {
  display: block;
  margin-bottom: 4px;
  color: var(--report-ink);
  font-size: 14px;
}

.profile-item__body span,
.empty-panel p {
  color: var(--report-muted);
  font-size: 12px;
  line-height: 1.65;
}

.profile-item__arrow {
  color: #a89bcf;
  font-size: 20px;
  line-height: 1;
}

.detail-stage {
  padding: 20px;
}

.detail-head {
  margin-bottom: 12px;
}

.detail-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.report-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.report-card {
  display: grid;
  grid-template-columns: 4px minmax(0, 1fr);
  border-radius: 12px;
  border: 1px solid var(--report-line);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(250, 247, 255, 0.94));
  overflow: hidden;
  box-shadow: var(--report-shadow);
}

.report-card__rail {
  background: linear-gradient(180deg, #7a5cff, #b59dff);
}

.report-card__content {
  padding: 16px;
}

.report-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.report-card__main {
  flex: 1;
  min-width: 0;
}

.report-card__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.badge {
  height: 26px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.badge--type {
  background: rgba(122, 92, 255, 0.1);
  color: #7a5cff;
}

.badge--status {
  background: rgba(71, 176, 125, 0.12);
  color: #3f9d6d;
}

.report-card h3 {
  margin: 0 0 12px;
  color: var(--report-ink);
  font-size: 18px;
  line-height: 1.45;
}

.report-card__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.action-btn,
.icon-btn {
  height: 34px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.action-btn--primary,
.mini-btn--primary {
  background: var(--report-accent);
  color: #fff;
}

.action-btn--ghost,
.mini-btn--ghost {
  background: #fff;
  border-color: rgba(122, 92, 255, 0.22);
  color: var(--report-accent);
}

.action-btn--upgrade {
  background: linear-gradient(135deg, #a96bff, #ff9cc5);
  color: #fff;
}

.icon-btn {
  min-width: 34px;
  padding: 0 10px;
  background: transparent;
  color: #e55d5d;
}

.note-box {
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px dashed #d9cff3;
  background: rgba(249, 246, 255, 0.88);
}

.note-box span {
  color: #9a8bc5;
  font-size: 13px;
}

.note-box input {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #5b5278;
  font-size: 13px;
}

.share-card {
  padding: 20px 22px 24px;
}

.share-card__head {
  margin-bottom: 14px;
}

.share-segment {
  display: inline-flex;
  gap: 10px;
  margin-bottom: 18px;
}

.share-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.share-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid var(--report-line);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(249, 245, 255, 0.88));
}

.share-item__main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.share-item__main strong {
  color: var(--report-ink);
  font-size: 14px;
}

.share-item__main span,
.share-item__main em {
  color: var(--report-muted);
  font-size: 12px;
  font-style: normal;
}

.share-item__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.empty-panel {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-radius: 12px;
  border: 1px dashed #dfd4f6;
  background: linear-gradient(180deg, rgba(253, 251, 255, 0.96), rgba(247, 244, 255, 0.82));
  text-align: center;
}

.empty-panel--slim {
  min-height: 160px;
}

.empty-panel--large {
  min-height: 240px;
}

.empty-panel__icon {
  width: 54px;
  height: 54px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 18px;
  border: 1px solid #ddd3f6;
  color: #b4aacd;
  font-size: 22px;
}

.empty-panel h3 {
  margin: 0;
  color: var(--report-ink);
  font-size: 18px;
}

.reports-footer {
  padding: 2px 0 0;
  text-align: center;
}

.reports-footer a {
  color: var(--report-accent);
  text-decoration: underline;
}

@media (max-width: 1100px) {
  .overview-card,
  .filter-row,
  .workspace-card,
  .share-item {
    display: flex;
    flex-direction: column;
  }

  .overview-stats {
    min-width: 0;
    width: 100%;
  }

  .profile-rail {
    border-right: none;
    border-bottom: 1px solid var(--report-line);
  }

  .report-card__header {
    flex-direction: column;
  }

  .report-card__actions,
  .share-item__actions {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .reports-shell {
    padding: 0 0 20px;
  }

  .overview-card,
  .filter-card,
  .detail-stage,
  .profile-rail,
  .share-card {
    padding-left: 16px;
    padding-right: 16px;
  }

  .overview-copy h1 {
    font-size: 30px;
  }

  .overview-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .overview-stat:nth-child(2) {
    border-right: none;
  }

  .overview-stat:nth-child(-n + 2) {
    border-bottom: 1px solid var(--report-line);
  }

  .share-segment {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
