import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const routes = [
  {
    path: '/',
    redirect: '/admin/login',
  },
  {
    path: '/admin/login',
    name: 'AdminLogin',
    component: () => import('../views/AdminLogin.vue'),
    meta: { requiresAuth: false, title: 'Admin Login — FormForge' },
  },
  {
    path: '/admin/dashboard',
    name: 'AdminDashboard',
    component: () => import('../views/AdminDashboard.vue'),
    meta: { requiresAuth: true, title: 'Dashboard — FormForge' },
  },
  {
    path: '/admin/forms/:id',
    name: 'FormDetail',
    component: () => import('../views/FormDetail.vue'),
    meta: { requiresAuth: true, title: 'Form Details — FormForge' },
  },
  {
    path: '/form/:id',
    name: 'PublicForm',
    component: () => import('../views/PublicForm.vue'),
    meta: { requiresAuth: false, isPublic: true, title: 'FormForge' },
  },
  {
    path: '/form/:id/success',
    name: 'SubmissionSuccess',
    component: () => import('../views/SubmissionSuccess.vue'),
    meta: { requiresAuth: false, isPublic: true, title: 'Submitted — FormForge' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/admin/login',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Navigation guard — protect admin routes
router.beforeEach((to, from, next) => {
  document.title = to.meta.title || 'FormForge'

  if (to.meta.requiresAuth) {
    const authStore = useAuthStore()
    if (!authStore.isAuthenticated) {
      next({ name: 'AdminLogin', query: { redirect: to.fullPath } })
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
