import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '@/composables/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<{ id: string; name: string; email: string } | null>(null)
  const token = ref<string | null>(localStorage.getItem('motolife_token'))

  const isAuthenticated = computed(() => !!token.value)

  async function login(email: string, password: string) {
    const res = await api.post('/auth/login', { email, password })
    token.value = res.data.token
    user.value = res.data.user
    localStorage.setItem('motolife_token', res.data.token)
  }

  async function register(name: string, email: string, password: string) {
    const res = await api.post('/auth/register', { name, email, password })
    token.value = res.data.token
    user.value = res.data.user
    localStorage.setItem('motolife_token', res.data.token)
  }

  async function fetchMe() {
    if (!token.value) return
    try {
      const res = await api.get('/auth/me')
      user.value = res.data
    } catch {
      logout()
    }
  }

  function logout() {
    user.value = null
    token.value = null
    localStorage.removeItem('motolife_token')
  }

  return { user, token, isAuthenticated, login, register, fetchMe, logout }
})
