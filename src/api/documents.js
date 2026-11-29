import api from './axios'

export const documentsApi = {
  getAll: (params) => api.get('/documents', { params }),
  getById: (id) => api.get(`/documents/${id}`),
  create: (data) => api.post('/documents', data),
  update: (id, data) => api.patch(`/documents/${id}`, data),
  delete: (id) => api.delete(`/documents/${id}`),
  createVersion: (id, data) => api.post(`/documents/${id}/versions`, data),
  getTrash: () => api.get('/documents/trash'),
  restore: (id) => api.post(`/documents/${id}/restore`),
  permanentDelete: (id) => api.delete(`/documents/${id}/permanent`),
}
