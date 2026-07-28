import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('formforge_token') || null)
  const admin = ref(JSON.parse(localStorage.getItem('formforge_admin') || 'null'))

  const isAuthenticated = computed(() => !!token.value)

  /**
   * Login with username and password.
   * Stores JWT token in localStorage on success.
   */
  async function login(username, password) {
    const res = await axios.post('/api/auth/login', { username, password })
    token.value = res.data.token
    admin.value = res.data.admin
    localStorage.setItem('formforge_token', res.data.token)
    localStorage.setItem('formforge_admin', JSON.stringify(res.data.admin))
    // Set default auth header
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`
    return res.data
  }

  /**
   * Logout — clear token and redirect.
   */
  function logout() {
    token.value = null
    admin.value = null
    localStorage.removeItem('formforge_token')
    localStorage.removeItem('formforge_admin')
    delete axios.defaults.headers.common['Authorization']
  }

  /**
   * Initialize auth header from stored token on app load.
   */
  function initAuth() {
    if (token.value) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
    }
  }

  // Initialize on store creation
  initAuth()

  return {
    token,
    admin,
    isAuthenticated,
    login,
    logout,
    initAuth,
  }
})
