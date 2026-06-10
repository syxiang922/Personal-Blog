<template>
  <div class="city-cascader" @click="openPicker">
    <div :class="['city-cascader__display', { 'city-cascader__display--empty': !modelValue }]">
      <span v-if="modelValue" class="city-cascader__value">{{ modelValue }}</span>
      <span v-else class="city-cascader__placeholder">{{ placeholder }}</span>
      <button v-if="modelValue && clearable" type="button" class="city-cascader__clear" @click.stop="clearSelection">×</button>
      <svg v-else class="city-cascader__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
    </div>
  </div>

  <Teleport to="body">
    <Transition name="city-sheet">
      <div v-if="visible" class="city-sheet-mask" @click.self="closePicker">
        <div class="city-sheet" @click.stop>
          <div class="city-sheet__header">
            <button v-if="selectedProvince" type="button" class="city-sheet__back" @click="backToProvinces">‹ 返回</button>
            <span class="city-sheet__title">{{ selectedProvince || '选择出生城市' }}</span>
            <button type="button" class="city-sheet__close" @click="closePicker">✕</button>
          </div>

          <div class="city-sheet__search">
            <input v-model="searchKeyword" type="text" class="city-sheet__search-input" placeholder="搜索城市名称" @input="onSearch" />
          </div>

          <div class="city-sheet__body">
            <template v-if="searchKeyword.trim()">
              <div v-if="searchResults.length" class="city-grid">
                <button v-for="c in searchResults" :key="c.label" type="button" class="city-grid__item" @click="selectCity(c)">{{ c.label }}</button>
              </div>
              <div v-else class="city-sheet__empty">未找到匹配的城市</div>
            </template>

            <template v-else-if="!selectedProvince">
              <div class="city-section">
                <div class="city-section__label">按省份选择</div>
                <div class="city-grid city-grid--province">
                  <button v-for="p in provinces" :key="p" type="button" class="city-grid__item city-grid__item--province" @click="selectProvince(p)">{{ p }}</button>
                </div>
              </div>
            </template>

            <template v-else>
              <div v-if="provinceCities.length" class="city-grid">
                <button v-for="c in provinceCities" :key="c.label" type="button" class="city-grid__item" @click="selectCity(c)">{{ c.city }}</button>
              </div>
              <div v-else class="city-sheet__empty">加载中...</div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { searchCities } from '../api'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '选择出生城市（真太阳时）' },
  clearable: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'cityChange'])

const visible = ref(false)
const provinces = ref([])
const hotCities = ref([])
const selectedProvince = ref('')
const provinceCities = ref([])
const searchKeyword = ref('')
const searchResults = ref([])
let searchTimer = null

const loadData = async () => {
  try {
    const res = await searchCities({})
    if (res.code === 200 && res.data) {
      provinces.value = res.data.provinces || []
      hotCities.value = res.data.hotCities || []
    }
  } catch {}
}

const selectProvince = async (province) => {
  selectedProvince.value = province
  provinceCities.value = []
  try {
    const res = await searchCities({ province })
    if (res.code === 200) provinceCities.value = res.data || []
  } catch {}
}

const backToProvinces = () => {
  selectedProvince.value = ''
  provinceCities.value = []
}

const selectCity = (city) => {
  const label = `${city.province} · ${city.city}`
  emit('update:modelValue', label)
  emit('cityChange', { label, lng: city.lng, lat: city.lat })
  closePicker()
}

const clearSelection = () => {
  emit('update:modelValue', '')
  emit('cityChange', { label: '', lng: 120, lat: 30 })
}

const onSearch = () => {
  clearTimeout(searchTimer)
  const kw = searchKeyword.value.trim()
  if (!kw) { searchResults.value = []; return }
  searchTimer = setTimeout(async () => {
    try {
      const res = await searchCities({ keyword: kw })
      if (res.code === 200) searchResults.value = res.data || []
    } catch {}
  }, 300)
}

const openPicker = () => {
  visible.value = true
  searchKeyword.value = ''
  searchResults.value = []
  selectedProvince.value = ''
  provinceCities.value = []
}

const closePicker = () => {
  visible.value = false
}

onMounted(() => { loadData() })
</script>

<style scoped>
.city-cascader {
  cursor: pointer;
}

.city-cascader__display {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  height: 32px;
  padding: 0 11px;
  border-radius: var(--el-border-radius-base, 4px);
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.city-cascader__display:hover {
  border-color: #d97706;
}

.city-cascader__value {
  color: #1c1917;
  font-size: 15px;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.city-cascader__placeholder {
  color: #a8a29e;
  font-size: 15px;
  flex: 1;
}

.city-cascader__clear {
  border: none;
  background: transparent;
  color: #a8a29e;
  font-size: 18px;
  cursor: pointer;
  padding: 2px 4px;
  line-height: 1;
}

.city-cascader__clear:hover {
  color: #dc2626;
}

.city-cascader__arrow {
  width: 18px;
  height: 18px;
  color: #a8a29e;
  flex-shrink: 0;
}

.city-sheet-mask {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.city-sheet {
  width: 100%;
  max-width: 520px;
  max-height: 75vh;
  background: #fff;
  border-radius: 20px 20px 0 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.city-sheet__header {
  display: flex;
  align-items: center;
  padding: 16px 18px 12px;
  border-bottom: 1px solid #f0e6d6;
}

.city-sheet__back {
  border: none;
  background: transparent;
  color: #b45309;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  white-space: nowrap;
}

.city-sheet__title {
  flex: 1;
  text-align: center;
  font-size: 17px;
  font-weight: 700;
  color: #1c1917;
}

.city-sheet__close {
  border: none;
  background: transparent;
  color: #78716c;
  font-size: 18px;
  cursor: pointer;
  padding: 4px 0 4px 8px;
}

.city-sheet__search {
  padding: 12px 18px 8px;
}

.city-sheet__search-input {
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  font-size: 14px;
  color: #1c1917;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.city-sheet__search-input:focus {
  border-color: #d97706;
}

.city-sheet__search-input::placeholder {
  color: #a8a29e;
}

.city-sheet__body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 18px 24px;
  -webkit-overflow-scrolling: touch;
}

.city-section {
  margin-bottom: 18px;
}

.city-section__label {
  font-size: 13px;
  font-weight: 600;
  color: #78716c;
  margin-bottom: 10px;
}

.city-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.city-grid--province {
  gap: 8px;
}

.city-grid__item {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid #e7e0d6;
  background: #fffbf5;
  color: #57534e;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.city-grid__item:hover {
  border-color: #d97706;
  color: #b45309;
}

.city-grid__item:active {
  transform: scale(0.96);
}

.city-grid__item--hot {
  border-color: rgba(217, 119, 6, 0.2);
  background: rgba(217, 119, 6, 0.04);
  color: #b45309;
  font-weight: 600;
}

.city-grid__item--province {
  min-width: 72px;
  text-align: center;
  font-weight: 500;
}

.city-sheet__empty {
  text-align: center;
  padding: 40px 0;
  color: #a8a29e;
  font-size: 14px;
}

.city-sheet-enter-active {
  transition: opacity 0.25s ease;
}
.city-sheet-enter-active .city-sheet {
  transition: transform 0.3s cubic-bezier(0.32, 0.72, 0, 1);
}
.city-sheet-leave-active {
  transition: opacity 0.2s ease;
}
.city-sheet-leave-active .city-sheet {
  transition: transform 0.25s ease;
}
.city-sheet-enter-from {
  opacity: 0;
}
.city-sheet-enter-from .city-sheet {
  transform: translateY(100%);
}
.city-sheet-leave-to {
  opacity: 0;
}
.city-sheet-leave-to .city-sheet {
  transform: translateY(100%);
}

@media (max-width: 768px) {
  .city-sheet {
    max-width: 100%;
    border-radius: 20px 20px 0 0;
    margin-bottom: 0;
    max-height: 75vh;
  }
  .city-sheet-mask {
    align-items: flex-end;
  }
  .city-cascader__display {
    height: 46px;
    padding: 0 14px;
    border-radius: 14px;
    background: #fffbf5;
  }
}
</style>
