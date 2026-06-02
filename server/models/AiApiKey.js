const crypto = require('crypto');

module.exports = (sequelize, DataTypes) => {
  const AiApiKey = sequelize.define('AiApiKey', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    key_hash: { type: DataTypes.STRING(100), unique: true },
    key_prefix: { type: DataTypes.STRING(20) },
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

  AiApiKey.generateKey = () => {
    return 'nyai_' + crypto.randomBytes(32).toString('hex');
  };

  AiApiKey.verifyKey = async function(rawKey) {
    const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
    return await this.findOne({ where: { key_hash: hash, is_active: 1 } });
  };

  return AiApiKey;
};
