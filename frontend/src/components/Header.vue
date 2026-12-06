<template>
  <header class="header">
    <h1>{{ title }}</h1>
    <div class="user-info">
      <span class="badge" :class="roleClass">{{ roleText }}</span>
      <span>{{ user.username }}</span>
      <button class="btn btn-sm btn-secondary" @click="logout">退出登录</button>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : {}
})

const title = computed(() => {
  const titles = {
    '/dashboard': '数据看板',
    '/data-sources': '数据源管理',
    '/users': '用户管理',
    '/logs': '操作日志'
  }
  return titles[router.currentRoute.value.path] || '数据看板'
})

const roleText = computed(() => user.value.role === 'admin' ? '管理员' : '看板用户')

const roleClass = computed(() => user.value.role === 'admin' ? 'badge-primary' : 'badge-success')

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  window.location.href = '/'
}
</script>