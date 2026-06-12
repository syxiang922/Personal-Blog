<template>
  <div class="admin-card feedback-page">
    <h2>意见反馈</h2>
    <el-form :model="form" label-position="top" class="feedback-form">
      <el-form-item label="标题">
        <el-input v-model="form.title" placeholder="例如：希望增加某个解盘视图" />
      </el-form-item>
      <el-form-item label="内容">
        <el-input v-model="form.content" type="textarea" :rows="8" placeholder="把你遇到的问题、想法或建议写在这里" />
      </el-form-item>
      <el-button type="primary" disabled>提交功能稍后接入</el-button>
    </el-form>
  </div>
</template>

<script setup>
import { reactive } from 'vue'

const form = reactive({
  title: '',
  content: '',
})
</script>

<style scoped>
.feedback-page {
  padding: 28px;
}

.feedback-page h2 {
  margin-bottom: 16px;
}

.feedback-form {
  max-width: 760px;
}
</style>
