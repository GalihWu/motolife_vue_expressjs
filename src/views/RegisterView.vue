<template>
  <div class="login-page">
    <div class="login-header">
      <div class="logo">🏍️</div>
      <h1 class="logo-title">Buat Akun</h1>
      <p class="logo-sub">Mulai catat perjalanan motormu</p>
    </div>

    <div class="login-form">
      <div class="input-group">
        <label class="input-label">Nama</label>
        <input v-model="name" type="text" class="input" placeholder="Nama kamu" />
      </div>
      <div class="input-group">
        <label class="input-label">Email</label>
        <input v-model="email" type="email" class="input" placeholder="email@kamu.com" />
      </div>
      <div class="input-group">
        <label class="input-label">Password</label>
        <input v-model="password" type="password" class="input" placeholder="Min. 6 karakter" />
      </div>

      <p v-if="error" class="error-msg">{{ error }}</p>

      <button class="btn btn-primary btn-full" :disabled="loading" @click="handleRegister">
        {{ loading ? 'Mendaftar...' : 'Daftar' }}
      </button>

      <p class="register-link">
        Sudah punya akun? <router-link to="/login">Masuk</router-link>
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
const name = ref('')
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleRegister() {
  loading.value = true
  error.value = ''
  try {
    await auth.register(name.value, email.value, password.value)
    router.push('/')
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Gagal mendaftar'
  } finally {
    loading.value = false
  }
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
.login-header { text-align: center; }
.logo { font-size: 56px; line-height: 1; margin-bottom: 12px; }
.logo-title {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.5px;
  background: linear-gradient(135deg, var(--accent-light), #a78bfa);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.logo-sub { font-size: 13px; color: var(--text-secondary); margin-top: 4px; }
.login-form { display: flex; flex-direction: column; gap: 16px; }
.error-msg {
  font-size: 13px;
  color: var(--red);
  text-align: center;
  padding: 8px 12px;
  background: rgba(239,68,68,0.1);
  border-radius: var(--radius-xs);
}
.register-link { text-align: center; font-size: 13px; color: var(--text-secondary); }
.register-link a { color: var(--accent-light); text-decoration: none; font-weight: 600; }
</style>
