
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function saveSession(data) {
  if (data.access_token) {
    localStorage.setItem('access_token', data.access_token)
  }

  if (data.refresh_token) {
    localStorage.setItem('refresh_token', data.refresh_token)
  }
}

export function logoutUser() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
}

async function refreshSession() {
  const refreshToken = localStorage.getItem('refresh_token')

  if (!refreshToken) {
    logoutUser()
    throw new Error('Session expired. Please log in again.')
  }

  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok || !data.access_token || !data.refresh_token) {
    logoutUser()
    throw new Error('Session expired. Please log in again.')
  }

  saveSession(data)
  return data.access_token
}

export async function apiRequest(endpoint, options = {}, retry = true) {
  const token = localStorage.getItem('access_token')

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (response.status === 401 && retry) {
    const newToken = await refreshSession()

    return apiRequest(
      endpoint,
      {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${newToken}`,
        },
      },
      false
    )
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.detail || data.message || 'Something went wrong. Please try again.'
    )
  }

  return data
}

export const getCurrentUser = () => apiRequest('/auth/me')

export async function loginUser(email, password) {
  const data = await apiRequest(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    false
  )

  if (!data.access_token || !data.refresh_token) {
    throw new Error('Login did not return a complete session.')
  }

  saveSession(data)

  try {
    const user = await getCurrentUser()

    if (!user.role) {
      throw new Error('Your account role could not be verified.')
    }

    return { ...data, user }
  } catch (error) {
    logoutUser()
    throw error
  }
}



export async function registerUser(registrationData) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(registrationData),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.detail || data.message || 'Registration failed. Please try again.'
    )
  }

  return data
}



export const verifyEmail = (email, token) =>
  apiRequest('/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email, token }),
  }, false)

export const resendVerificationCode = (email) =>
  apiRequest('/auth/resend-code', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }, false)


export const getWallets = () => apiRequest('/wallets/')
export const getSalaryAccount = () => apiRequest('/salary-accounts/me')
export const getSplitRules = () => apiRequest('/split-rules/')
export const getSplitHistory = () => apiRequest('/splits/history')

export const createWallet = (walletData) =>
  apiRequest('/wallets/', {
    method: 'POST',
    body: JSON.stringify(walletData),
  })

export const updateWallet = (walletId, walletData) =>
  apiRequest(`/wallets/${walletId}`, {
    method: 'PATCH',
    body: JSON.stringify(walletData),
  })

export const deleteWallet = (walletId) =>
  apiRequest(`/wallets/${walletId}`, {
    method: 'DELETE',
  })

export const getBeneficiaries = () =>
  apiRequest('/beneficiaries/')

export const createBeneficiary = (beneficiaryData) =>
  apiRequest('/beneficiaries/', {
    method: 'POST',
    body: JSON.stringify(beneficiaryData),
  })

export const updateBeneficiary = (beneficiaryId, beneficiaryData) =>
  apiRequest(`/beneficiaries/${beneficiaryId}`, {
    method: 'PATCH',
    body: JSON.stringify(beneficiaryData),
  })

export const deleteBeneficiary = (beneficiaryId) =>
  apiRequest(`/beneficiaries/${beneficiaryId}`, {
    method: 'DELETE',
  })



export const getKYCStatus = () =>
  apiRequest('/kyc/status')

export const startKYC = (verificationData) =>
  apiRequest('/kyc/start', {
    method: 'POST',
    body: JSON.stringify(verificationData),
  })
