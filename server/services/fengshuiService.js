const db = require('../models');
const { log } = require('./logService');
const { callMultimodalChat } = require('./multimodalAiService');
const { assertQuota, recordUsage } = require('./xuanxueQuotaService');
const fs = require('fs');
const path = require('path');

function parseAiSession(value) {
  if (!value) return null;
  try { return JSON.parse(value); } catch { return null; }
}

function normalizeAiSession(session) {
  if (!session || typeof session !== 'object') return null;
  return {
    displayMessages: Array.isArray(session.displayMessages)
      ? session.displayMessages
        .filter(item => item && typeof item === 'object' && (item.role === 'user' || item.role === 'assistant'))
        .map(item => ({ role: item.role, content: typeof item.content === 'string' ? item.content : '' }))
        .slice(0, 100)
      : [],
  };
}

/**
 * 上传户型图并分析
 */
exports.analyzeFengshui = async (req, res) => {
  try {
    await assertQuota(req.user, 'chart');
    const { imageUrl, prompt = '请分析这个户型图的风水布局', style = 'plain' } = req.body;
    if (!imageUrl) return res.json({ code: 400, msg: '请上传户型图' });

    // 调用多模态 AI
    const result = await callMultimodalChat({
      contextType: 'fengshui_analysis',
      imageUrl,
      prompt,
      style,
    });

    // 尝试解析 AI 返回的 JSON
    let analysis = null;
    try {
      const jsonMatch = result.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) analysis = JSON.parse(jsonMatch[0]);
    } catch {}

    // 保存历史
    let historyId = null;
    try {
      const overview = analysis?.overview || {};
      const history = await db.FengshuiHistory.create({
        user_id: req.user.id,
        image_url: imageUrl,
        orientation: overview.orientation || '',
        structure: overview.structure || '',
        score: overview.score || 0,
        analysis: result.content,
      });
      historyId = history.id;
    } catch (saveErr) {
      console.error('风水历史保存失败:', saveErr.message);
    }

    await recordUsage(req, 'chart', '风水堪舆分析');
    await log('xuanxue', '风水堪舆分析', { req });

    res.json({
      code: 200,
      data: {
        historyId,
        content: result.content,
        analysis,
        usage: result.usage,
      },
    });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: '分析失败: ' + e.message });
  }
};

/**
 * 风水追问
 */
exports.fengshuiFollowup = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, style = 'plain' } = req.body;
    if (!message) return res.json({ code: 400, msg: '请输入问题' });

    const history = await db.FengshuiHistory.findOne({
      where: { id, user_id: req.user.id, deleted_at: null },
    });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });

    const session = parseAiSession(history.ai_session) || { displayMessages: [] };
    const chatHistory = session.displayMessages || [];

    // 调用 AI（不带图片，纯文本追问）
    const result = await callMultimodalChat({
      contextType: 'fengshui_analysis',
      imageUrl: null,
      prompt: message,
      history: chatHistory,
      style,
    });

    // 更新会话
    chatHistory.push({ role: 'user', content: message });
    chatHistory.push({ role: 'assistant', content: result.content });
    session.displayMessages = chatHistory;
    await history.update({ ai_session: JSON.stringify(session) });

    res.json({ code: 200, data: { content: result.content } });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: '追问失败: ' + e.message });
  }
};

/**
 * 风水历史列表
 */
exports.getFengshuiHistory = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const where = { deleted_at: null };
    if (req.user) where.user_id = req.user.id;
    const { count, rows } = await db.FengshuiHistory.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      offset: (parseInt(page) - 1) * parseInt(pageSize),
      limit: parseInt(pageSize),
    });
    const list = rows.map(r => {
      const session = parseAiSession(r.ai_session);
      const msgCount = session?.displayMessages?.length || 0;
      return {
        id: r.id,
        imageUrl: r.image_url,
        orientation: r.orientation,
        structure: r.structure,
        score: r.score,
        messageCount: msgCount,
        createdAt: r.created_at,
      };
    });
    res.json({ code: 200, data: { list, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};

/**
 * 风水历史详情
 */
exports.getFengshuiHistoryDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.FengshuiHistory.findOne({
      where: { id, user_id: req.user.id, deleted_at: null },
    });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    res.json({
      code: 200,
      data: {
        id: history.id,
        imageUrl: history.image_url,
        orientation: history.orientation,
        structure: history.structure,
        score: history.score,
        analysis: history.analysis,
        aiSession: parseAiSession(history.ai_session),
        createdAt: history.created_at,
      },
    });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};

/**
 * 删除风水历史
 */
exports.deleteFengshuiHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.FengshuiHistory.findOne({
      where: { id, user_id: req.user.id, deleted_at: null },
    });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    await history.update({ deleted_at: new Date() });
    await log('xuanxue', `删除风水记录ID:${id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};

/**
 * 上传户型图
 */
exports.uploadFengshuiImage = async (req, res) => {
  try {
    if (!req.file) return res.json({ code: 400, msg: '请选择文件' });
    const imageUrl = `/uploads/fengshui/${req.file.filename}`;
    res.json({ code: 200, data: { url: imageUrl, filename: req.file.filename } });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: '上传失败' });
  }
};
