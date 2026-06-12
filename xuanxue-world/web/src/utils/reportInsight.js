const INSIGHT_STORAGE_KEY = 'workbench-report-insights'
const SHARE_STORAGE_KEY = 'workbench-report-shares'
const RECEIVED_STORAGE_KEY = 'workbench-received-shares'

const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
  } catch {
    return fallback
  }
}

const writeJSON = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value))
}

export const getStoredInsights = () => readJSON(INSIGHT_STORAGE_KEY, {})
export const getStoredShares = () => readJSON(SHARE_STORAGE_KEY, {})
export const getStoredReceivedShares = () => readJSON(RECEIVED_STORAGE_KEY, {})

const buildInsightSections = report => {
  const typeName = report.typeLabel || '命理'
  const baseName = report.name || '这份档案'
  const genderText = report.gender || '当事人'

  return [
    {
      title: '命盘总览',
      content: `${baseName}的这份${typeName}解析会先从整体格局出发，观察先天气质、行事节奏与命盘里的强弱分布。当前结果更适合先把握“你是怎样的人”，再顺势理解“你会走向怎样的阶段”。`,
    },
    {
      title: '性格与核心动力',
      content: `从这份${typeName}记录来看，${genderText}更适合在有明确目标和节奏感的环境里展开能力。命盘呈现出的重点不是情绪化冲锋，而是先判断、再推进，因此越是需要长期积累和持续迭代的事情，越能显出优势。`,
    },
    {
      title: '阶段运势与现实建议',
      content: `这份结果提示你在后续一段时间里，适合把重心放在“稳住主线、减少分散、保留弹性”上。无论是关系、工作还是个人学习，都更适合先确认主目标，再围绕它做资源分配，而不是同时追逐太多可能性。`,
    },
  ]
}

export const buildInsightFromReport = (report, owner) => {
  const id = `insight-${report.type}-${report.id || report.key}`.replace(/[^a-zA-Z0-9-_]/g, '')
  const createdAt = report.createdAt || new Date().toISOString()

  return {
    id,
    sourceKey: report.key,
    ownerId: owner?.id || null,
    ownerName: owner?.nickname || owner?.username || '匿名用户',
    type: report.type,
    typeLabel: report.typeLabel,
    title: report.title,
    subjectName: report.name || '未命名档案',
    gender: report.gender || '未知',
    birthDate: report.birthDate || '--',
    birthHour: report.birthHour || '未知时',
    createdAt,
    note: report.note || '',
    summary: `${report.typeLabel}解析已生成，可继续查看完整命理说明与分享链接。`,
    sections: buildInsightSections(report),
  }
}

export const ensureInsight = (report, owner) => {
  const insight = buildInsightFromReport(report, owner)
  const insightMap = getStoredInsights()
  insightMap[insight.id] = {
    ...(insightMap[insight.id] || {}),
    ...insight,
  }
  writeJSON(INSIGHT_STORAGE_KEY, insightMap)
  return insightMap[insight.id]
}

export const getInsightById = id => {
  const insightMap = getStoredInsights()
  return insightMap[id] || null
}

export const ensureShareRecord = (insight, origin) => {
  const shareId = `share-${insight.id}`
  const shareMap = getStoredShares()
  shareMap[shareId] = {
    ...(shareMap[shareId] || {}),
    id: shareId,
    insightId: insight.id,
    ownerId: insight.ownerId,
    ownerName: insight.ownerName,
    title: insight.title,
    typeLabel: insight.typeLabel,
    subjectName: insight.subjectName,
    createdAt: shareMap[shareId]?.createdAt || new Date().toISOString(),
    url: `${origin}/report-insight/${insight.id}?share=${shareId}`,
  }
  writeJSON(SHARE_STORAGE_KEY, shareMap)
  return shareMap[shareId]
}

export const listMyShares = ownerId => {
  const shareMap = getStoredShares()
  return Object.values(shareMap)
    .filter(item => String(item.ownerId || '') === String(ownerId || ''))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
}

export const markShareReceived = (shareId, userId) => {
  if (!shareId || !userId) return
  const receivedMap = getStoredReceivedShares()
  const current = receivedMap[userId] || []
  if (!current.includes(shareId)) {
    receivedMap[userId] = [shareId, ...current]
    writeJSON(RECEIVED_STORAGE_KEY, receivedMap)
  }
}

export const listReceivedShares = userId => {
  const shareMap = getStoredShares()
  const receivedMap = getStoredReceivedShares()
  const ids = receivedMap[userId] || []
  return ids
    .map(id => shareMap[id])
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
}
