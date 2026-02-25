import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// ─── Accounts ───
export const getAccounts = () => api.get('/accounts').then(r => r.data)
export const createAccount = (data) => api.post('/accounts', data).then(r => r.data)
export const updateAccount = (id, data) => api.put(`/accounts/${id}`, data).then(r => r.data)
export const deleteAccount = (id) => api.delete(`/accounts/${id}`)

// ─── Asset Categories ───
export const getCategories = () => api.get('/categories').then(r => r.data)
export const createCategory = (data) => api.post('/categories', data).then(r => r.data)
export const updateCategory = (id, data) => api.put(`/categories/${id}`, data).then(r => r.data)
export const deleteCategory = (id) => api.delete(`/categories/${id}`)

// ─── Ledger ───
export const getLedger = (params) => api.get('/ledger', { params }).then(r => r.data)
export const getLedgerDates = () => api.get('/ledger/dates').then(r => r.data)
export const getLedgerSummary = (update_date) => api.get('/ledger/summary', { params: { update_date } }).then(r => r.data)
export const createLedgerEntry = (data) => api.post('/ledger', data).then(r => r.data)
export const batchCreateLedger = (data) => api.post('/ledger/batch', data).then(r => r.data)
export const updateLedgerEntry = (id, data) => api.put(`/ledger/${id}`, data).then(r => r.data)
export const deleteLedgerEntry = (id) => api.delete(`/ledger/${id}`)

// ─── Export ───
export const exportLedgerCSV = (update_date) => {
  const params = update_date ? `?update_date=${update_date}` : ''
  window.open(`/api/export/ledger/csv${params}`, '_blank')
}
export const exportLedgerExcel = (update_date) => {
  const params = update_date ? `?update_date=${update_date}` : ''
  window.open(`/api/export/ledger/excel${params}`, '_blank')
}
export const exportAccountsCSV = () => window.open('/api/export/accounts/csv', '_blank')
export const exportCategoriesCSV = () => window.open('/api/export/categories/csv', '_blank')

export default api
