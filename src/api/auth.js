import { apiRequest } from './client'

export function registerUser(payload) {
  return apiRequest('/api/register', {
    method: 'POST',
    anonymous: true,
    json: payload,
  })
}

export function loginUser(payload) {
  return apiRequest('/api/login_check', {
    method: 'POST',
    anonymous: true,
    json: payload,
  })
}

export function refreshAuthToken(refreshToken) {
  return apiRequest('/api/token/refresh', {
    method: 'POST',
    anonymous: true,
    json: { refreshToken },
    skipAuthRefresh: true,
  })
}

export function loginWithGoogle(idToken) {
  return apiRequest('/api/auth/google', {
    method: 'POST',
    anonymous: true,
    json: { idToken },
  })
}

export function fetchCurrentUser(token) {
  return apiRequest('/api/me', {
    token,
  })
}

export function updateCurrentUser(token, payload) {
  return apiRequest('/api/me', {
    method: 'PATCH',
    token,
    json: payload,
  })
}
