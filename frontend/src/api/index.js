import axios from 'axios'

const instance = axios.create({
  baseURL: '/api',
  timeout: 10000
})

instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

instance.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/'
    }
    return Promise.reject(error.response?.data?.error || '请求失败')
  }
)

export const auth = {
  login: (data) => instance.post('/auth/login', data),
  register: (data) => instance.post('/auth/register', data),
  me: () => instance.get('/auth/me')
}

export const data = {
  getSources: () => instance.get('/data/sources'),
  createSource: (data) => instance.post('/data/sources', data),
  updateSource: (id, data) => instance.put(`/data/sources/${id}`, data),
  deleteSource: (id) => instance.delete(`/data/sources/${id}`),
  getSourceData: (id) => instance.get(`/data/sources/${id}/data`),
  addSourceData: (id, data) => instance.post(`/data/sources/${id}/data`, { data }),
  getDashboard: () => instance.get('/data/dashboard'),
  getLogs: () => instance.get('/data/logs')
}

export const users = {
  getAll: () => instance.get('/users'),
  getById: (id) => instance.get(`/users/${id}`),
  create: (data) => instance.post('/users', data),
  update: (id, data) => instance.put(`/users/${id}`, data),
  delete: (id) => instance.delete(`/users/${id}`),
  getCount: () => instance.get('/users/count')
}

export const external = {
  getAll: () => instance.get('/external'),
  getById: (id) => instance.get(`/external/${id}`),
  create: (data) => instance.post('/external', data),
  update: (id, data) => instance.put(`/external/${id}`, data),
  delete: (id) => instance.delete(`/external/${id}`),
  fetchOne: (id) => instance.post(`/external/${id}/fetch`),
  fetchAll: () => instance.post('/external/fetch-all')
}