<template>
  <div class="container">
    <div class="grid">
      <div class="stat-card">
        <div class="number">{{ userCount.total }}</div>
        <div class="label">总用户数</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #48bb78 0%, #38a169 100%)">
        <div class="number">{{ userCount.admin }}</div>
        <div class="label">管理员</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)">
        <div class="number">{{ userCount.dashboard }}</div>
        <div class="label">看板用户</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #9f7aea 0%, #805ad5 100%)">
        <div class="number">{{ dataSources.length }}</div>
        <div class="label">数据源</div>
      </div>
    </div>

    <div class="card">
      <h3 style="margin-bottom: 20px;">数据源概览</h3>
      <div v-if="dashboardData.length === 0" class="empty-state">
        <div>暂无数据源数据</div>
      </div>
      <div v-else class="grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
        <div v-for="item in dashboardData" :key="item.id" class="card" style="margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <h4>{{ item.name }}</h4>
            <span class="badge badge-success">{{ item.type }}</span>
          </div>
          <div v-if="item.latestData" style="font-size: 14px;">
            <pre style="white-space: pre-wrap; word-break: break-all; background: #f5f7fa; padding: 10px; border-radius: 4px; max-height: 200px; overflow-y: auto;">{{ JSON.stringify(item.latestData, null, 2) }}</pre>
          </div>
          <div v-else class="empty-state" style="padding: 20px;">
            <div>暂无数据</div>
          </div>
          <div style="margin-top: 12px; font-size: 12px; color: #999;">
            更新时间: {{ item.updatedAt ? formatDate(item.updatedAt) : 'N/A' }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { data, users } from '../api'

const userCount = ref({ admin: 0, dashboard: 0, total: 0 })
const dataSources = ref([])
const dashboardData = ref([])

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadData = async () => {
  try {
    const [count, sources, dataRes] = await Promise.all([
      users.getCount(),
      data.getSources(),
      data.getDashboard()
    ])
    userCount.value = count
    dataSources.value = sources
    dashboardData.value = dataRes
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

onMounted(() => {
  loadData()
})
</script>