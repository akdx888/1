<template>
  <div class="login-page">
    <div class="card login-form">
      <h2>数据看板系统</h2>
      <div v-if="error" class="alert alert-error">{{ error }}</div>
      <div class="form-group">
        <label>用户名</label>
        <input v-model="username" type="text" placeholder="请输入用户名" />
      </div>
      <div class="form-group">
        <label>密码</label>
        <input v-model="password" type="password" placeholder="请输入密码" />
      </div>
      <button class="btn btn-primary" @click="login" :disabled="loading">
        {{ loading ? '登录中...' : '登录' }}
      </button>
      <div style="margin-top: 16px; text-align: center; font-size: 12px; color: #999;">
        默认管理员账号: admin / admin123
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { auth } from '../api'

const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

const login = async () => {
  if (!username.value || !password.value) {
    error.value = '请输入用户名和密码'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const response = await auth.login({ username: username.value, password: password.value })
    localStorage.setItem('token', response.token)
    localStorage.setItem('user', JSON.stringify(response.user))
    window.location.href = '/dashboard'
  } catch (err) {
    error.value = err || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>