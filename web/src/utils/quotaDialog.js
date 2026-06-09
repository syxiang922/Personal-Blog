import { ElMessageBox } from 'element-plus'

export const CARD_SHOP_URL = 'https://www.kufaka.com/shop/U94VUKO5'

export function isQuotaMessage(message = '') {
  return /额度|积分|429|上限/.test(String(message))
}

export async function showQuotaDialog(message) {
  try {
    await ElMessageBox.confirm(
      message || '您的额度已用完，如需继续使用，请前往店铺购买兑换卡密。',
      '额度不足',
      {
        type: 'warning',
        confirmButtonText: '前往购买卡密',
        cancelButtonText: '稍后再说',
        distinguishCancelAndClose: true,
      }
    )
    window.open(CARD_SHOP_URL, '_blank', 'noopener')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') throw error
  }
}

export async function handleQuotaDialogByMessage(message) {
  if (!isQuotaMessage(message)) return false
  await showQuotaDialog(message)
  return true
}
