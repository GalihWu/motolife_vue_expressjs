<template>
  <div class="login-page">
    <div class="login-header">
      <div class="logo">🏍️</div>
      <h1 class="logo-title">MotoLife</h1>
      <p class="logo-sub">Digital Motorcycle Companion</p>
    </div>

    <div class="login-form">
      <div class="input-group">
        <label class="input-label">Email</label>
        <input
          v-model="email"
          type="email"
          class="input"
          placeholder="galih@email.com"
          @keyup.enter="handleLogin"
        />
      </div>

      <div class="input-group">
        <label class="input-label">Password</label>
        <input
          v-model="password"
          type="password"
          class="input"
          placeholder="••••••••"
          @keyup.enter="handleLogin"
        />
      </div>

      <p v-if="error" class="error-msg">{{ error }}</p>

      <button
        class="btn btn-primary btn-full"
        :disabled="loading"
        @click="handleLogin"
      >
        <span v-if="loading">Masuk...</span>
        <span v-else>Masuk</span>
      </button>

      <div class="demo-box">
        <p class="demo-label">Demo Account</p>
        <p class="demo-cred">galih@motolife.id · demo123</p>
        <button class="btn btn-secondary btn-full" @click="fillDemo">Isi Demo</button>
      </div>

      <p class="register-link">
        Belum punya akun?
        <router-link to="/register">Daftar sekarang</router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  if (!email.value || !password.value) return
  loading.value = true
  error.value = ''
  try {
    await auth.login(email.value, password.value)
    router.push('/')
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Gagal masuk, coba lagi'
  } finally {
    loading.value = false
  }
}

function fillDemo() {
  email.value = 'galih@motolife.id'
  password.value = 'demo123'
}
</script>

<style scoped>
.login-page {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 32px 24px;
  gap: 40px;
}

.login-header {
  text-align: center;
}

.logo {
  font-size: 56px;
  line-height: 1;
  margin-bottom: 12px;
}

.logo-title {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.5px;
  background: linear-gradient(135deg, var(--accent-light), #a78bfa);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.logo-sub {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.error-msg {
  font-size: 13px;
  color: var(--red);
  text-align: center;
  padding: 8px 12px;
  background: rgba(239,68,68,0.1);
  border-radius: var(--radius-xs);
}

.demo-box {
  background: var(--bg-card2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.demo-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.demo-cred {
  font-size: 13px;
  color: var(--text-secondary);
  font-family: monospace;
}

.register-link {
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.register-link a {
  color: var(--accent-light);
  text-decoration: none;
  font-weight: 600;
}
</style>
