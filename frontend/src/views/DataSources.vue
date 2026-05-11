<template>
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h2>数据源管理</h2>
      <button class="btn btn-primary" @click="openAddModal">添加数据源</button>
    </div>

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>名称</th>
            <th>类型</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="source in dataSources" :key="source.id">
            <td>{{ source.name }}</td>
            <td><span class="badge badge-primary">{{ source.type }}</span></td>
            <td><span :class="['badge', source.status === 'active' ? 'badge-success' : 'badge-danger']">{{ source.status === 'active' ? '启用' : '停用' }}</span></td>
            <td>{{ formatDate(source.created_at) }}</td>
            <td>
              <button class="btn btn-sm btn-secondary" @click="openEditModal(source)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="deleteSource(source)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="dataSources.length === 0" class="empty-state">
        <div>暂无数据源</div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ isEdit ? '编辑数据源' : '添加数据源' }}</h3>
          <span class="close" @click="closeModal">&times;</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>名称 *</label>
            <input v-model="form.name" type="text" placeholder="数据源名称" />
          </div>
          <div class="form-group">
            <label>类型 *</label>
            <select v-model="form.type">
              <option value="mysql">MySQL</option>
              <option value="api">API</option>
              <option value="postgresql">PostgreSQL</option>
              <option value="mongodb">MongoDB</option>
              <option value="other">其他</option>
            </select>
          </div>
          <div class="form-group">
            <label>主机地址</label>
            <input v-model="form.host" type="text" placeholder="数据库主机地址" />
          </div>
          <div class="form-group">
            <label>端口</label>
            <input v-model="form.port" type="number" placeholder="端口号" />
          </div>
          <div class="form-group">
            <label>数据库名</label>
            <input v-model="form.database_name" type="text" placeholder="数据库名称" />
          </div>
          <div class="form-group">
            <label>用户名</label>
            <input v-model="form.username" type="text" placeholder="用户名" />
          </div>
          <div class="form-group">
            <label>密码</label>
            <input v-model="form.password" type="password" placeholder="密码" />
          </div>
          <div class="form-group">
            <label>API地址</label>
            <input v-model="form.api_url" type="text" placeholder="API接口地址" />
          </div>
          <div class="form-group">
            <label>API密钥</label>
            <input v-model="form.api_key" type="text" placeholder="API密钥" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeModal">取消</button>
          <button class="btn btn-primary" @click="saveSource">{{ isEdit ? '更新' : '添加' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { data } from '../api'

const dataSources = ref([])
const showModal = ref(false)
const isEdit = ref(false)
const form = ref({
  name: '',
  type: 'mysql',
  host: '',
  port: '',
  database_name: '',
  username: '',
  password: '',
  api_url: '',
  api_key: ''
})

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadSources = async () => {
  try {
    dataSources.value = await data.getSources()
  } catch (error) {
    console.error('加载数据源失败:', error)
  }
}

const openAddModal = () => {
  isEdit.value = false
  form.value = {
    name: '',
    type: 'mysql',
    host: '',
    port: '',
    database_name: '',
    username: '',
    password: '',
    api_url: '',
    api_key: ''
  }
  showModal.value = true
}

const openEditModal = (source) => {
  isEdit.value = true
  form.value = {
    id: source.id,
    name: source.name,
    type: source.type,
    host: source.host || '',
    port: source.port || '',
    database_name: source.database_name || '',
    username: source.username || '',
    password: source.password || '',
    api_url: source.api_url || '',
    api_key: source.api_key || ''
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const saveSource = async () => {
  if (!form.value.name) {
    alert('请输入数据源名称')
    return
  }

  try {
    if (isEdit.value) {
      await data.updateSource(form.value.id, {
        ...form.value,
        status: 'active'
      })
    } else {
      await data.createSource(form.value)
    }
    closeModal()
    loadSources()
  } catch (error) {
    alert('保存失败: ' + error)
  }
}

const deleteSource = async (source) => {
  if (!confirm(`确定要删除数据源 "${source.name}" 吗？`)) {
    return
  }

  try {
    await data.deleteSource(source.id)
    loadSources()
  } catch (error) {
    alert('删除失败: ' + error)
  }
}

onMounted(() => {
  loadSources()
})
</script>