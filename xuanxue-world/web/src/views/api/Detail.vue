<template>
  <div class="api-detail container" v-if="api">
    <div class="detail-card">
      <div class="detail-header">
        <div class="header-top">
          <h1>{{ api.name }}</h1>
          <div class="badges">
            <span class="tag method">{{ api.method }}</span>
            <span class="tag active" v-if="api.is_active"><span class="dot"></span>在线</span>
            <span class="tag limit">{{ api.rate_limit }}次/天</span>
          </div>
        </div>
      </div>

      <section class="section">
        <h3><span class="section-icon">📋</span> 接口说明</h3>
        <p>{{ api.description }}</p>
      </section>

      <section class="section">
        <h3><span class="section-icon">⚙️</span> 请求参数</h3>
        <el-table :data="api.params_info || []" stripe size="small" v-if="api.params_info?.length" class="params-table">
          <el-table-column prop="name" label="参数名" width="120" />
          <el-table-column prop="type" label="类型" width="80" />
          <el-table-column prop="required" label="必填" width="80">
            <template #default="{ row }">
              <span :class="row.required ? 'required-yes' : 'required-no'">
                {{ row.required ? '是' : '否' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="desc" label="说明" />
        </el-table>
      </section>

      <section class="section">
        <h3><span class="section-icon">💻</span> 调用示例</h3>
        <pre class="code-block">{{ api.call_example }}</pre>
      </section>

      <section class="section" v-if="api.need_sign">
        <h3><span class="section-icon">🔐</span> 签名验证</h3>
        <p>该接口已启用签名加密，调用时需在请求头中携带以下参数：</p>
        <el-table :data="signHeaders" stripe size="small" class="params-table">
          <el-table-column prop="name" label="请求头" width="140" />
          <el-table-column prop="desc" label="说明" />
        </el-table>
        <div class="sign-algo">
          <h4>签名算法</h4>
          <pre class="code-block sign-code">拼接字符串 = timestamp + nonce + slug + body
签名 = HMAC-SHA256(密钥, 拼接字符串)

# Python 示例
import hmac, hashlib, time, json, random

timestamp = str(int(time.time() * 1000))
nonce = str(random.randint(100000, 999999))
slug = "{{ api.slug }}"
body = json.dumps(params, separators=(',', ':'))
raw = f"{timestamp}{nonce}{slug}{body}"
sign = hmac.new(secret.encode(), raw.encode(), hashlib.sha256).hexdigest()

headers = {
    "X-Timestamp": timestamp,
    "X-Nonce": nonce,
    "X-Api-Slug": slug,
    "X-Sign": sign
}</pre>
        </div>
        <p class="sign-note">如需获取签名密钥（secret），请联系管理员。</p>
      </section>

      <section class="section">
        <h3><span class="section-icon">📦</span> 返回示例</h3>
        <pre class="code-block">{{ JSON.stringify(api.response_example, null, 2) }}</pre>
      </section>

      <section class="section">
        <h3><span class="section-icon">💰</span> 购买方式</h3>
        <p>{{ api.purchase_info }}</p>
      </section>

      <section class="section">
        <h3><span class="section-icon">📝</span> 更新日志</h3>
        <p>{{ api.update_log }}</p>
      </section>

      <section class="section try-it">
        <h3><span class="section-icon">🧪</span> 在线测试</h3>
        <el-alert v-if="api.need_sign" type="warning" :closable="false" show-icon style="margin-bottom:16px">
          <template #title>该接口需要签名验证，在线测试仅适用于开放接口</template>
        </el-alert>
        <div class="try-form" v-if="!api.need_sign">
          <div v-for="p in (api.params_info || [])" :key="p.name" class="try-field">
            <label>{{ p.name }}:</label>
            <el-input v-model="testParams[p.name]" :placeholder="p.desc" size="small" />
          </div>
          <el-button type="primary" @click="tryApi" :loading="testing" class="try-btn">测试</el-button>
        </div>
        <pre v-if="testResult" class="code-block result">{{ JSON.stringify(testResult, null, 2) }}</pre>
      </section>
    </div>

    <CommentSection :targetId="api.id" targetType="api" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getApiDetail } from '../../api'
import axios from 'axios'
import CommentSection from '../../components/CommentSection.vue'

const route = useRoute()
const api = ref(null)
const testParams = reactive({})
const testResult = ref(null)
const testing = ref(false)
const signHeaders = [
  { name: 'X-Timestamp', desc: '当前毫秒时间戳' },
  { name: 'X-Nonce', desc: '随机字符串（6位以上）' },
  { name: 'X-Api-Slug', desc: '接口标识（如：calendar）' },
  { name: 'X-Sign', desc: 'HMAC-SHA256 签名值' },
]

async function tryApi() {
  testing.value = true
  try {
    const params = { ...testParams }
    Object.keys(params).forEach(k => { if (!params[k]) delete params[k] })
    const method = (api.value.method || 'GET').toLowerCase()
    const endpoint = api.value.endpoint || '/api/service/calendar'
    const res = await axios({ method, url: endpoint, [method === 'get' ? 'params' : 'data']: params })
    testResult.value = res.data
  } catch (e) {
    testResult.value = e.response?.data || { error: e.message }
  } finally { testing.value = false }
}

onMounted(async () => {
  const res = await getApiDetail(route.params.id)
  if (res.code === 200) {
    api.value = res.data
    res.data.params_info?.forEach(p => { testParams[p.name] = '' })
  }
})
</script>

<style scoped>
.detail-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 36px;
  box-shadow: var(--shadow);
  margin-bottom: 24px;
  border: 1px solid var(--border);
}
.detail-header { margin-bottom: 28px; padding-bottom: 20px; border-bottom: 2px solid #f1f5f9; }
.header-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.detail-header h1 { font-size: 26px; font-weight: 700; color: var(--text); }
.badges { display: flex; gap: 8px; flex-shrink: 0; }
.tag.method {
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
  color: #2563eb;
  font-weight: 600;
  font-family: 'Courier New', monospace;
}
.tag.active {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  color: #16a34a;
  display: inline-flex; align-items: center; gap: 4px;
}
.dot { width: 6px; height: 6px; background: #16a34a; border-radius: 50%; animation: pulse 2s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
.tag.limit { background: #f1f5f9; color: var(--text-secondary); }

.section {
  margin-bottom: 28px;
  padding-bottom: 24px;
  border-bottom: 1px solid #f1f5f9;
}
.section:last-of-type { border-bottom: none; }
.section h3 {
  font-size: 17px;
  margin-bottom: 14px;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 8px;
}
.section-icon { font-size: 18px; }
.section p { color: var(--text-secondary); line-height: 1.8; font-size: 14px; }

.params-table { border-radius: var(--radius-sm); overflow: hidden; }
.required-yes { color: #ef4444; font-weight: 600; }
.required-no { color: var(--text-muted); }

.code-block {
  background: #0f172a;
  color: #e2e8f0;
  padding: 20px;
  border-radius: var(--radius);
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  border: 1px solid #1e293b;
}
.try-form { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
.try-field { display: flex; align-items: center; gap: 8px; }
.try-field label { font-size: 13px; font-weight: 500; white-space: nowrap; color: var(--text); }
.try-btn {
  background: var(--primary-bg) !important;
  border: none !important;
  box-shadow: 0 2px 8px rgba(99,102,241,0.3);
}
.result { max-height: 400px; overflow-y: auto; }
.sign-algo { margin-top: 12px; }
.sign-algo h4 { font-size: 14px; margin-bottom: 8px; color: var(--text); }
.sign-code { font-size: 12px; line-height: 1.7; }
.sign-note { margin-top: 8px; font-size: 13px; color: #f59e0b; font-weight: 500; }

@media (max-width: 640px) {
  .detail-card { padding: 20px 16px; }
  .header-top { flex-direction: column; gap: 12px; }
  .detail-header h1 { font-size: 20px; }
  .badges { flex-shrink: 1; flex-wrap: wrap; }
  .section h3 { font-size: 15px; }
  .section p { font-size: 13px; }
  .code-block { padding: 14px; font-size: 12px; }
  .params-table { overflow-x: auto; }
  .try-form { flex-direction: column; align-items: stretch; }
  .try-field { flex-direction: column; align-items: stretch; gap: 4px; }
  .try-field label { font-size: 12px; }
}
</style>
