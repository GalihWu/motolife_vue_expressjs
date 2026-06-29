import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/composables/api'

export const useDashboardStore = defineStore('dashboard', () => {
  const data = ref<any>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetch() {
    loading.value = true
    error.value = null
    try {
      const res = await api.get('/dashboard')
      data.value = res.data
    } catch (e: any) {
      error.value = e.response?.data?.error || 'Gagal memuat dashboard'
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, fetch }
})

export const useMotorcycleStore = defineStore('motorcycle', () => {
  const motorcycles = ref<any[]>([])
  const current = ref<any>(null)
  const loading = ref(false)

  async function fetchAll() {
    loading.value = true
    const res = await api.get('/motorcycles')
    motorcycles.value = res.data
    loading.value = false
  }

  async function fetchOne(id: string) {
    loading.value = true
    const res = await api.get(`/motorcycles/${id}`)
    current.value = res.data
    loading.value = false
    return res.data
  }

  async function create(data: any) {
    const res = await api.post('/motorcycles', data)
    motorcycles.value.push(res.data)
    return res.data
  }

  async function update(id: string, data: any) {
    const res = await api.patch(`/motorcycles/${id}`, data)
    const idx = motorcycles.value.findIndex(m => m.id === id)
    if (idx !== -1) motorcycles.value[idx] = res.data
    return res.data
  }

  async function remove(id: string) {
    await api.delete(`/motorcycles/${id}`)
    motorcycles.value = motorcycles.value.filter(m => m.id !== id)
  }

  return { motorcycles, current, loading, fetchAll, fetchOne, create, update, remove }
})
