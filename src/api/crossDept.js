import api from './axios'

export const crossDeptApi = {
  getAll: () => api.get('/cross-dept-requests'),
  create: (data) => api.post('/cross-dept-requests', data),
  decide: (id, data) => api.post(`/cross-dept-requests/${id}/decide`, data),
}
