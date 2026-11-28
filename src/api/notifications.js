import api from './axios'

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markAsRead: (data) => api.post('/notifications/read', data || {}),
}
