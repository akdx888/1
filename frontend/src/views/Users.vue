<template>
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h2>用户管理</h2>
      <button class="btn btn-primary" @click="openAddModal">添加用户</button>
    </div>

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>用户名</th>
            <th>角色</th>
            <th>邮箱</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.username }}</td>
            <td><span :class="['badge', user.role === 'admin' ? 'badge-primary' : 'badge-success']">{{ user.role === 'admin' ? '管理员' : '看板用户' }}</span></td>
            <td>{{ user.email || '-' }}</td>
            <td>{{ formatDate(user.created_at) }}</td>
            <td>
              <button class="btn btn-sm btn-secondary" @click="openEditModal(user)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="deleteUser(user)" :disabled="user.id === currentUserId">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="users.length === 0" class="empty-state">
        <div>暂无用户</div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ isEdit ? '编辑用户' : '添加用户' }}</h3>
          <span class="close" @click="closeModal">&times;</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>用户名 *</label>
            <input v-model="form.username" type="text" placeholder="用户名" />
          </div>
          <div class="form-group">
            <label>密码 {{ isEdit ? '(留空不修改)' : '*' }}</label>
            <input v-model="form.password" type="password" placeholder="密码" />
          </div>
          <div class="form-group">
            <label>角色 *</label>
            <select v-model="form.role">
              <option value="dashboard">看板用户</option>
              <option value="admin">管理员</option>
            </select>
          </div>
          <div class="form-group">
            <label>邮箱</label>
            <input v-model="form.email" type="email" placeholder="邮箱地址" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeModal">取消</button>
          <button class="btn btn-primary" @click="saveUser">{{ isEdit ? '更新' : '添加' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { users as usersApi } from '../api'

const users = ref([])
const showModal = ref(false)
const isEdit = ref(false)
const form = ref({
  username: '',
  password: '',
  role: 'dashboard',
  email: ''
})

const currentUserId = computed(() => {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user).id : null
})

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadUsers = async () => {
  try {
    users.value = await usersApi.getAll()
  } catch (error) {
    console.error('加载用户失败:', error)
  }
}

const openAddModal = () => {
  isEdit.value = false
  form.value = {
    username: '',
    password: '',
    role: 'dashboard',
    email: ''
  }
  showModal.value = true
}

const openEditModal = (user) => {
  isEdit.value = true
  form.value = {
    id: user.id,
    username: user.username,
    password: '',
    role: user.role,
    email: user.email || ''
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const saveUser = async () => {
  if (!form.value.username) {
    alert('请输入用户名')
    return
  }

  if (!isEdit.value && !form.value.password) {
    alert('请输入密码')
    return
  }

  try {
    if (isEdit.value) {
      await usersApi.update(form.value.id, {
        username: form.value.username,
        role: form.value.role,
        email: form.value.email,
        ...(form.value.password && { password: form.value.password })
      })
    } else {
      await usersApi.create(form.value)
    }
    closeModal()
    loadUsers()
  } catch (error) {
    alert('保存失败: ' + error)
  }
}

const deleteUser = async (user) => {
  if (user.id === currentUserId.value) {
    alert('不能删除自己的账号')
    return
  }

  if (!confirm(`确定要删除用户 "${user.username}" 吗？`)) {
    return
  }

  try {
    await usersApi.delete(user.id)
    loadUsers()
  } catch (error) {
    alert('删除失败: ' + error)
  }
}

onMounted(() => {
  loadUsers()
})
</script>