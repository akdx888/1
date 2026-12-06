<template>
  <aside class="sidebar">
    <div class="logo">数据看板</div>
    <nav>
      <ul>
        <li>
          <a :class="{ active: currentRoute === '/dashboard' }" href="#/dashboard">
            数据看板
          </a>
        </li>
        <li>
          <a :class="{ active: currentRoute === '/data-sources' }" href="#/data-sources">
            数据源管理
          </a>
        </li>
        <li v-if="userRole === 'admin'">
          <a :class="{ active: currentRoute === '/users' }" href="#/users">
            用户管理
          </a>
        </li>
        <li v-if="userRole === 'admin'">
          <a :class="{ active: currentRoute === '/logs' }" href="#/logs">
            操作日志
          </a>
        </li>
        <li>
          <a :class="{ active: currentRoute === '/external-data' }" href="#/external-data">
            外部数据
          </a>
        </li>
      </ul>
    </nav>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const currentRoute = computed(() => router.currentRoute.value.path)

const userRole = computed(() => {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user).role : ''
})
</script>