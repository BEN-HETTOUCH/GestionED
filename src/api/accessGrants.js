import api from './axios'

export const accessGrantsApi = {
  getAll: () => api.get('/access-grants'),
  create: (data) => api.post('/access-grants', data),
  update: (id, data) => api.put(`/access-grants/${id}`, data),
  delete: (id) => api.delete(`/access-grants/${id}`),
}
