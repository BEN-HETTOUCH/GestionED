import api from './axios'

export const documentsApi = {
  getAll: (params) => api.get('/documents', { params }),
  getById: (id) => api.get(`/documents/${id}`),
  create: (data) => api.post('/documents', data),
  createVersion: (id, data) => api.post(`/documents/${id}/versions`, data),
}
