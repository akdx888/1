<template>
  <div class="app">
    <router-view v-if="isLoginPage" />
    <template v-else>
      <div class="layout">
        <Sidebar />
        <div class="main-content">
          <Header />
          <router-view />
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import Sidebar from './components/Sidebar.vue'
import Header from './components/Header.vue'

const router = useRouter()

const isLoginPage = computed(() => router.currentRoute.value.path === '/')
</script>