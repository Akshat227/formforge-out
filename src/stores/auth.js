import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('formforge_token') || null)
  const admin = ref(JSON.parse(localStorage.getItem('formforge_admin') || 'null'))

  const isAuthenticated = computed(() => !!admin.value)

  /**
   * Login with username and password.
   * Stores JWT token in localStorage on success.
   */
  async function login(username, password) {
    // server expects { email, password } and sets an HttpOnly cookie on success
    const res = await axios.post('/api/auth/login', { email: username, password })
    if (!res.data || !res.data.ok) throw new Error('Invalid email or password')
    // fetch current user info (cookie-based session)
    const me = await axios.get('/api/auth/me')
    admin.value = me.data.email ? { email: me.data.email } : null
    localStorage.setItem('formforge_admin', JSON.stringify(admin.value))
    // clear any stored token
    token.value = null
    localStorage.removeItem('formforge_token')
    return { ok: true, admin: admin.value }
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
  async function initAuth() {
    try {
      const me = await axios.get('/api/auth/me')
      admin.value = me.data.email ? { email: me.data.email } : null
      localStorage.setItem('formforge_admin', JSON.stringify(admin.value))
    } catch (e) {
      admin.value = null
      localStorage.removeItem('formforge_admin')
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
