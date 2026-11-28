/**
 * Isolated token storage utility.
 * Rule from GEMINI.md: Do not store sensitive data in localStorage beyond the token.
 */
const TOKEN_KEY = 'ged_auth_token'

export const authStorage = {
  getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },

  setToken(token) {
    try {
      if (token) {
        localStorage.setItem(TOKEN_KEY, token)
      } else {
        localStorage.removeItem(TOKEN_KEY)
      }
    } catch {
      // Storage access fail-safe
    }
  },

  clearToken() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      // Storage access fail-safe
    }
  },
}
