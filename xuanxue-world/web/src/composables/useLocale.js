import { computed } from 'vue'
import { defineStore } from 'pinia'
import { messages } from '../i18n/messages'

export const useLocaleStore = defineStore('locale', {
  state: () => ({
    locale: localStorage.getItem('locale') || 'zh-CN',
  }),
  actions: {
    setLocale(locale) {
      this.locale = locale
      localStorage.setItem('locale', locale)
    },
  },
})

function readPath(obj, key) {
  return key.split('.').reduce((acc, part) => acc?.[part], obj)
}

export function useLocale() {
  const store = useLocaleStore()
  const locale = computed(() => store.locale)
  const t = key => readPath(messages[store.locale] || messages['zh-CN'], key) || key

  return {
    locale,
    setLocale: store.setLocale,
    t,
    localeOptions: [
      { value: 'zh-CN', label: '简体' },
      { value: 'zh-TW', label: '繁体' },
      { value: 'en', label: 'US' },
      { value: 'fr', label: 'FR' },
      { value: 'ko', label: 'KR' },
      { value: 'ja', label: 'JP' },
      { value: 'it', label: 'IT' },
    ],
  }
}
