<template>
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h2>外部数据管理</h2>
      <div>
        <button class="btn btn-secondary" style="margin-right: 10px;" @click="fetchAll" :disabled="loading">
          批量获取
        </button>
        <button class="btn btn-primary" @click="openAddModal">添加外部数据</button>
      </div>
    </div>

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>名称</th>
            <th>数据类型</th>
            <th>数据源URL</th>
            <th>最后获取时间</th>
            <th>创建者</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in externalData" :key="item.id">
            <td>{{ item.name }}</td>
            <td><span class="badge badge-primary">{{ item.data_type }}</span></td>
            <td>
              <span v-if="item.source_url" style="color: #3498db; word-break: break-all;">{{ item.source_url }}</span>
              <span v-else style="color: #999;">无</span>
            </td>
            <td>{{ item.last_fetch ? formatDate(item.last_fetch) : '从未获取' }}</td>
            <td>{{ item.created_by_name || '-' }}</td>
            <td>
              <button class="btn btn-sm btn-secondary" @click="fetchOne(item)" :disabled="!item.source_url">
                获取
              </button>
              <button class="btn btn-sm btn-secondary" @click="viewContent(item)">查看</button>
              <button class="btn btn-sm btn-secondary" @click="openEditModal(item)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="deleteItem(item)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="externalData.length === 0" class="empty-state">
        <div>暂无外部数据</div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ isEdit ? '编辑外部数据' : '添加外部数据' }}</h3>
          <span class="close" @click="closeModal">&times;</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>名称 *</label>
            <input v-model="form.name" type="text" placeholder="数据名称" />
          </div>
          <div class="form-group">
            <label>数据类型 *</label>
            <select v-model="form.data_type">
              <option value="json">JSON</option>
              <option value="xml">XML</option>
              <option value="csv">CSV</option>
              <option value="html">HTML</option>
              <option value="text">纯文本</option>
              <option value="api">API响应</option>
            </select>
          </div>
          <div class="form-group">
            <label>数据源URL</label>
            <input v-model="form.source_url" type="text" placeholder="https://api.example.com/data" />
          </div>
          <div class="form-group">
            <label>初始内容</label>
            <textarea v-model="form.content" rows="5" placeholder="手动输入的初始数据（JSON格式）"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeModal">取消</button>
          <button class="btn btn-primary" @click="saveItem">{{ isEdit ? '更新' : '添加' }}</button>
        </div>
      </div>
    </div>

    <div v-if="showContentModal" class="modal-overlay" @click.self="closeContentModal">
      <div class="modal-content" style="max-width: 800px;">
        <div class="modal-header">
          <h3>{{ currentItem?.name }} - 数据内容</h3>
          <span class="close" @click="closeContentModal">&times;</span>
        </div>
        <div class="modal-body">
          <pre v-if="currentItem?.content" style="background: #f5f7fa; padding: 15px; border-radius: 4px; max-height: 500px; overflow-y: auto; white-space: pre-wrap; word-break: break-all;">{{ formatContent(currentItem.content) }}</pre>
          <div v-else class="empty-state">
            <div>暂无数据内容</div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeContentModal">关闭</button>
          <button v-if="currentItem?.source_url" class="btn btn-primary" @click="fetchOne(currentItem); closeContentModal();">刷新数据</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { external } from '../api'

const externalData = ref([])
const showModal = ref(false)
const showContentModal = ref(false)
const isEdit = ref(false)
const loading = ref(false)
const currentItem = ref(null)
const form = ref({
  name: '',
  source_url: '',
  data_type: 'json',
  content: ''
})

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const formatContent = (content) => {
  try {
    const parsed = JSON.parse(content)
    return JSON.stringify(parsed, null, 2)
  } catch {
    return content
  }
}

const loadData = async () => {
  try {
    loading.value = true
    externalData.value = await external.getAll()
  } catch (error) {
    console.error('加载外部数据失败:', error)
    alert('加载失败: ' + error)
  } finally {
    loading.value = false
  }
}

const openAddModal = () => {
  isEdit.value = false
  form.value = {
    name: '',
    source_url: '',
    data_type: 'json',
    content: ''
  }
  showModal.value = true
}

const openEditModal = (item) => {
  isEdit.value = true
  form.value = {
    id: item.id,
    name: item.name,
    source_url: item.source_url || '',
    data_type: item.data_type,
    content: item.content || ''
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const viewContent = (item) => {
  currentItem.value = item
  showContentModal.value = true
}

const closeContentModal = () => {
  showContentModal.value = false
  currentItem.value = null
}

const saveItem = async () => {
  if (!form.value.name || !form.value.data_type) {
    alert('请填写名称和数据类型')
    return
  }

  try {
    if (isEdit.value) {
      await external.update(form.value.id, form.value)
    } else {
      await external.create(form.value)
    }
    closeModal()
    loadData()
  } catch (error) {
    alert('保存失败: ' + error)
  }
}

const deleteItem = async (item) => {
  if (!confirm(`确定要删除 "${item.name}" 吗？`)) {
    return
  }

  try {
    await external.delete(item.id)
    loadData()
  } catch (error) {
    alert('删除失败: ' + error)
  }
}

const fetchOne = async (item) => {
  if (!item.source_url) {
    alert('该数据源未配置URL')
    return
  }

  try {
    loading.value = true
    const result = await external.fetchOne(item.id)
    if (result.success) {
      alert('数据获取成功！')
    } else {
      alert('获取失败: ' + result.error)
    }
    loadData()
  } catch (error) {
    alert('获取失败: ' + error)
  } finally {
    loading.value = false
  }
}

const fetchAll = async () => {
  try {
    loading.value = true
    const result = await external.fetchAll()
    alert(`批量获取完成：成功 ${result.success}/${result.total}`)
    loadData()
  } catch (error) {
    alert('批量获取失败: ' + error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>
