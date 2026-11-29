import api from './axios'

export const requestsApi = {
  // Prolongation request
  requestExtension: (grantId, data) =>
    api.post(`/access-grants/${grantId}/extend-request`, data),

  // Deletion request
  getDeletionRequests: () => api.get('/deletion-requests'),
  requestDeletion: (docId, data) =>
    api.post(`/documents/${docId}/delete-request`, data),
}
