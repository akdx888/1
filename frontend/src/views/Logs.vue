<template>
  <div class="container">
    <h2>操作日志</h2>

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>操作人</th>
            <th>操作类型</th>
            <th>操作目标</th>
            <th>详情</th>
            <th>操作时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in logs" :key="log.id">
            <td>{{ log.username }}</td>
            <td><span class="badge badge-warning">{{ log.action }}</span></td>
            <td>{{ log.target || '-' }}</td>
            <td>
              <div v-if="log.details" class="details-btn" @click="toggleDetails(log.id)">
                {{ showDetails.includes(log.id) ? '隐藏详情' : '查看详情' }}
              </div>
              <pre v-if="showDetails.includes(log.id)" style="white-space: pre-wrap; word-break: break-all; background: #f5f7fa; padding: 10px; border-radius: 4px; max-height: 150px; overflow-y: auto; margin-top: 8px;">{{ formatDetails(log.details) }}</pre>
            </td>
            <td>{{ formatDate(log.created_at) }}</td>
          </tr>
        </tbody>
      </table>
      <div v-if="logs.length === 0" class="empty-state">
        <div>暂无操作日志</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { data } from '../api'

const logs = ref([])
const showDetails = ref([])

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const formatDetails = (details) => {
  try {
    return JSON.stringify(JSON.parse(details), null, 2)
  } catch {
    return details
  }
}

const toggleDetails = (id) => {
  const index = showDetails.value.indexOf(id)
  if (index > -1) {
    showDetails.value.splice(index, 1)
  } else {
    showDetails.value.push(id)
  }
}

const loadLogs = async () => {
  try {
    logs.value = await data.getLogs()
  } catch (error) {
    console.error('加载日志失败:', error)
  }
}

onMounted(() => {
  loadLogs()
})
</script>

<style scoped>
.details-btn {
  color: #4080ff;
  cursor: pointer;
  font-size: 12px;
  text-decoration: underline;
}
</style>