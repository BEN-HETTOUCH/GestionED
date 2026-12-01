/**
 * Base Axios instance for GED frontend.
 * - baseURL from VITE_API_URL
 * - Request interceptor: injects Authorization Bearer token from authStorage
 * - Response interceptor:
 *   - 401 -> clears token, dispatches custom event / redirects to /login
 *   - 403 -> shows Sonner toast "Vous n'avez pas les droits"
 */
import axios from 'axios'
import { toast } from 'sonner'
import { authStorage } from '@/utils/authStorage'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = authStorage.getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor
api.interceptors.response.use(
  (response) => response.data, // Extracts { data, message, errors } directly
  (error) => {
    const status = error.response?.status
    const message = error.response?.data?.message

    if (status === 401) {
      authStorage.clearToken()
      // Dispatches custom event to notify AuthContext without circular import
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    } else if (status === 403) {
      toast.error("Vous n'avez pas les droits", {
        description: message || "Cette action ne vous est pas autorisée.",
      })
    }

    return Promise.reject(error.response?.data || error)
  }
)

export default api
