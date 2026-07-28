<template>
  <div class="login-page">
    <div class="login-container fade-in-up">
      <div class="login-header">
        <div class="logo-box">
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="32" height="32" rx="8" fill="var(--color-primary)"/>
            <path d="M8 10h16M8 16h12M8 22h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
        </div>
        <h1 class="login-title">FormForge</h1>
        <p class="login-subtitle">Internal Form Builder & Submission Manager</p>
      </div>

      <div class="login-card card" :class="{ shake: isShaking }">
        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <label for="username" class="label">Admin Username</label>
            <input
              id="username"
              v-model="username"
              type="text"
              class="input"
              placeholder="Enter username"
              required
              autocomplete="username"
            />
          </div>

          <div class="form-group">
            <label for="password" class="label">Password</label>
            <input
              id="password"
              v-model="password"
              type="password"
              class="input"
              placeholder="Enter password"
              required
              autocomplete="current-password"
            />
          </div>

          <div v-if="errorMessage" class="error-banner">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{{ errorMessage }}</span>
          </div>

          <button type="submit" class="btn btn-primary w-full btn-lg" :disabled="loading">
            <span v-if="loading" class="spinner"></span>
            <span v-else>Sign In to Dashboard</span>
          </button>
        </form>

        <div class="credentials-hint">
          <p class="hint-title">Default Setup Credentials:</p>
          <code>Username: admin | Password: FormForge@2026</code>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const username = ref('admin')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')
const isShaking = ref(false)

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

async function handleLogin() {
  if (!username.value || !password.value) return
  
  loading.value = true
  errorMessage.value = ''

  try {
    await authStore.login(username.value, password.value)
    const redirectPath = route.query.redirect || '/admin/dashboard'
    router.push(redirectPath)
  } catch (err) {
    errorMessage.value = err.response?.data?.error || 'Failed to authenticate'
    triggerShake()
  } finally {
    loading.value = false
  }
}

function triggerShake() {
  isShaking.value = true
  setTimeout(() => {
    isShaking.value = false
  }, 500)
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: radial-gradient(circle at top center, rgba(220, 38, 38, 0.12), transparent 50%), var(--color-bg-dark);
}

.login-container {
  width: 100%;
  max-width: 420px;
}

.login-header {
  text-align: center;
  margin-bottom: var(--space-6);
}

.logo-box {
  width: 56px;
  height: 56px;
  margin: 0 auto var(--space-3);
}

.logo-box svg {
  width: 100%;
  height: 100%;
}

.login-title {
  font-size: var(--font-size-3xl);
  font-weight: 900;
  letter-spacing: -0.03em;
  color: var(--color-text-dark);
}

.login-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-dark-muted);
  margin-top: var(--space-1);
}

.login-card {
  border: 1px solid var(--color-border-dark-2);
  box-shadow: var(--shadow-lg);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.error-banner {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3);
  background: var(--color-danger-bg);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: var(--radius-md);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.credentials-hint {
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--color-border-dark);
  text-align: center;
}

.hint-title {
  font-size: var(--font-size-xs);
  color: var(--color-text-dark-muted);
  margin-bottom: var(--space-1);
}

code {
  font-family: monospace;
  font-size: 11px;
  background: var(--color-surface-dark-2);
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  color: var(--color-primary-200);
}
</style>
