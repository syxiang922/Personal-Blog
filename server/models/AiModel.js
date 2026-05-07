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
    remark: { type: DataTypes.STRING(500) },
  }, {
    tableName: 'ai_models',
  });

  AiModel.decryptKey = function(encrypted) {
    if (!encrypted) return '';
    try {
      const secret = process.env.AI_KEY_SECRET || 'nayuyu-ai-default-secret';
      const [ivHex, encryptedHex] = encrypted.split(':');
      const key = crypto.scryptSync(secret, 'nayuyu-salt', 32);
      const iv = Buffer.from(ivHex, 'hex');
      const encBuf = Buffer.from(encryptedHex, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
      return decipher.update(encBuf) + decipher.final('utf8');
    } catch {
      return encrypted;
    }
  };

  AiModel.encryptKey = (plainKey) => {
    if (!plainKey) return '';
    const secret = process.env.AI_KEY_SECRET || 'nayuyu-ai-default-secret';
    const key = crypto.scryptSync(secret, 'nayuyu-salt', 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    const encrypted = cipher.update(plainKey, 'utf8') + cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  };

  return AiModel;
};
