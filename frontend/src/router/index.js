import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'
import DataSources from '../views/DataSources.vue'
import Users from '../views/Users.vue'
import Logs from '../views/Logs.vue'
import ExternalData from '../views/ExternalData.vue'

const routes = [
  {
    path: '/',
    name: 'Login',
    component: Login
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard
  },
  {
    path: '/data-sources',
    name: 'DataSources',
    component: DataSources
  },
  {
    path: '/users',
    name: 'Users',
    component: Users
  },
  {
    path: '/logs',
    name: 'Logs',
    component: Logs
  },
  {
    path: '/external-data',
    name: 'ExternalData',
    component: ExternalData
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.path !== '/' && !token) {
    next('/')
  } else if (to.path === '/' && token) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router