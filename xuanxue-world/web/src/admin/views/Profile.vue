<template>
  <div class="profile-home" v-loading="loading">
    <section class="profile-hero">
      <div class="profile-hero__content">
        <div class="profile-hero__identity">
          <el-avatar :size="92" :src="avatarUrl || undefined" class="profile-avatar">
            {{ form.nickname?.charAt(0) || '?' }}
          </el-avatar>
          <div class="profile-hero__meta">
            <div class="profile-hero__name">
              <h1>{{ form.nickname || '未命名用户' }}</h1>
              <button type="button" class="link-btn" @click="scrollToEditor">编辑资料</button>
            </div>
            <div class="profile-hero__subline">来到玄学世界第 {{ daysSinceJoin }} 天</div>
            <div class="profile-hero__info">用户 ID：{{ userIdText }} · 注册时间：{{ joinDateText }}</div>
            <div class="profile-hero__tags">
              <span>同行渡道人</span>
              <span>{{ roleText }}</span>
            </div>
          </div>
        </div>

        <div class="profile-hero__actions">
          <router-link to="/admin/reports" class="hero-action hero-action--primary">查看报告一览</router-link>
          <router-link to="/admin/invite-friends" class="hero-action">邀请好友</router-link>
        </div>
      </div>
    </section>

    <section class="profile-stats">
      <article v-for="card in statCards" :key="card.label" class="stat-card">
        <div class="stat-card__label">{{ card.label }}</div>
        <div class="stat-card__value">{{ card.value }}</div>
      </article>

      <article class="coin-card">
        <div class="coin-card__label">我的璞玉</div>
        <div class="coin-card__value">{{ remainJade }}</div>
        <p>可用于解读报告、梅花易数、合盘、同盘参。</p>
        <div class="coin-card__actions">
          <router-link to="/admin/my-quota" class="mini-action mini-action--primary">充值璞玉</router-link>
          <router-link to="/admin/my-quota" class="mini-action">查看明细</router-link>
        </div>
      </article>
    </section>

    <section class="profile-grid">
      <article class="dashboard-card benefits-card">
        <div class="section-title">
          <span class="section-dot"></span>
          <h2>我的权益</h2>
        </div>
        <div class="benefits-content">
          <div>
            <h3>邀请好友通宝福利</h3>
            <ul>
              <li>邀请好友注册可获得璞玉奖励</li>
              <li>完成初次探索后双方都能收到加赠</li>
              <li>报告一览会持续沉淀你的命理档案</li>
            </ul>
          </div>
          <router-link to="/admin/invite-friends" class="hero-action hero-action--primary">去邀请</router-link>
        </div>
      </article>

      <article class="dashboard-card badges-card">
        <div class="section-title">
          <span class="section-dot"></span>
          <h2>我的勋章</h2>
        </div>
        <div class="badge-grid">
          <div v-for="badge in badges" :key="badge.title" class="badge-card">
            <div class="badge-card__coin">{{ badge.coin }}</div>
            <strong>{{ badge.title }}</strong>
            <span>{{ badge.desc }}</span>
          </div>
        </div>
      </article>
    </section>

    <section class="dashboard-card">
      <div class="section-title">
        <span class="section-dot"></span>
        <h2>常用入口</h2>
      </div>
      <div class="quick-links">
        <router-link v-for="entry in quickEntries" :key="entry.to" :to="entry.to" class="quick-link">
          {{ entry.label }}
        </router-link>
      </div>
    </section>

    <section ref="editorRef" class="dashboard-card editor-card">
      <div class="section-title">
        <span class="section-dot"></span>
        <h2>个人资料</h2>
      </div>

      <el-form :model="form" label-position="top" class="profile-form">
        <div class="profile-form__avatar">
          <el-avatar :size="72" :src="avatarUrl || undefined" class="profile-avatar">
            {{ form.nickname?.charAt(0) || '?' }}
          </el-avatar>
          <el-upload
            :show-file-list="false"
            :before-upload="beforeAvatarUpload"
            :http-request="handleAvatarUpload"
            accept="image/jpeg,image/png,image/gif,image/webp"
          >
            <el-button size="small" :loading="uploading">更换头像</el-button>
          </el-upload>
        </div>

        <div class="profile-form__grid">
          <el-form-item label="昵称">
            <el-input v-model="form.nickname" />
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input :model-value="form.email" disabled />
          </el-form-item>
        </div>

        <div class="profile-form__actions">
          <el-button type="primary" :loading="saving" @click="handleSave">保存修改</el-button>
        </div>
      </el-form>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getBaziHistory, getInviteInfo, getMyQuota, getProfile, getZiweiHistory, updateProfile, uploadAvatar } from '../../api'
import { useUserStore } from '../../stores/user'

const userStore = useUserStore()

const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const editorRef = ref(null)
const form = ref({ nickname: '', avatar: '', email: '', role_name: '', createdAt: '', id: '' })
const quota = ref({})
const inviteInfo = ref({})
const reportStats = ref({
  totalReports: 0,
  inviteCount: 0,
  badges: 4,
})

const avatarUrl = computed(() => {
  const url = form.value.avatar
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('/api') || url.startsWith('/uploads')) return url
  return `/api${url}`
})

const sharedLimit = computed(() => Number(quota.value.sharedLimit || 0))
const totalUsed = computed(() => Number(quota.value.totalUsed || quota.value.chartUsed || 0) + Number(quota.value.followupUsed || 0) - Number(quota.value.chartUsed || 0))
const remainJade = computed(() => Math.max(sharedLimit.value - Number(quota.value.totalUsed || 0), 0))
const daysSinceJoin = computed(() => {
  if (!form.value.createdAt) return 1
  const start = new Date(form.value.createdAt)
  const diff = Date.now() - start.getTime()
  return Math.max(1, Math.floor(diff / (24 * 60 * 60 * 1000)) + 1)
})
const joinDateText = computed(() => (form.value.createdAt ? new Date(form.value.createdAt).toLocaleDateString() : '--'))
const userIdText = computed(() => (form.value.id ? `XH${String(form.value.id).padStart(8, '0')}` : '--'))
const roleText = computed(() => form.value.role_name || '普通用户')

const statCards = computed(() => ([
  { label: '报告一览', value: reportStats.value.totalReports || 0 },
  { label: '已解锁勋章', value: reportStats.value.badges || 0 },
  { label: '邀请好友', value: inviteInfo.value.invitedCount || 0 },
  { label: '互动打卡', value: '—' },
]))

const quickEntries = [
  { label: '报告一览', to: '/admin/reports' },
  { label: '璞玉详情', to: '/admin/my-quota' },
  { label: '邀请好友', to: '/admin/invite-friends' },
  { label: '意见反馈', to: '/admin/feedback' },
]

const badges = computed(() => ([
  { coin: '引', title: '引路人', desc: '你为更多人点亮了一盏同行之灯。' },
  { coin: '邀', title: '邀请星友', desc: `你已邀请 ${inviteInfo.value.invitedCount || 0} 位同道人。` },
  { coin: '藏', title: '星图收藏家', desc: `你已沉淀 ${reportStats.value.totalReports || 0} 份命理档案。` },
  { coin: '启', title: '第一份星图', desc: '你拥有了第一份属于自己的命理档案。' },
]))

const scrollToEditor = async () => {
  await nextTick()
  editorRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const loadData = async () => {
  loading.value = true
  try {
    const [profileRes, quotaRes, inviteRes, baziRes, ziweiRes] = await Promise.all([
      getProfile(),
      getMyQuota(),
      getInviteInfo(),
      getBaziHistory({ page: 1, pageSize: 50 }),
      getZiweiHistory({ page: 1, pageSize: 50 }),
    ])

    if (profileRes.code === 200) {
      const profile = profileRes.data || {}
      form.value = {
        nickname: profile.nickname || '',
        avatar: profile.avatar || '',
        email: profile.email || '',
        role_name: profile.role?.display_name || '',
        createdAt: profile.createdAt || '',
        id: profile.id || '',
      }
    }
    if (quotaRes.code === 200) quota.value = quotaRes.data || {}
    if (inviteRes.code === 200) inviteInfo.value = inviteRes.data || {}

    const baziList = baziRes.code === 200 ? (baziRes.data?.list || []) : []
    const ziweiList = ziweiRes.code === 200 ? (ziweiRes.data?.list || []) : []
    reportStats.value.totalReports = baziList.length + ziweiList.length
    reportStats.value.inviteCount = inviteInfo.value.invitedCount || 0
  } finally {
    loading.value = false
  }
}

const beforeAvatarUpload = file => {
  const isImage = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)
  const isLt2M = file.size / 1024 / 1024 < 2
  if (!isImage) ElMessage.error('仅支持 jpg/png/gif/webp 格式')
  if (!isLt2M) ElMessage.error('头像大小不能超过 2MB')
  return isImage && isLt2M
}

const handleAvatarUpload = async ({ file }) => {
  uploading.value = true
  try {
    const formData = new FormData()
    formData.append('avatar', file)
    const res = await uploadAvatar(formData)
    if (res.code === 200) {
      form.value.avatar = res.data.url
      ElMessage.success('头像上传成功')
    } else {
      ElMessage.error(res.msg || '上传失败')
    }
  } finally {
    uploading.value = false
  }
}

const handleSave = async () => {
  if (!form.value.nickname) return ElMessage.warning('昵称不能为空')
  saving.value = true
  try {
    const res = await updateProfile({ nickname: form.value.nickname, avatar: form.value.avatar })
    if (res.code === 200) {
      ElMessage.success('保存成功')
      await userStore.fetchProfile()
      await loadData()
    } else {
      ElMessage.error(res.msg)
    }
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.profile-home {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.profile-hero {
  overflow: hidden;
  border-radius: 28px;
  border: 1px solid #eadfff;
  background:
    radial-gradient(circle at 78% 24%, rgba(135, 112, 209, 0.32), transparent 18%),
    radial-gradient(circle at 82% 72%, rgba(130, 188, 232, 0.24), transparent 16%),
    linear-gradient(135deg, #fbf8ff 0%, #eef2ff 58%, #dcd6ff 100%);
  box-shadow: 0 22px 50px rgba(194, 179, 235, 0.22);
}

.profile-hero__content {
  min-height: 300px;
  padding: 28px 30px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.profile-hero__identity {
  display: flex;
  align-items: flex-start;
  gap: 22px;
}

.profile-avatar {
  border: 4px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 30px rgba(143, 121, 216, 0.18);
}

.profile-hero__name {
  display: flex;
  align-items: center;
  gap: 10px;
}

.profile-hero__name h1 {
  margin: 0;
  color: #322452;
  font-size: 54px;
  line-height: 1;
}

.link-btn {
  border: none;
  background: transparent;
  color: #7b5bdd;
  font-weight: 700;
  cursor: pointer;
}

.profile-hero__subline {
  margin-top: 16px;
  color: #5e4f8f;
  font-size: 18px;
}

.profile-hero__subline strong,
.profile-hero__subline b {
  color: #6d4fe2;
}

.profile-hero__info {
  margin-top: 10px;
  color: #8a7db4;
  font-size: 14px;
}

.profile-hero__tags {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 18px;
}

.profile-hero__tags span {
  min-height: 32px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: linear-gradient(135deg, #7d5ce4, #a17df0);
  color: #fff;
  font-weight: 700;
}

.profile-hero__actions {
  display: flex;
  gap: 12px;
}

.hero-action {
  min-height: 42px;
  padding: 0 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 1px solid #dfd3ff;
  background: rgba(255, 255, 255, 0.88);
  color: #7d5ce4;
  font-weight: 700;
}

.hero-action--primary {
  border-color: transparent;
  background: linear-gradient(135deg, #7d5ce4, #976ef3);
  color: #fff;
  box-shadow: 0 16px 34px rgba(125, 92, 228, 0.24);
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) 1.2fr;
  gap: 16px;
}

.stat-card,
.coin-card,
.dashboard-card {
  border-radius: 22px;
  background: #fff;
  border: 1px solid #eadfff;
  box-shadow: 0 14px 34px rgba(213, 200, 240, 0.16);
}

.stat-card {
  padding: 22px;
}

.stat-card__label {
  color: #9b8bcf;
  font-size: 15px;
}

.stat-card__value {
  margin-top: 10px;
  color: #3f2f66;
  font-size: 52px;
  font-weight: 800;
  line-height: 1;
}

.coin-card {
  padding: 24px;
  background:
    radial-gradient(circle at bottom right, rgba(207, 178, 91, 0.28), transparent 26%),
    linear-gradient(135deg, #f5efff, #efe8ff 58%, #f9f5ff 100%);
}

.coin-card__label {
  color: #6d4fe2;
  font-weight: 700;
}

.coin-card__value {
  margin-top: 10px;
  color: #41286e;
  font-size: 56px;
  font-weight: 800;
  line-height: 1;
}

.coin-card p {
  margin: 12px 0 0;
  color: #8b7cb6;
  line-height: 1.7;
}

.coin-card__actions {
  display: flex;
  gap: 10px;
  margin-top: 18px;
}

.mini-action {
  min-height: 38px;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #fff;
  border: 1px solid #ded3ff;
  color: #6d4fe2;
  font-weight: 700;
}

.mini-action--primary {
  background: linear-gradient(135deg, #7d5ce4, #976ef3);
  border-color: transparent;
  color: #fff;
}

.profile-grid {
  display: grid;
  grid-template-columns: 1.08fr 1.42fr;
  gap: 18px;
}

.dashboard-card {
  padding: 22px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.section-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: linear-gradient(135deg, #7d5ce4, #b395ff);
  box-shadow: 0 0 0 4px rgba(125, 92, 228, 0.1);
}

.section-title h2 {
  margin: 0;
  color: #412f6a;
  font-size: 18px;
}

.benefits-content {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: flex-end;
}

.benefits-content h3 {
  margin: 0 0 10px;
  color: #5c41b8;
  font-size: 28px;
}

.benefits-content ul {
  margin: 0;
  padding-left: 18px;
  color: #8779af;
  line-height: 1.9;
}

.badge-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.badge-card {
  min-height: 184px;
  padding: 18px 16px;
  border-radius: 22px;
  background: linear-gradient(180deg, #f7f0ff, #f1e8ff);
  border: 1px solid #e5d8ff;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.badge-card__coin {
  width: 74px;
  height: 74px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 30% 30%, #fff7dc, #d1b46f);
  color: #6d4fe2;
  font-size: 28px;
  font-weight: 800;
  box-shadow: inset 0 0 0 4px rgba(255, 255, 255, 0.5);
}

.badge-card strong {
  margin-top: 14px;
  color: #4f3b84;
  font-size: 20px;
}

.badge-card span {
  margin-top: 8px;
  color: #9386ba;
  line-height: 1.8;
  font-size: 14px;
}

.quick-links {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.quick-link {
  min-height: 48px;
  border-radius: 16px;
  border: 1px solid #dfd3ff;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6d4fe2;
  font-weight: 700;
}

.editor-card {
  padding-bottom: 28px;
}

.profile-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.profile-form__avatar {
  display: flex;
  align-items: center;
  gap: 16px;
}

.profile-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.profile-form__actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 1200px) {
  .profile-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-grid,
  .quick-links,
  .badge-grid,
  .profile-form__grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .profile-hero__identity,
  .benefits-content,
  .profile-hero__actions,
  .coin-card__actions {
    flex-direction: column;
    align-items: flex-start;
  }

  .profile-hero__name h1 {
    font-size: 36px;
  }

  .profile-stats {
    grid-template-columns: 1fr;
  }

  .stat-card__value,
  .coin-card__value {
    font-size: 40px;
  }
}
</style>
