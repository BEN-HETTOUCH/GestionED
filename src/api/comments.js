import api from './axios'

export const commentsApi = {
  getAll: (documentId) => api.get(`/documents/${documentId}/comments`),
  create: (documentId, data) => api.post(`/documents/${documentId}/comments`, data),
}
