const MOBILE_VIEWPORT_WIDTH = 768

export function normalizeAdminPermissions(permissions = []) {
  const normalized = new Set(permissions)
  if (normalized.has('card_key')) {
    normalized.add('card_key_unused')
    normalized.add('card_key_used')
  }
  return Array.from(normalized)
}

export function isMobileAdminViewport() {
  if (typeof window === 'undefined') return false
  return window.innerWidth <= MOBILE_VIEWPORT_WIDTH
}

export function getPreferredAdminPath(adminChildren, permissions = [], options = {}) {
  const normalizedPermissions = normalizeAdminPermissions(permissions)
  const { preferMobileBazi = false } = options

  if (preferMobileBazi && normalizedPermissions.includes('bazi')) {
    return '/admin/bazi'
  }

  const allowed = adminChildren.find(route => {
    const permission = route.meta?.permission
    return !permission || normalizedPermissions.includes(permission)
  })

  if (!allowed) return '/'
  return allowed.path ? `/admin/${allowed.path}` : '/admin'
}
