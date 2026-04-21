import http from './http'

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

export const getMenus = () => http.get('/menus')
export const getAdminMenus = () => http.get('/menus/admin/list')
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

export const getMembers = (params) => http.get('/members', { params })
export const createMember = (data) => http.post('/members', data)
export const updateMember = (id, data) => http.put(`/members/${id}`, data)
export const deleteMember = (id) => http.delete(`/members/${id}`)
