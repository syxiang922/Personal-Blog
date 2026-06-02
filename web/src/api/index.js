import http from './http'

export const getDashboardStats = () => http.get('/dashboard/stats')

export const getArticles = (params) => http.get('/articles', { params })
export const getArticle = (id) => http.get(`/articles/${id}`)
export const getAdminArticles = (params) => http.get('/articles/admin/list', { params })
export const createArticle = (data) => http.post('/articles', data)
export const updateArticle = (id, data) => http.put(`/articles/${id}`, data)
export const deleteArticle = (id) => http.delete(`/articles/${id}`)

export const getApis = (params) => http.get('/apis', { params })
export const getApiDetail = (id) => http.get(`/apis/detail/${id}`)
export const getAdminApis = (params) => http.get('/apis/admin/list', { params })
export const createApi = (data) => http.post('/apis', data)
export const updateApi = (id, data) => http.put(`/apis/${id}`, data)
export const deleteApi = (id) => http.delete(`/apis/${id}`)
export const toggleApiActive = (id) => http.put(`/apis/toggle-active/${id}`)
export const toggleApiPublish = (id) => http.put(`/apis/toggle-publish/${id}`)

export const getComments = (params) => http.get('/comments', { params })
export const createComment = (data) => http.post('/comments', data)
export const replyComment = (id, data) => http.post(`/comments/reply/${id}`, data)
export const deleteComment = (id) => http.delete(`/comments/${id}`)
export const getAdminComments = (params) => http.get('/comments/admin/list', { params })

export const getMenus = (params) => http.get('/menus', { params })
export const getAdminMenus = (params) => http.get('/menus/admin/list', { params })
export const getAdminNavMenus = () => http.get('/menus/admin/nav')
export const createMenu = (data) => http.post('/menus', data)
export const updateMenu = (id, data) => http.put(`/menus/${id}`, data)
export const deleteMenu = (id) => http.delete(`/menus/${id}`)

export const getSiteConfig = (key) => http.get(`/config/${key}`)
export const getAllConfig = () => http.get('/config')
export const setSiteConfig = (data) => http.post('/config', data)

export const login = (data) => http.post('/auth/login', data)
export const register = (data) => http.post('/auth/register', data)
export const getProfile = () => http.get('/auth/profile')

export const getLogs = (params) => http.get('/logs', { params })
export const getLogStats = () => http.get('/logs/stats')
export const getLogsByType = (type, params) => http.get(`/logs/${type}`, { params })

export const getMembers = (params) => http.get('/members', { params })
export const createMember = (data) => http.post('/members', data)
export const updateMember = (id, data) => http.put(`/members/${id}`, data)
export const deleteMember = (id) => http.delete(`/members/${id}`)

export const getRoles = () => http.get('/roles')
export const getRole = (id) => http.get(`/roles/${id}`)
export const createRole = (data) => http.post('/roles', data)
export const updateRole = (id, data) => http.put(`/roles/${id}`, data)
export const deleteRole = (id) => http.delete(`/roles/${id}`)

export const getAccounts = (params) => http.get('/accounts', { params })
export const getAccount = (id) => http.get(`/accounts/${id}`)
export const createAccount = (data) => http.post('/accounts', data)
export const updateAccount = (id, data) => http.put(`/accounts/${id}`, data)
export const deleteAccount = (id) => http.delete(`/accounts/${id}`)
export const resetPassword = (id) => http.put(`/accounts/reset-password/${id}`)

export const calculateBazi = (data) => http.post('/xuanxue/bazi/calculate', data)
export const getBaziHistory = (params) => http.get('/xuanxue/bazi/history', { params })
export const getBaziHistoryDetail = (id) => http.get(`/xuanxue/bazi/history/${id}`)
export const deleteBaziHistory = (id) => http.delete(`/xuanxue/bazi/history/${id}`)

export const calculateZiwei = (data) => http.post('/xuanxue/ziwei/calculate', data)

export const getAiModels = () => http.get('/ai/models')
export const createAiModel = (data) => http.post('/ai/models', data)
export const updateAiModel = (id, data) => http.put(`/ai/models/${id}`, data)
export const deleteAiModel = (id) => http.delete(`/ai/models/${id}`)
export const cloneAiModel = (id, data) => http.post(`/ai/models/${id}/clone`, data)
export const testAiModel = (id) => http.post(`/ai/models/${id}/test`)

export const getAiApiKeys = () => http.get('/ai/keys')
export const createAiApiKey = (data) => http.post('/ai/keys', data)
export const updateAiApiKey = (id, data) => http.put(`/ai/keys/${id}`, data)
export const deleteAiApiKey = (id) => http.delete(`/ai/keys/${id}`)
