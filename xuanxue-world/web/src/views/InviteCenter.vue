<template>
  <div class="invite-page" v-loading="loading">
    <div v-if="!user" class="invite-empty">
      <p>{{ t('invite.needLogin') }}</p>
      <router-link to="/login" class="hero-btn hero-btn--primary">{{ t('nav.login') }}</router-link>
    </div>

    <template v-else>
      <section class="invite-hero">
        <div class="invite-hero__left">
          <div class="invite-hero__eyebrow">同行邀帖</div>
          <h1>邀请一位同行人，把这份缘分递到他手里</h1>
          <p>分享你的专属入口。朋友完成注册并开启第一次探索后，你会收到对应的璞玉奖励。</p>

          <div class="invite-hero__stats">
            <div class="stat-box">
              <span>已邀请</span>
              <strong>{{ inviteInfo.invitedCount || 0 }}</strong>
            </div>
            <div class="stat-box">
              <span>奖励</span>
              <strong>{{ rewardText }}</strong>
            </div>
          </div>

          <div class="invite-code-box">
            <span>邀请码</span>
            <strong>{{ inviteInfo.inviteCode || '--' }}</strong>
          </div>

          <div class="invite-link-box">
            <div class="invite-link-box__label">我的邀请链接</div>
            <div class="invite-link-box__row">
              <el-input :model-value="shareUrl" readonly />
              <el-button type="primary" @click="handleCopy">复制</el-button>
            </div>
          </div>
        </div>

        <div class="invite-poster">
          <div class="poster-card">
            <div class="poster-brand">同行邀帖</div>
            <h2>把这一程缘分递给你</h2>
            <p>一起起盘、观命、问心，愿你也能在这一程里，看见自己的来处与去处。</p>
            <div class="poster-code">
              <span>专属邀请码</span>
              <strong>{{ inviteInfo.inviteCode || '--' }}</strong>
            </div>

            <div class="qr-block" aria-hidden="true">
              <div v-for="(row, rowIndex) in qrMatrix" :key="`row-${rowIndex}`" class="qr-row">
                <span v-for="(cell, colIndex) in row" :key="`cell-${rowIndex}-${colIndex}`" :class="['qr-cell', { 'qr-cell--filled': cell === 1 }]"></span>
              </div>
            </div>

            <button type="button" class="hero-btn hero-btn--poster" @click="handleCopy">复制分享链接</button>
          </div>
        </div>
      </section>

      <section class="invite-bottom">
        <article class="table-card">
          <div class="table-card__head">
            <div>
              <h3>已邀请用户</h3>
              <span>{{ inviteRows.length }} 位同行人</span>
            </div>
          </div>

          <table class="invite-table">
            <thead>
              <tr>
                <th>用户名</th>
                <th>邮箱</th>
                <th>注册时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in inviteRows" :key="row.id">
                <td>{{ row.nickname || '未命名' }}</td>
                <td>{{ row.email || '--' }}</td>
                <td>{{ formatDate(row.createdAt) }}</td>
              </tr>
              <tr v-if="!inviteRows.length">
                <td colspan="3" class="table-empty">暂时还没有邀请明细</td>
              </tr>
            </tbody>
          </table>
        </article>

        <article class="reward-card">
          <h3>邀请奖励</h3>
          <p>好友完成注册后，你将获得 {{ rewardText }}；这部分奖励会直接计入你的璞玉余额。</p>
          <ul>
            <li>邀请码自动为你绑定专属注册入口</li>
            <li>后台已启用防刷校验，异常奖励会被拦截</li>
            <li>你可以在报告页和璞玉页继续查看消耗与沉淀</li>
          </ul>
        </article>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { storeToRefs } from 'pinia'
import { useUserStore } from '../stores/user'
import { useLocale } from '../composables/useLocale'
import { getInviteInfo, getInviteStats } from '../api'

const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const { t } = useLocale()

const loading = ref(false)
const inviteInfo = ref({})
const inviteRows = ref([])

const shareUrl = computed(() => {
  if (!inviteInfo.value.inviteCode) return ''
  if (typeof window === 'undefined') return inviteInfo.value.inviteUrl || ''
  return `${window.location.origin}/register?invite=${inviteInfo.value.inviteCode}`
})

const rewardText = computed(() => `+${inviteInfo.value.reward?.chartBonus || 0} / +${inviteInfo.value.reward?.followupBonus || 0}`)

const qrMatrix = computed(() => {
  const seed = shareUrl.value || inviteInfo.value.inviteCode || 'invite'
  const size = 21
  return Array.from({ length: size }, (_, row) => (
    Array.from({ length: size }, (_, col) => {
      const inFinder = (row < 5 && col < 5) || (row < 5 && col > size - 6) || (row > size - 6 && col < 5)
      if (inFinder) return row === 0 || row === 4 || col === 0 || col === 4 || (row >= 2 && row <= 2 && col >= 2 && col <= 2) ? 1 : 0
      const code = seed.charCodeAt((row * size + col) % seed.length)
      return ((code + row * 7 + col * 11) % 3) === 0 ? 1 : 0
    })
  ))
})

const handleCopy = async () => {
  if (!shareUrl.value) return
  await navigator.clipboard.writeText(shareUrl.value)
  ElMessage.success('邀请链接已复制')
}

const formatDate = value => (value ? new Date(value).toLocaleString() : '--')

onMounted(async () => {
  loading.value = true
  try {
    if (!user.value && userStore.token) {
      await userStore.fetchProfile()
    }
    if (!user.value) return

    const inviteRes = await getInviteInfo()
    if (inviteRes.code === 200) inviteInfo.value = inviteRes.data || {}

    if (user.value?.permissions?.length) {
      const statsRes = await getInviteStats({ page: 1, pageSize: 100 })
      if (statsRes.code === 200) {
        inviteRows.value = (statsRes.data?.list || []).filter(item => item.inviter?.invite_code === inviteInfo.value.inviteCode)
      }
    }
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.invite-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.invite-empty,
.invite-hero,
.table-card,
.reward-card {
  border-radius: 24px;
  background: #fff9fb;
  border: 1px solid #f0dde8;
  box-shadow: 0 18px 38px rgba(229, 203, 218, 0.16);
}

.invite-empty {
  padding: 36px;
  text-align: center;
}

.invite-empty p {
  color: #8f7ba3;
}

.invite-hero {
  padding: 28px;
  display: grid;
  grid-template-columns: 1.45fr 340px;
  gap: 28px;
  background:
    linear-gradient(rgba(224, 182, 194, 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(224, 182, 194, 0.12) 1px, transparent 1px),
    linear-gradient(135deg, #fff7fb, #fffdfd 46%, #fff7fa 100%);
  background-size: 30px 30px, 30px 30px, auto;
}

.invite-hero__eyebrow {
  color: #c2604c;
  font-weight: 700;
}

.invite-hero h1 {
  max-width: 620px;
  margin: 12px 0 0;
  color: #39254a;
  font-size: 52px;
  line-height: 1.05;
}

.invite-hero p {
  max-width: 760px;
  margin: 16px 0 0;
  color: #8c769e;
  line-height: 1.8;
  font-size: 18px;
}

.invite-hero__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 30px;
}

.stat-box,
.invite-code-box,
.invite-link-box {
  padding: 16px 18px;
  border-radius: 16px;
  border: 1px solid #efd9e2;
  background: rgba(255, 255, 255, 0.72);
}

.stat-box span,
.invite-code-box span,
.invite-link-box__label {
  display: block;
  color: #b68fa0;
  font-size: 13px;
}

.stat-box strong {
  margin-top: 8px;
  display: block;
  color: #38244a;
  font-size: 44px;
  font-weight: 800;
}

.invite-code-box {
  margin-top: 12px;
}

.invite-code-box strong {
  display: block;
  margin-top: 8px;
  color: #38244a;
  font-size: 26px;
  word-break: break-all;
}

.invite-link-box {
  margin-top: 14px;
}

.invite-link-box__row {
  margin-top: 12px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 82px;
  gap: 12px;
}

.poster-card {
  height: 100%;
  padding: 24px;
  border-radius: 20px;
  background:
    linear-gradient(rgba(224, 182, 194, 0.2) 1px, transparent 1px),
    linear-gradient(90deg, rgba(224, 182, 194, 0.2) 1px, transparent 1px),
    linear-gradient(180deg, #fff7fb, #fffdfd 100%);
  background-size: 30px 30px, 30px 30px, auto;
  border: 1px solid #efd9e2;
  display: flex;
  flex-direction: column;
}

.poster-brand,
.poster-code span {
  color: #c2604c;
  font-weight: 700;
}

.poster-card h2 {
  margin: 16px 0 0;
  color: #39254a;
  font-size: 36px;
  line-height: 1.1;
}

.poster-card p {
  margin: 18px 0 0;
  color: #8c769e;
  line-height: 1.8;
}

.poster-code {
  margin-top: 18px;
}

.poster-code strong {
  display: block;
  margin-top: 8px;
  color: #c2604c;
  word-break: break-all;
}

.qr-block {
  width: 136px;
  height: 136px;
  margin: auto 0 0 auto;
  padding: 8px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 10px 24px rgba(195, 155, 173, 0.18);
}

.qr-row {
  display: grid;
  grid-template-columns: repeat(21, 1fr);
}

.qr-cell {
  aspect-ratio: 1;
  background: #fff;
}

.qr-cell--filled {
  background: #39254a;
}

.hero-btn {
  min-height: 42px;
  padding: 0 20px;
  border-radius: 12px;
  border: 1px solid #ebd3dd;
  background: #fff;
  color: #8a4a4d;
  font-weight: 700;
}

.hero-btn--primary,
.hero-btn--poster {
  border-color: transparent;
  background: linear-gradient(135deg, #a84334, #bc533d);
  color: #fff;
  box-shadow: 0 16px 32px rgba(183, 85, 66, 0.22);
}

.hero-btn--poster {
  width: 100%;
  margin-top: 16px;
}

.invite-bottom {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 18px;
}

.table-card,
.reward-card {
  padding: 18px;
}

.table-card__head h3,
.reward-card h3 {
  margin: 0;
  color: #402b53;
  font-size: 24px;
}

.table-card__head span,
.reward-card p,
.reward-card li {
  color: #8d789f;
}

.invite-table {
  width: 100%;
  margin-top: 18px;
  border-collapse: collapse;
}

.invite-table th,
.invite-table td {
  padding: 14px 10px;
  border-top: 1px solid #f0dde8;
  text-align: left;
}

.invite-table th {
  color: #7a5e92;
}

.invite-table td {
  color: #56436b;
}

.table-empty {
  text-align: center;
  color: #ab96b7;
}

.reward-card ul {
  margin: 14px 0 0;
  padding-left: 18px;
  line-height: 1.9;
}

@media (max-width: 1100px) {
  .invite-hero,
  .invite-bottom {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .invite-hero h1 {
    font-size: 34px;
  }

  .invite-hero p {
    font-size: 15px;
  }

  .invite-hero__stats,
  .invite-link-box__row {
    grid-template-columns: 1fr;
  }
}
</style>
