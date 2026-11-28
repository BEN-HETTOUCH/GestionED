import api from './axios'

export const authApi = {
  login: (credentials) => api.post('/login', credentials),
  getMe: () => api.get('/me'),
}
