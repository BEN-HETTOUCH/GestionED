import api from './axios'

export const foldersApi = {
  getAll: () => api.get('/folders'),
}
