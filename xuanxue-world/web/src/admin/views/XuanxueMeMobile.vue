<template>
  <div class="mobile-me-page">
    <section class="mobile-me-hero">
      <el-avatar :key="avatarUrl || 'mobile-me-avatar-empty'" :size="56" :src="avatarUrl || undefined" class="mobile-me-avatar">
        {{ profile.nickname?.slice(0, 1) || '?' }}
      </el-avatar>
      <div class="mobile-me-summary">
        <span class="mobile-me-eyebrow">我的</span>
        <h1>{{ profile.nickname || '玄学世界用户' }}</h1>
        <p>{{ profile.email || '未绑定邮箱' }}</p>
      </div>
    </section>

    <section class="mobile-me-panel">
      <div class="mobile-me-panel-head">
        <strong>玄学世界额度</strong>
      </div>
      <div class="mobile-me-quota-grid">
        <div class="mobile-me-quota-card">
          <div class="mobile-me-quota-card__head">
            <span>排盘追问总额度</span>
            <b>共同消耗</b>
          </div>
          <div class="mobile-me-quota-card__value">
            <strong>{{ totalUsed }}</strong>
            <em>/</em>
            <span>{{ sharedLimit || '∞' }}</span>
          </div>
          <div class="mobile-me-quota-card__meta">
            <i>排盘 {{ quota.chartUsed || 0 }} 次</i>
            <i>追问 {{ quota.followupUsed || 0 }} 次</i>
          </div>
          <p class="mobile-me-quota-card__hint">排盘与追问共用同一份额度，任一行为都会消耗总额度。</p>
        </div>
      </div>
    </section>

    <section class="mobile-me-panel">
      <div class="mobile-me-panel-head">
        <strong>账号信息</strong>
      </div>
      <div class="mobile-me-info-list">
        <div class="mobile-me-info-item">
          <span>昵称</span>
          <strong>{{ profile.nickname || '-' }}</strong>
        </div>
        <div class="mobile-me-info-item">
          <span>邮箱</span>
          <strong>{{ profile.email || '-' }}</strong>
        </div>
        <div class="mobile-me-info-item">
          <span>角色</span>
          <strong>{{ profile.roleName || '普通用户' }}</strong>
        </div>
      </div>
    </section>

    <section class="mobile-me-panel">
      <div class="mobile-me-panel-head">
        <strong>快捷操作</strong>
      </div>
      <div class="mobile-me-actions">
        <RouterLink to="/admin/profile-mobile" class="mobile-me-action">
          <div>
            <strong>个人信息</strong>
            <span>修改昵称、头像等资料</span>
          </div>
          <em>进入</em>
        </RouterLink>
        <RouterLink to="/admin/change-password-mobile" class="mobile-me-action">
          <div>
            <strong>修改密码</strong>
            <span>更新登录密码</span>
          </div>
          <em>进入</em>
        </RouterLink>
        <RouterLink to="/admin/my-quota-mobile" class="mobile-me-action">
          <div>
            <strong>额度详情</strong>
            <span>查看额度明细与兑换卡密</span>
          </div>
          <em>进入</em>
        </RouterLink>
        <div class="mobile-me-action mobile-me-action--danger" @click="handleLogout">
          <div>
            <strong>退出登录</strong>
            <span>切换账号或重新登录</span>
          </div>
          <em>退出</em>
        </div>
      </div>
    </section>

    <MobileXuanxueTabBar />
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getMyQuota, getProfile } from '../../api'
import { useUserStore } from '../../stores/user'
import MobileXuanxueTabBar from '../../components/MobileXuanxueTabBar.vue'

const router = useRouter()
const userStore = useUserStore()

const profile = ref({ nickname: '', email: '', roleName: '', avatar: '' })
const quota = ref({ chartLimit: 0, followupLimit: 0, chartUsed: 0, followupUsed: 0, sharedLimit: 0, totalUsed: 0 })

const totalUsed = computed(() => {
  const explicit = Number(quota.value.totalUsed)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  return Number(quota.value.chartUsed || 0) + Number(quota.value.followupUsed || 0)
})

const sharedLimit = computed(() => {
  const explicit = Number(quota.value.sharedLimit)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  const chartLimit = Number(quota.value.chartLimit || 0)
  const followupLimit = Number(quota.value.followupLimit || 0)
  const candidates = [chartLimit, followupLimit].filter(limit => Number.isFinite(limit) && limit > 0)
  return candidates.length ? Math.min(...candidates) : 0
})

const avatarUrl = computed(() => {
  const url = profile.value.avatar
  if (!url) return ''
  if (url.startsWith('http')) return url
  if (url.startsWith('/api')) return url
  if (url.startsWith('/uploads')) return url
  return `/api${url}`
})

const loadData = async () => {
  try {
    const [profileRes, quotaRes] = await Promise.all([getProfile(), getMyQuota()])
    if (profileRes.code === 200) {
      profile.value = {
        nickname: profileRes.data.nickname || '',
        email: profileRes.data.email || '',
        roleName: profileRes.data.role?.display_name || '',
        avatar: profileRes.data.avatar || '',
      }
    }
    if (quotaRes.code === 200) {
      quota.value = quotaRes.data
    }
  } catch (error) {
    ElMessage.error(error.message || '加载账户信息失败')
  }
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '退出确认', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
    userStore.logout()
    router.push('/login')
  } catch {
    // 用户取消
  }
}

onMounted(loadData)
</script>

<style scoped>
.mobile-me-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mobile-me-hero {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px;
  border-radius: 20px;
  background: linear-gradient(135deg, #fef9f0 0%, #fef3e2 40%, #fde8c8 100%);
  border: 1px solid #f5d9a8;
  box-shadow: 0 8px 24px rgba(201, 169, 110, 0.1);
}

.mobile-me-avatar {
  background: rgba(180, 83, 9, 0.08) !important;
  color: #b45309 !important;
  font-size: 22px;
  font-weight: 700;
  flex-shrink: 0;
}

.mobile-me-summary {
  min-width: 0;
}

.mobile-me-eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
  font-size: 12px;
  font-weight: 700;
}

.mobile-me-summary h1 {
  margin: 8px 0 6px;
  color: #1c1917;
  font-size: 22px;
  line-height: 1.2;
}

.mobile-me-summary p {
  margin: 0;
  color: #78716c;
  font-size: 13px;
}

.mobile-me-panel {
  padding: 18px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #f0e6d6;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.mobile-me-panel-head {
  margin-bottom: 14px;
}

.mobile-me-panel-head strong {
  color: #1c1917;
  font-size: 16px;
}

.mobile-me-quota-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}

.mobile-me-quota-card {
  padding: 16px;
  border-radius: 18px;
  background: linear-gradient(135deg, #fffaf2 0%, #fff7ed 52%, #fff 100%);
  border: 1px solid #f3dfb8;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
}

.mobile-me-quota-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.mobile-me-quota-card__head span {
  display: block;
  color: #9a3412;
  font-size: 13px;
  font-weight: 700;
}

.mobile-me-quota-card__head b {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(217, 119, 6, 0.12);
  color: #b45309;
  font-size: 11px;
  font-weight: 700;
}

.mobile-me-quota-card__value {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.mobile-me-quota-card__value strong {
  color: #b45309;
  font-size: 30px;
  line-height: 1;
}

.mobile-me-quota-card__value em {
  color: #a8a29e;
  font-size: 16px;
  font-style: normal;
}

.mobile-me-quota-card__value span {
  color: #78716c;
  font-size: 18px;
}

.mobile-me-quota-card__meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.mobile-me-quota-card__meta i {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid #f0e6d6;
  color: #78716c;
  font-size: 11px;
  font-style: normal;
}

.mobile-me-quota-card__hint {
  margin: 12px 0 0;
  color: #78716c;
  font-size: 12px;
  line-height: 1.6;
}

.mobile-me-info-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mobile-me-info-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #fffbf5;
  border: 1px solid #f0e6d6;
}

.mobile-me-info-item span {
  color: #78716c;
  font-size: 12px;
}

.mobile-me-info-item strong {
  color: #1c1917;
  font-size: 13px;
  text-align: right;
}

.mobile-me-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mobile-me-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: #fffbf5;
  border: 1px solid #f0e6d6;
  text-decoration: none;
  transition: all 0.2s ease;
}

.mobile-me-action:active {
  transform: scale(0.98);
}

.mobile-me-action strong {
  display: block;
  color: #1c1917;
  font-size: 14px;
  margin-bottom: 4px;
}

.mobile-me-action span {
  display: block;
  color: #78716c;
  font-size: 12px;
  line-height: 1.6;
}

.mobile-me-action em {
  flex-shrink: 0;
  font-style: normal;
  color: #b45309;
  font-size: 12px;
  font-weight: 700;
}

.mobile-me-action--danger {
  cursor: pointer;
}

.mobile-me-action--danger strong {
  color: #dc2626;
}

.mobile-me-action--danger em {
  color: #dc2626;
}
</style>
