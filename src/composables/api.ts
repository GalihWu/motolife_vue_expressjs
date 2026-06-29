import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
})

// Attach auth token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('motolife_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('motolife_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)
