<template>
  <el-select :model-value="locale" size="small" class="locale-switch" @change="setLocale">
    <el-option v-for="item in localeOptions" :key="item.value" :label="item.label" :value="item.value" />
  </el-select>
</template>

<script setup>
import { useLocale } from '../composables/useLocale'

const { locale, setLocale, localeOptions } = useLocale()
</script>

<style scoped>
.locale-switch {
  width: 104px;
}
</style>
