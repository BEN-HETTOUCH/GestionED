import api from './axios'

export const auditApi = {
  getAll: () => api.get('/audit'),
}
