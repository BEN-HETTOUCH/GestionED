import api from './axios'

export const validationsApi = {
  getPending: () => api.get('/validations/pending'),
  approve: (id, params) => api.post(`/validations/${id}/approve`, null, { params }),
  reject: (id, data, params) => api.post(`/validations/${id}/reject`, data, { params }),
}
