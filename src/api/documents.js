import api from './axios'

export const documentsApi = {
  getAll: (params) => api.get('/documents', { params }),
  getById: (id) => api.get(`/documents/${id}`),
  getHistory: (id) => api.get(`/documents/${id}/history`),
  download: (id) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
  create: (data) => api.post('/documents', data, {
    headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  }),
  update: (id, data) => api.patch(`/documents/${id}`, data),
  delete: (id) => api.delete(`/documents/${id}`),
  createVersion: (id, data) => api.post(`/documents/${id}/versions`, data, {
    headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  }),
  getTrash: () => api.get('/documents/trash'),
  restore: (id) => api.post(`/documents/${id}/restore`),
  permanentDelete: (id) => api.delete(`/documents/${id}/permanent`),
}
