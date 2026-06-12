const crypto = require('crypto');

module.exports = (sequelize, DataTypes) => {
  const AiApiKey = sequelize.define('AiApiKey', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    key_hash: { type: DataTypes.STRING(100), unique: true },
    key_prefix: { type: DataTypes.STRING(20) },
    plain_key_encrypted: { type: DataTypes.TEXT },
    allowed_models: { type: DataTypes.JSON },
    rate_limit_per_day: { type: DataTypes.INTEGER, defaultValue: 100 },
    total_limit: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.TINYINT, defaultValue: 1 },
    expires_at: { type: DataTypes.DATE },
    last_used_at: { type: DataTypes.DATE },
    usage_count: { type: DataTypes.INTEGER, defaultValue: 0 },
    total_used: { type: DataTypes.INTEGER, defaultValue: 0 },
    remark: { type: DataTypes.STRING(500) },
  }, {
    tableName: 'ai_api_keys',
  });

  AiApiKey.generateKey = () => `nyai_${crypto.randomBytes(32).toString('hex')}`;

  AiApiKey.encryptPlainKey = (plainKey) => {
    if (!plainKey) return '';
    const secret = process.env.AI_KEY_SECRET || 'nayuyu-ai-default-secret';
    const key = crypto.scryptSync(secret, 'nayuyu-salt', 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    const encrypted = Buffer.concat([cipher.update(String(plainKey), 'utf8'), cipher.final()]).toString('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  };

  AiApiKey.decryptPlainKey = (encrypted) => {
    if (!encrypted) return '';
    try {
      const secret = process.env.AI_KEY_SECRET || 'nayuyu-ai-default-secret';
      const [ivHex, encryptedHex] = String(encrypted).split(':');
      const key = crypto.scryptSync(secret, 'nayuyu-salt', 32);
      const iv = Buffer.from(ivHex, 'hex');
      const encBuf = Buffer.from(encryptedHex, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
      return Buffer.concat([decipher.update(encBuf), decipher.final()]).toString('utf8').trim();
    } catch {
      return '';
    }
  };

  AiApiKey.verifyKey = async function(rawKey) {
    const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
    return await this.findOne({ where: { key_hash: hash, is_active: 1 } });
  };

  return AiApiKey;
};
