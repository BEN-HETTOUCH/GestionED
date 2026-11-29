import api from './axios'

export const profileApi = {
  updateInfo: (data) => api.put('/profile', data),
  changePassword: (data) => api.put('/profile/password', data),
  getSessions: () => api.get('/profile/sessions'),
  revokeSession: (id) => api.delete(`/profile/sessions/${id}`),
  revokeAllSessions: () => api.delete('/profile/sessions'),
}
