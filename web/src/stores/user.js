import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getProfile } from '../api'

export const useUserStore = defineStore('user', () => {
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const token = ref(localStorage.getItem('token') || '')

  async function fetchProfile() {
    if (!token.value) return
    try {
      const res = await getProfile()
      if (res.code === 200) {
        user.value = res.data
        localStorage.setItem('user', JSON.stringify(res.data))
      }
    } catch {}
  }

  function setLogin(tokenVal, userData) {
    token.value = tokenVal
    localStorage.setItem('token', tokenVal)
    localStorage.setItem('user', JSON.stringify(userData))
    user.value = userData
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return { user, token, fetchProfile, setLogin, logout }
})
