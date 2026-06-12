const crypto = require('crypto');

module.exports = (sequelize, DataTypes) => {
  const AiModel = sequelize.define('AiModel', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    provider: { type: DataTypes.STRING(50), defaultValue: 'openai' },
    endpoint: { type: DataTypes.STRING(500), allowNull: false },
    api_key_encrypted: { type: DataTypes.TEXT },
    model: { type: DataTypes.STRING(100), allowNull: false },
    temperature: { type: DataTypes.FLOAT, defaultValue: 0.9 },
    max_tokens: { type: DataTypes.INTEGER, defaultValue: 2000 },
    is_default: { type: DataTypes.TINYINT, defaultValue: 0 },
    is_active: { type: DataTypes.TINYINT, defaultValue: 1 },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
    system_prompt: { type: DataTypes.TEXT('long'), defaultValue: null },
    enable_thinking: { type: DataTypes.TINYINT, defaultValue: 0 },
    remark: { type: DataTypes.STRING(500) },
  }, {
    tableName: 'ai_models',
  });

  AiModel.resolveEndpoint = (endpoint, provider) => {
    const isAnthropic = provider === 'anthropic' || endpoint.includes('/anthropic');
    if (isAnthropic && !endpoint.includes('/v1/messages')) {
      return endpoint.replace(/\/$/, '') + '/v1/messages';
    }
    if (!isAnthropic && !endpoint.includes('/chat/completions')) {
      return endpoint.replace(/\/$/, '') + '/chat/completions';
    }
    return endpoint;
  };

  AiModel.normalizeText = (value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/^\uFEFF/, '').trim();
  };

  AiModel.MAX_TOKENS_LIMIT = 393216;

  AiModel.normalizeMaxTokens = (value, fallback = 2000) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    const integer = Math.floor(num);
    if (integer < 1) return 1;
    return Math.min(integer, AiModel.MAX_TOKENS_LIMIT);
  };

  AiModel.normalizePayload = (payload = {}) => {
    const normalized = { ...payload };
    for (const key of ['name', 'provider', 'endpoint', 'api_key', 'model', 'system_prompt', 'remark']) {
      if (typeof normalized[key] === 'string') {
        normalized[key] = AiModel.normalizeText(normalized[key]);
      }
    }
    if (normalized.max_tokens !== undefined) {
      normalized.max_tokens = AiModel.normalizeMaxTokens(normalized.max_tokens);
    }
    return normalized;
  };

  AiModel.assertHeaderSafe = (value, fieldName = 'Field') => {
    if (!value) return;
    if (/[^\u0000-\u00FF]/.test(value) || value.includes('\uFFFD')) {
      throw new Error(`${fieldName} contains invalid characters. Please paste it again and retry.`);
    }
  };

  AiModel.decryptKey = function(encrypted) {
    if (!encrypted) return '';
    try {
      const secret = process.env.AI_KEY_SECRET || 'nayuyu-ai-default-secret';
      const [ivHex, encryptedHex] = encrypted.split(':');
      const key = crypto.scryptSync(secret, 'nayuyu-salt', 32);
      const iv = Buffer.from(ivHex, 'hex');
      const encBuf = Buffer.from(encryptedHex, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
      return this.normalizeText(Buffer.concat([decipher.update(encBuf), decipher.final()]).toString('utf8'));
    } catch {
      return this.normalizeText(encrypted);
    }
  };

  AiModel.encryptKey = (plainKey) => {
    if (!plainKey) return '';
    plainKey = AiModel.normalizeText(plainKey);
    const secret = process.env.AI_KEY_SECRET || 'nayuyu-ai-default-secret';
    const key = crypto.scryptSync(secret, 'nayuyu-salt', 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    const encrypted = Buffer.concat([cipher.update(plainKey, 'utf8'), cipher.final()]).toString('hex');
    return iv.toString('hex') + ':' + encrypted;
  };

  return AiModel;
};
