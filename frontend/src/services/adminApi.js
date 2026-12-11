
import { apiRequest } from './api'

export const getAdminDashboard = () =>
  apiRequest('/admin/dashboard')

export const getAdminUsers = (search = '') => {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : ''

  return apiRequest(`/admin/users${query}`)
}

export const getAdminUserDetails = (userId) =>
  apiRequest(`/admin/users/${userId}`)

export const getAdminSplitRuns = (limit = 10) =>
  apiRequest(`/admin/split-runs?limit=${limit}`)

export const getAdminSalaryPayments = (limit = 10) =>
  apiRequest(`/admin/salary-payments?limit=${limit}`)

export const createDemoSalaryPayment = (paymentData) =>
  apiRequest('/admin/demo-salary-payments', {
    method: 'POST',
    body: JSON.stringify(paymentData),
  })
