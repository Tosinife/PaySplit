
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('access_token')

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.detail || data.message || 'Something went wrong. Please try again.'
    )
  }

  return data
}

export async function loginUser(email, password) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })

  if (!data.access_token) {
    throw new Error('Login succeeded but no access token was returned.')
  }

  localStorage.setItem('access_token', data.access_token)

  return data
}

export function logoutUser() {
  localStorage.removeItem('access_token')
}

export const getCurrentUser = () => apiRequest('/auth/me')
export const getWallets = () => apiRequest('/wallets/')
export const getSalaryAccount = () => apiRequest('/salary-accounts/me')
export const getSplitRules = () => apiRequest('/split-rules/')
export const getSplitHistory = () => apiRequest('/splits/history')
