import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '../router'
import { handleQuotaDialogByMessage } from '../utils/quotaDialog'

const http = axios.create({ baseURL: '/api', timeout: 90000 })

http.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  res => {
    if (res.data.code === 401) {
      localStorage.removeItem('token')
      router.push('/login')
      ElMessage.error('请先登录')
    }
    return res.data
  },
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      router.push('/login')
    }
    const msg = err.response?.data?.msg || err.message || '请求失败'
    handleQuotaDialogByMessage(msg).then(shown => {
      if (!shown) ElMessage.error(msg)
    })
    return Promise.reject(err)
  }
)

export default http
