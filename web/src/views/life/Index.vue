<template>
  <div class="life-page">
    <div class="life-container">
      <!-- 世界选择 -->
      <div v-if="step === 'world'" class="step-section">
        <div class="section-icon">🌍</div>
        <div class="section-title">AI 人生模拟器</div>
        <div class="section-desc">选择一个世界，开始你的人生旅程</div>
        <div class="world-cards">
          <div v-for="w in worlds" :key="w.key" :class="['world-card', { selected: form.world === w.key }]" @click="form.world = w.key">
            <div class="world-icon">{{ w.icon }}</div>
            <div class="world-name">{{ w.name }}</div>
            <div class="world-desc">{{ w.desc }}</div>
          </div>
        </div>
        <div class="step-actions">
          <el-button type="primary" size="large" round @click="goToTalents" :disabled="!form.world" class="btn-main">开始这一世</el-button>
        </div>
        <div class="footer-links">
          <a href="javascript:void(0)">用户协议</a>
          <span class="divider">|</span>
          <a href="javascript:void(0)">隐私政策</a>
        </div>
      </div>

      <!-- 天赋抽取 -->
      <div v-if="step === 'talents'" class="step-section">
        <div class="section-icon">🃏</div>
        <div class="section-title">{{ talentsDrawn ? '你的天赋' : '命运将为你揭示三张天赋牌' }}</div>

        <div class="talent-cards">
          <div v-for="(t, idx) in drawnTalents" :key="idx" :class="['talent-card-flip', { flipped: t.revealed }]" @click="revealTalent(idx)">
            <div class="tc-front">
              <div class="talent-back">🃏</div>
              <div class="talent-back-text">点击翻牌</div>
            </div>
            <div :class="['tc-back', t.rarity]">
              <div class="talent-rarity">{{ rarityNames[t.rarity] }}</div>
              <div class="talent-name">{{ t.name }}</div>
              <div class="talent-desc">{{ t.desc }}</div>
            </div>
          </div>
          <div v-if="drawnTalents.length === 0" class="draw-hint">
            <p>命运之手已准备好</p>
          </div>
        </div>

        <div class="step-actions">
          <el-button size="large" round @click="step = 'world'">返回</el-button>
          <template v-if="!talentsDrawn">
            <el-button type="primary" size="large" round @click="doDrawTalents" :loading="drawing" :disabled="!form.world" class="btn-main">揭示命运</el-button>
          </template>
          <template v-else>
            <el-button size="large" round @click="doResetTalents" :loading="resetting" :disabled="dailyRemaining <= 0">
              重置天赋（剩余{{ dailyRemaining }}次）
            </el-button>
            <el-button type="primary" size="large" round @click="goToAttrs" class="btn-main">开始分配属性</el-button>
          </template>
        </div>
      </div>

      <!-- 属性分配 -->
      <div v-if="step === 'attrs'" class="step-section">
        <div class="section-icon">{{ worldIcons[form.world] || '🎲' }}</div>
        <div class="section-title">{{ currentWorldName }} · 属性分配</div>

        <div class="talent-bar">
          <span class="talent-bar-label">天赋：</span>
          <el-tag v-for="t in drawnTalents" :key="t.name" :type="t.rarity === 'epic' ? 'danger' : t.rarity === 'rare' ? 'warning' : 'info'" size="small">
            {{ t.name }}
          </el-tag>
        </div>

        <div class="gender-row">
          <span class="gender-label">性别</span>
          <el-radio-group v-model="form.gender" size="large">
            <el-radio-button value="男">👦 男</el-radio-button>
            <el-radio-button value="女">👧 女</el-radio-button>
          </el-radio-group>
        </div>

        <template v-if="form.world === 'bazi'">
          <div class="bazi-section">
            <div class="bazi-title">选择你的八字</div>
            <el-row :gutter="12" v-for="(label, idx) in baziLabels" :key="idx">
              <el-col :span="4"><div class="bazi-label">{{ label }}</div></el-col>
              <el-col :span="10">
                <el-select v-model="form.bazi[baziKeys[idx].gan]" placeholder="天干" size="large" style="width:100%">
                  <el-option v-for="g in tianGan" :key="g" :label="g" :value="g" />
                </el-select>
              </el-col>
              <el-col :span="10">
                <el-select v-model="form.bazi[baziKeys[idx].zhi]" placeholder="地支" size="large" style="width:100%">
                  <el-option v-for="z in diZhi" :key="z" :label="z" :value="z" />
                </el-select>
              </el-col>
            </el-row>
          </div>
        </template>
        <template v-else>
          <div class="points-info">剩余点数：<span :class="{ warn: remainingPoints < 0 }">{{ remainingPoints }}</span></div>
          <div class="attr-list">
            <div class="attr-row" v-for="(item, key) in attrConfig" :key="key">
              <div class="attr-emoji">{{ item.emoji }}</div>
              <div class="attr-label">{{ item.label }}</div>
              <div class="attr-slider-wrap">
                <el-slider v-model="form.attrs[key]" :min="0" :max="10" :step="1" :show-tooltip="false" @input="clampAttrs(key)" />
              </div>
              <div class="attr-value">{{ form.attrs[key] }}</div>
              <div class="attr-btns">
                <el-button size="small" :icon="Minus" circle @click="adjAttr(key, -1)" :disabled="form.attrs[key] <= 0" />
                <el-button size="small" :icon="Plus" circle @click="adjAttr(key, 1)" :disabled="remainingPoints <= 0" />
              </div>
            </div>
          </div>
        </template>

        <div class="step-actions">
          <el-button size="large" round @click="step = 'talents'">返回</el-button>
          <el-button type="primary" size="large" round :disabled="!canCreate" @click="createAndEnter" :loading="creating" class="btn-main">开始人生</el-button>
        </div>
      </div>

      <!-- 游戏进行中 -->
      <div v-if="step === 'playing'" class="step-section step-playing">
        <div class="game-header">
          <div class="game-info">
            <el-tag size="small">{{ gameData.gender }}</el-tag>
            <el-tag size="small" type="info">{{ currentWorldName }}</el-tag>
            <el-tag size="small" type="warning">{{ gameData.age }}岁</el-tag>
          </div>
          <el-button size="small" @click="doRestart" :loading="restarting">重新开始</el-button>
        </div>

        <div class="attr-bar-horizontal">
          <div v-for="(item, key) in currentAttrConfig" :key="key" class="abh-item">
            <span class="abh-emoji">{{ item.emoji }}</span>
            <el-progress :percentage="gameData.attrs[key] * 10" :stroke-width="10" :color="getAttrColor(gameData.attrs[key])" :format="() => gameData.attrs[key]" style="flex:1" />
          </div>
          <div class="abh-talents">
            <el-tag v-for="t in gameData.talents" :key="t.name" :type="t.rarity === 'epic' ? 'danger' : t.rarity === 'rare' ? 'warning' : 'info'" size="small">{{ t.name }}</el-tag>
          </div>
        </div>

        <div class="game-feed-area">
          <div v-if="background && !gameStarted" class="panel intro-panel" @click="!choosing && startGame()">
              <div class="panel-title">你的出生</div>
              <div class="background-text">{{ background }}</div>
              <div v-if="choosing" class="loading-box">
                <el-icon class="loading-icon" :size="20"><Loading /></el-icon>
                <span>AI正在生成你的命运...</span>
              </div>
              <div v-else class="click-hint">点击任意处开始人生</div>
            </div>

            <div v-if="gameStarted" class="panel feed-panel" @click="onFeedClick">
              <div class="feed-list" ref="feedRef">
                <div v-if="background" class="feed-item">
                  <div class="feed-entry birth-entry">
                    <div class="feed-age">出生</div>
                    <div class="feed-text">{{ background }}</div>
                  </div>
                </div>
              <div v-for="(item, idx) in feedItems" :key="idx" class="feed-item">
                <div v-if="item.type === 'log'" class="feed-entry">
                  <div class="feed-age">{{ item.age }}岁</div>
                  <div class="feed-text">{{ item.text }}</div>
                  <div v-if="item.attrChange && Object.keys(item.attrChange).filter(k => item.attrChange[k] !== 0).length" class="feed-changes">
                    <span v-for="(v, k) in item.attrChange" :key="k" v-show="v !== 0" :class="['change-tag', v > 0 ? 'up' : 'down']">
                      {{ allAttrLabels[k] || k }} {{ v > 0 ? '+' : '' }}{{ v }}
                    </span>
                  </div>
                </div>
                <div v-if="item.type === 'event'" class="feed-event-block">
                  <div class="event-age">{{ item.event.age || gameData.age }}岁</div>
                  <div class="event-title">{{ item.event.title }}</div>
                  <div class="event-desc">{{ item.event.description }}</div>
                  <div v-if="idx === feedItems.length - 1 && pendingItems.length === 0 && !choosing" class="event-choices">
                    <div v-for="c in item.event.choices" :key="c.id" class="choice-btn" @click.stop="doChoose(c.id)">
                      <span class="choice-id">{{ c.id.toUpperCase() }}</span>
                      <span class="choice-text">{{ c.text }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="pendingItems.length > 0 && !choosing" class="feed-continue">
                点击继续...
              </div>

              <div v-if="choosing" class="loading-box">
                <el-icon class="loading-icon" :size="20"><Loading /></el-icon>
                <span>命运正在抉择中...</span>
              </div>
            </div>
          </div>

          <div v-if="aiLoading && !gameStarted" class="panel">
            <div class="loading-box">
              <el-icon class="loading-icon" :size="20"><Loading /></el-icon>
              <span>AI正在生成你的命运...</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 结局 -->
      <div v-if="step === 'ending'" class="step-section step-ending">
        <div class="ending-card">
          <div class="ending-icon">🏆</div>
          <div class="ending-title">{{ ending.ending?.title || '人生落幕' }}</div>
          <div class="ending-name">"{{ ending.ending?.title_name || '' }}"</div>
          <div class="ending-score"><span class="score-num">{{ ending.ending?.score || 0 }}</span><span class="score-unit">分</span></div>

          <div class="ending-section">
            <div class="panel-title">最终属性</div>
            <div class="final-attrs">
              <div v-for="(item, key) in currentAttrConfig" :key="key" class="fa-item">
                <span class="fa-emoji">{{ item.emoji }}</span>
                <span class="fa-label">{{ item.label }}</span>
                <span class="fa-value">{{ ending.finalAttrs?.[key] || 0 }}</span>
              </div>
            </div>
          </div>

          <div v-if="decisionTimeline.length" class="ending-section">
            <div class="panel-title">人生抉择</div>
            <div class="timeline-list compact">
              <div v-for="(t, idx) in decisionTimeline" :key="idx" class="timeline-item">
                <div class="tl-age">{{ t.age }}岁</div>
                <div class="tl-event">{{ t.event }}</div>
              </div>
            </div>
          </div>

          <div class="ending-section" v-if="ending.ending?.summary">
            <div class="panel-title">AI点评</div>
            <div class="ending-summary">{{ ending.ending.summary }}</div>
            <div class="ending-personality" v-if="ending.ending.personality_analysis">
              <strong>性格分析：</strong>{{ ending.ending.personality_analysis }}
            </div>
          </div>

          <div class="ending-section" v-if="!ending.ending?.summary && endingLoading">
            <div class="loading-box">
              <el-icon class="loading-icon" :size="20"><Loading /></el-icon>
              <span>AI正在总结你的一生...</span>
            </div>
          </div>

          <div class="step-actions">
            <el-button type="primary" size="large" round @click="startOver" class="btn-main">再来一次</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading, Minus, Plus } from '@element-plus/icons-vue'
import {
  lifeDrawTalents, lifeResetTalents, lifeCreateGame, lifeInitStory,
  lifeChoose, lifeFinish, lifeRestart,
} from '../../api'

const tianGan = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']
const diZhi = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']
const baziLabels = ['年柱', '月柱', '日柱', '时柱']
const baziKeys = [
  { gan: 'yearGan', zhi: 'yearZhi' },
  { gan: 'monthGan', zhi: 'monthZhi' },
  { gan: 'dayGan', zhi: 'dayZhi' },
  { gan: 'hourGan', zhi: 'hourZhi' },
]

const worlds = [
  { key: 'modern', name: '现代都市', icon: '🏙️', desc: '平凡世界，不凡人生' },
  { key: 'xianxia', name: '凡人修仙', icon: '⚔️', desc: '逆天改命，问道长生' },
  { key: 'bazi', name: '八字世界', icon: '☯️', desc: '天命所归，命由天定' },
]

const WORLD_NAMES = { modern: '现代都市', xianxia: '凡人修仙', bazi: '八字世界' }
const worldIcons = { modern: '🏙️', xianxia: '⚔️', bazi: '☯️' }
const rarityNames = { common: '普通', rare: '稀有', epic: '史诗' }
const rarityEmoji = { common: '⚪', rare: '🟡', epic: '🟣' }

const modernAttrConfig = {
  health: { label: '健康', emoji: '❤️' },
  wealth: { label: '财富', emoji: '💰' },
  intelligence: { label: '智慧', emoji: '🧠' },
  family: { label: '家境', emoji: '🏠' },
  appearance: { label: '颜值', emoji: '✨' },
}
const xianxiaAttrConfig = {
  health: { label: '体质', emoji: '💪' },
  strength: { label: '战力', emoji: '⚔️' },
  intelligence: { label: '悟性', emoji: '🔮' },
  luck: { label: '气运', emoji: '🍀' },
}
const baziAttrConfig = modernAttrConfig

const allAttrLabels = {
  health: '健康', wealth: '财富', intelligence: '智慧',
  family: '家境', appearance: '颜值', happiness: '幸福感',
  strength: '战力', luck: '气运',
}

const attrConfig = computed(() => {
  if (form.world === 'xianxia') return xianxiaAttrConfig
  return modernAttrConfig
})
const currentAttrConfig = computed(() => {
  if (!gameData.value.world) return modernAttrConfig
  if (gameData.value.world === 'xianxia') return xianxiaAttrConfig
  return baziAttrConfig
})
const currentWorldName = computed(() => WORLD_NAMES[gameData.value.world] || WORLD_NAMES[form.world] || '')
const decisionTimeline = computed(() => {
  const plainPhrases = ['平平无奇', '波澜不惊', '平淡', '平凡', '岁月静好', '平稳', '中规中矩', '按部就班', '没有遇到', '日常修炼', '修为稳步', '潜心修炼', '闭关苦修', '灵力缓缓', '流年平稳', '命理无大波动', '运势平平', '流年无冲无合', '五行调和', '命局安稳'];
  return (ending.value.timeline || []).filter(t => {
    if (!t.event) return false;
    return !plainPhrases.some(p => t.event.includes(p));
  });
})
const totalPoints = computed(() => form.world === 'xianxia' ? 20 : 25)
const remainingPoints = computed(() => {
  if (form.world === 'bazi') return 0
  return totalPoints.value - Object.values(form.attrs).reduce((a, b) => a + b, 0)
})
const canCreate = computed(() => {
  if (!form.gender) return false
  if (form.world === 'bazi') {
    return form.bazi.yearGan && form.bazi.yearZhi && form.bazi.monthGan && form.bazi.monthZhi
      && form.bazi.dayGan && form.bazi.dayZhi && form.bazi.hourGan && form.bazi.hourZhi
  }
  return remainingPoints.value === 0
})

const step = ref('world')
const form = reactive({
  world: '',
  gender: '男',
  attrs: { health: 0, wealth: 0, intelligence: 0, family: 0, appearance: 0 },
  bazi: { yearGan: '', yearZhi: '', monthGan: '', monthZhi: '', dayGan: '', dayZhi: '', hourGan: '', hourZhi: '' },
})
const drawnTalents = ref([])
const talentsDrawn = ref(false)
const drawing = ref(false)
const creating = ref(false)
const restarting = ref(false)
const dailyRemaining = ref(3)
const resetting = ref(false)

const gameData = ref({ attrs: {}, talents: [], timeline: [], world: '' })
const background = ref('')
const currentEvent = ref(null)
const lastResult = ref(null)
const choosing = ref(false)
const aiLoading = ref(false)
const gameStarted = ref(false)
const ending = ref({ ending: {}, finalAttrs: {}, timeline: [] })
const endingLoading = ref(false)
const timelineRef = ref(null)
const feedRef = ref(null)
const feedItems = ref([])
const pendingItems = ref([])

function goToTalents() {
  step.value = 'talents'
  drawnTalents.value = []
  talentsDrawn.value = false
}

function goToAttrs() {
  if (form.world === 'xianxia') {
    form.attrs = { health: 0, strength: 0, intelligence: 0, luck: 0 }
  } else if (form.world === 'modern') {
    form.attrs = { health: 0, wealth: 0, intelligence: 0, family: 0, appearance: 0 }
  }
  step.value = 'attrs'
}

function adjAttr(key, delta) {
  const val = form.attrs[key] + delta
  if (val < 0 || val > 10) return
  if (delta > 0 && remainingPoints.value <= 0) return
  form.attrs[key] = val
}

async function doDrawTalents() {
  drawing.value = true
  try {
    const sessionId = getSessionId()
    const res = await lifeDrawTalents({ world: form.world, sessionId })
    if (res.code === 200) {
      drawnTalents.value = res.data.talents.map(t => ({ ...t, revealed: false }))
      dailyRemaining.value = res.data.resetsRemaining ?? 3
      talentsDrawn.value = false
    } else {
      ElMessage.warning(res.msg || '抽取失败')
    }
  } catch {
    ElMessage.error('抽取失败')
  }
  drawing.value = false
}

async function doResetTalents() {
  resetting.value = true
  try {
    const sessionId = getSessionId()
    const res = await lifeResetTalents({ world: form.world, sessionId })
    if (res.code === 200) {
      drawnTalents.value = res.data.talents.map(t => ({ ...t, revealed: false }))
      dailyRemaining.value = res.data.resetsRemaining ?? 0
      talentsDrawn.value = false
    } else {
      ElMessage.warning(res.msg || '重置失败')
    }
  } catch {
    ElMessage.error('重置失败')
  }
  resetting.value = false
}

function revealTalent(idx) {
  drawnTalents.value[idx].revealed = true
  if (drawnTalents.value.every(t => t.revealed)) {
    talentsDrawn.value = true
  }
}

function getSessionId() {
  let id = localStorage.getItem('life_session_id')
  if (!id) {
    id = Math.random().toString(36).substring(2, 15)
    localStorage.setItem('life_session_id', id)
  }
  return id
}

async function createAndEnter() {
  creating.value = true
  try {
    const data = {
      world: form.world,
      gender: form.gender,
      talents: drawnTalents.value.map(t => ({ name: t.name, rarity: t.rarity, desc: t.desc })),
    }
    if (form.world === 'bazi') {
      data.bazi = { ...form.bazi }
    } else {
      data.attrs = { ...form.attrs }
    }
    const res = await lifeCreateGame(data)
    if (res.code !== 200) {
      ElMessage.error(res.msg || '创建失败')
      creating.value = false
      return
    }
    gameData.value = res.data
    step.value = 'playing'
    gameStarted.value = false

    aiLoading.value = true
    const initRes = await lifeInitStory({ gameId: res.data.gameId })
    aiLoading.value = false
    if (initRes.code === 200) {
      background.value = initRes.data.background
      gameData.value.timeline = [{ age: 0, event: `出生：${initRes.data.background?.substring(0, 80)}...` }]
      currentEvent.value = null
    } else {
      ElMessage.error(initRes.msg || '初始化失败')
    }
  } catch {
    ElMessage.error('创建失败')
  }
  creating.value = false
}

async function startGame() {
  choosing.value = true
  try {
    const prevLen = gameData.value.timeline.length
    const res = await lifeChoose({ gameId: gameData.value.gameId, choiceId: 'start' })
    if (res.code === 200) {
      gameStarted.value = true
      lastResult.value = res.data
      gameData.value.attrs = res.data.attrs
      gameData.value.age = res.data.age
      gameData.value.timeline = res.data.timeline || gameData.value.timeline
      if (res.data.isFinished) {
        currentEvent.value = null
        step.value = 'ending'
        ending.value = { finalAttrs: res.data.attrs, timeline: gameData.value.timeline, ending: {} }
        endingLoading.value = true
        try {
          const finRes = await lifeFinish({ gameId: gameData.value.gameId })
          if (finRes.code === 200) ending.value = finRes.data
        } catch {}
        endingLoading.value = false
      } else {
        buildPendingItems(res.data, prevLen)
        revealNext()
      }
    } else {
      ElMessage.error(res.msg || '启动失败')
    }
  } catch {
    ElMessage.error('启动失败')
  }
  choosing.value = false
}

async function doChoose(choiceId) {
  choosing.value = true
  try {
    const prevLen = gameData.value.timeline.length
    const res = await lifeChoose({ gameId: gameData.value.gameId, choiceId })
    if (res.code !== 200) {
      ElMessage.error(res.msg || '选择失败')
      choosing.value = false
      return
    }
    lastResult.value = res.data
    gameData.value.attrs = res.data.attrs
    gameData.value.age = res.data.age
    gameData.value.timeline = res.data.timeline || gameData.value.timeline

    if (res.data.isFinished) {
      gameData.value.isFinished = true
      currentEvent.value = null
      step.value = 'ending'
      ending.value = { finalAttrs: res.data.attrs, timeline: gameData.value.timeline, ending: {} }
      endingLoading.value = true
      try {
        const finRes = await lifeFinish({ gameId: gameData.value.gameId })
        if (finRes.code === 200) ending.value = finRes.data
      } catch {}
      endingLoading.value = false
    } else {
      buildPendingItems(res.data, prevLen)
      revealNext()
    }
  } catch {
    ElMessage.error('请求失败')
  }
  choosing.value = false
}

async function doRestart() {
  restarting.value = true
  try {
    const res = await lifeRestart({ gameId: gameData.value.gameId })
    if (res.code === 200) {
      step.value = 'world'
      resetForm()
    } else {
      ElMessage.error(res.msg)
    }
  } catch {
    ElMessage.error('重启失败')
  }
  restarting.value = false
}

function startOver() {
  step.value = 'world'
  resetForm()
}

function resetForm() {
  form.world = ''
  form.gender = '男'
  form.attrs = { health: 0, wealth: 0, intelligence: 0, family: 0, appearance: 0 }
  form.bazi = { yearGan: '', yearZhi: '', monthGan: '', monthZhi: '', dayGan: '', dayZhi: '', hourGan: '', hourZhi: '' }
  drawnTalents.value = []
  talentsDrawn.value = false
  gameData.value = { attrs: {}, talents: [], timeline: [], world: '' }
  background.value = ''
  currentEvent.value = null
  lastResult.value = null
  ending.value = { ending: {}, finalAttrs: {}, timeline: [] }
  gameStarted.value = false
  feedItems.value = []
  pendingItems.value = []
}

function clampAttrs(changedKey) {
  const keys = Object.keys(attrConfig.value)
  let total = keys.reduce((s, k) => s + form.attrs[k], 0)
  const max = totalPoints.value
  if (total <= max) return
  if (changedKey && form.attrs[changedKey] > 0) {
    form.attrs[changedKey] -= (total - max)
    if (form.attrs[changedKey] < 0) form.attrs[changedKey] = 0
  }
}

function buildPendingItems(data, prevLen) {
  const items = []
  const newEntries = (data.timeline || []).slice(prevLen)
  for (const entry of newEntries) {
    items.push({ type: 'log', age: entry.age, text: entry.event, attrChange: items.length === 0 ? (data.attrChange || {}) : {} })
  }
  if (data.nextEvent) {
    items.push({ type: 'event', event: data.nextEvent })
  }
  pendingItems.value = items
}

function revealNext() {
  if (pendingItems.value.length === 0) return
  const item = pendingItems.value.shift()
  feedItems.value.push(item)
  scrollFeed()
}

function onFeedClick() {
  if (pendingItems.value.length > 0 && !choosing.value) {
    revealNext()
  }
}

function scrollFeed() {
  nextTick(() => {
    const el = feedRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function scrollToTimeline() {
  nextTick(() => {
    const el = timelineRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function getAttrColor(val) {
  if (val >= 8) return '#67c23a'
  if (val >= 5) return '#409eff'
  if (val >= 3) return '#e6a23c'
  return '#f56c6c'
}
</script>

<style scoped>
.life-page {
  min-height: 100%;
  background: linear-gradient(160deg, #f8fafc 0%, #eef2ff 40%, #e0e7ff 100%);
  padding: 0;
  width: 100%;
  margin: -32px 0;
}
.life-container {
  max-width: 960px;
  margin: 0 auto;
  padding: 36px 32px;
  min-height: auto;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.step-section {
  width: 100%;
  text-align: center;
  padding-top: 16px;
}
.section-icon { font-size: 52px; margin-bottom: 16px; }
.section-title { font-size: 32px; font-weight: 700; color: #1e293b; margin-bottom: 10px; }
.section-desc { font-size: 17px; color: #64748b; margin-bottom: 36px; }

.world-cards { display: flex; gap: 24px; justify-content: center; margin-bottom: 40px; flex-wrap: wrap; }
.world-card {
  width: 200px; padding: 36px 20px; border-radius: 18px;
  background: #fff; border: 2px solid #e2e8f0;
  cursor: pointer; transition: all 0.3s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.world-card:hover { border-color: #a5b4fc; transform: translateY(-4px); box-shadow: 0 8px 24px rgba(99,102,241,0.1); }
.world-card.selected { border-color: #6366f1; background: #f5f3ff; box-shadow: 0 8px 24px rgba(99,102,241,0.15); }
.world-icon { font-size: 48px; margin-bottom: 14px; }
.world-name { font-size: 20px; font-weight: 600; color: #1e293b; margin-bottom: 8px; }
.world-desc { font-size: 15px; color: #64748b; }

.step-actions { display: flex; gap: 14px; justify-content: center; margin-top: 32px; flex-wrap: wrap; }
.btn-main {
  min-width: 180px;
  background: linear-gradient(135deg, #6366f1, #4f46e5) !important;
  border: none !important;
  font-weight: 600;
  font-size: 17px;
  padding: 12px 32px;
}
.btn-main:hover { opacity: 0.9; }

.footer-links { margin-top: 56px; }
.footer-links a { color: #94a3b8; font-size: 15px; text-decoration: none; transition: color 0.2s; }
.footer-links a:hover { color: #6366f1; }
.footer-links .divider { color: #cbd5e1; margin: 0 10px; }

.talent-cards { display: flex; gap: 20px; justify-content: center; margin: 28px 0; flex-wrap: wrap; }

.talent-card-flip {
  width: 180px; height: 250px; perspective: 800px; cursor: pointer;
}
.talent-card-flip .tc-front,
.talent-card-flip .tc-back {
  width: 100%; height: 100%; border-radius: 16px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  backface-visibility: hidden;
  position: absolute; top: 0; left: 0;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
.talent-card-flip .tc-front {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  box-shadow: 0 4px 16px rgba(99,102,241,0.3);
  transform: rotateY(0deg);
  z-index: 2;
}
.talent-card-flip .tc-front:hover {
  box-shadow: 0 8px 24px rgba(99,102,241,0.4);
}
.talent-card-flip .tc-back {
  transform: rotateY(180deg);
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
}
.talent-card-flip.flipped .tc-front {
  transform: rotateY(-180deg);
}
.talent-card-flip.flipped .tc-back {
  transform: rotateY(0deg);
}
.tc-back.common { background: linear-gradient(135deg, #f1f5f9, #e2e8f0); }
.tc-back.rare { background: linear-gradient(135deg, #dbeafe, #bfdbfe); }
.tc-back.epic { background: linear-gradient(135deg, #fef3c7, #fde68a); }
.talent-back { font-size: 52px; }
.talent-back-text { color: #e0e7ff; font-size: 16px; margin-top: 10px; }
.talent-rarity { font-size: 14px; color: #64748b; margin-bottom: 8px; }
.talent-name { font-size: 20px; font-weight: 700; color: #1e293b; margin-bottom: 10px; }
.talent-desc { font-size: 15px; color: #64748b; padding: 0 12px; line-height: 1.6; }
.draw-hint { color: #94a3b8; font-size: 17px; padding: 40px; }

.talent-result {
  display: flex; flex-direction: column; gap: 14px;
  max-width: 560px; margin: 24px auto;
}
.talent-item {
  display: flex; align-items: center; gap: 16px;
  padding: 18px 22px; border-radius: 12px;
  background: #fff;
  border: 1px solid #e2e8f0;
}
.talent-item.common { border-left: 4px solid #94a3b8; }
.talent-item.rare { border-left: 4px solid #3b82f6; }
.talent-item.epic { border-left: 4px solid #f59e0b; }
.ti-rarity { font-size: 14px; color: #94a3b8; min-width: 60px; }
.ti-name { font-size: 18px; font-weight: 600; color: #1e293b; min-width: 90px; }
.ti-desc { font-size: 15px; color: #64748b; }

.talent-bar { display: flex; align-items: center; gap: 10px; justify-content: center; margin-bottom: 24px; flex-wrap: wrap; }
.talent-bar-label { font-size: 17px; color: #64748b; }

.gender-row { display: flex; align-items: center; gap: 20px; justify-content: center; margin-bottom: 28px; }
.gender-label { font-size: 17px; color: #64748b; }

.bazi-section { max-width: 560px; margin: 0 auto 24px; }
.bazi-title { font-size: 18px; font-weight: 600; color: #6366f1; margin-bottom: 18px; }
.bazi-label { font-size: 16px; color: #64748b; text-align: right; padding-top: 12px; }

.points-info { font-size: 18px; color: #6366f1; margin-bottom: 24px; }
.points-info .warn { color: #ef4444; }

.attr-list { max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
.attr-row { display: flex; align-items: center; gap: 12px; }
.attr-emoji { font-size: 26px; width: 36px; text-align: center; }
.attr-label { font-size: 17px; color: #334155; width: 50px; text-align: right; }
.attr-slider-wrap { flex: 1; }
.attr-value { font-size: 22px; font-weight: 700; color: #6366f1; width: 30px; text-align: center; }
.attr-btns { display: flex; gap: 6px; }

.game-header {
  display: flex; justify-content: space-between; align-items: center;
  background: #fff; border-radius: 14px; padding: 16px 24px;
  margin-bottom: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
}
.game-info { display: flex; align-items: center; gap: 10px; }

.attr-bar-horizontal {
  display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
  background: #fff; border-radius: 14px; padding: 14px 20px;
  margin-bottom: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
}
.abh-item { display: flex; align-items: center; gap: 6px; min-width: 140px; }
.abh-emoji { font-size: 16px; }
.abh-item :deep(.el-progress) { flex: 1; }
.abh-item :deep(.el-progress__text) { font-size: 14px !important; color: #6366f1; }
.abh-item :deep(.el-progress-bar__outer) { background: #f1f5f9; }
.abh-talents { display: flex; gap: 6px; flex-wrap: wrap; margin-left: auto; }

.game-feed-area { flex: 1; }

.panel {
  background: #fff; border: 1px solid #e2e8f0;
  border-radius: 14px; padding: 22px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.panel-title { font-size: 16px; font-weight: 600; color: #64748b; margin-bottom: 14px; }

.timeline-list { max-height: 320px; overflow-y: auto; }
.timeline-list::-webkit-scrollbar { width: 4px; }
.timeline-list::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 2px; }
.timeline-item { display: flex; gap: 10px; padding: 6px 0; border-bottom: 1px solid #f1f5f9; font-size: 15px; }
.tl-age { color: #6366f1; font-weight: 600; white-space: nowrap; min-width: 40px; font-size: 15px; }
.tl-event { color: #64748b; line-height: 1.5; font-size: 14px; }

.intro-panel { text-align: left; cursor: pointer; }
.intro-talents { margin-top: 18px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.intro-label { font-size: 15px; color: #64748b; font-weight: 600; }
.intro-attrs { margin-top: 14px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.intro-attr { font-size: 15px; color: #334155; background: #f8fafc; padding: 4px 12px; border-radius: 8px; }
.click-hint {
  margin-top: 28px; text-align: center; color: #94a3b8; font-size: 16px;
  animation: pulse-hint 2s ease-in-out infinite;
}
@keyframes pulse-hint {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.feed-panel { padding: 0; cursor: pointer; }
.feed-list {
  max-height: calc(100vh - 260px);
  overflow-y: auto; padding: 22px;
}
.feed-list::-webkit-scrollbar { width: 4px; }
.feed-list::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 2px; }
.feed-item { margin-bottom: 20px; }
.feed-entry {
  padding: 14px 18px; background: #f8fafc; border-radius: 10px;
  border-left: 3px solid #6366f1;
}
.feed-age { font-size: 14px; color: #6366f1; font-weight: 600; margin-bottom: 6px; }
.feed-text { font-size: 16px; color: #334155; line-height: 1.8; }
.feed-changes { margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap; }
.feed-event-block {
  padding: 18px; background: linear-gradient(135deg, #f5f3ff, #eef2ff);
  border-radius: 12px; border: 1px solid #e0e7ff;
}
.feed-continue {
  text-align: center; color: #94a3b8; font-size: 16px; padding: 18px;
  animation: pulse-hint 2s ease-in-out infinite;
}

.result-panel { border-left: 4px solid #22c55e; }
.result-log { font-size: 17px; color: #334155; line-height: 1.9; margin-bottom: 10px; }
.result-changes { display: flex; gap: 10px; flex-wrap: wrap; }
.change-tag { font-size: 15px; padding: 4px 10px; border-radius: 6px; }
.change-tag.up { background: #f0fdf4; color: #16a34a; }
.change-tag.down { background: #fef2f2; color: #dc2626; }

.event-panel {}
.event-age { font-size: 15px; color: #6366f1; margin-bottom: 6px; font-weight: 600; }
.event-title { font-size: 24px; font-weight: 700; color: #1e293b; margin-bottom: 12px; }
.event-desc { font-size: 17px; color: #475569; line-height: 1.9; margin-bottom: 22px; white-space: pre-wrap; }
.event-choices { display: flex; flex-direction: column; gap: 12px; }
.choice-btn {
  display: flex; align-items: center; gap: 14px;
  padding: 16px 22px; border: 1px solid #e2e8f0; border-radius: 12px;
  cursor: pointer; font-size: 17px; transition: all 0.2s; background: #fff;
}
.choice-btn:hover { border-color: #6366f1; background: #f5f3ff; }
.choice-id { font-size: 15px; font-weight: 700; color: #6366f1; background: #eef2ff; padding: 4px 12px; border-radius: 6px; }
.choice-text { color: #334155; }

.loading-box {
  display: flex; align-items: center; gap: 10px; justify-content: center;
  padding: 24px; color: #64748b; font-size: 17px;
}
.loading-icon { animation: spin 1s linear infinite; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.ending-card {
  max-width: 640px; margin: 0 auto; text-align: center;
  background: #fff; border-radius: 20px; padding: 48px 40px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.06);
}
.ending-icon { font-size: 64px; margin-bottom: 20px; }
.ending-title { font-size: 34px; font-weight: 700; color: #1e293b; margin-bottom: 10px; }
.ending-name { font-size: 22px; color: #6366f1; margin-bottom: 20px; }
.ending-score { margin-bottom: 32px; }
.score-num { font-size: 48px; font-weight: 700; color: #6366f1; }
.score-unit { font-size: 22px; color: #94a3b8; margin-left: 4px; }
.ending-section { text-align: left; margin-top: 24px; }
.ending-summary { font-size: 17px; color: #334155; line-height: 1.9; margin-bottom: 16px; }
.ending-personality { font-size: 16px; color: #64748b; line-height: 1.9; padding: 16px; background: #f8fafc; border-radius: 10px; }
.final-attrs { display: flex; flex-wrap: wrap; gap: 12px; }
.fa-item { display: flex; align-items: center; gap: 8px; font-size: 17px; background: #f8fafc; padding: 10px 18px; border-radius: 10px; }
.fa-emoji { font-size: 20px; }
.fa-label { color: #64748b; }
.fa-value { font-weight: 600; color: #6366f1; }
.timeline-list.compact { max-height: 320px; }

:deep(.el-tag) { border: none; font-size: 14px; }
:deep(.el-radio-button__inner) { background: #fff; border-color: #e2e8f0 !important; color: #64748b; font-size: 16px; padding: 10px 20px; }
:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: #6366f1 !important; border-color: #6366f1 !important; color: #fff;
}
:deep(.el-input__wrapper), :deep(.el-select__wrapper) {
  background: #fff; box-shadow: 0 0 0 1px #e2e8f0;
}
:deep(.el-input__inner) { color: #334155; font-size: 16px; }
</style>
