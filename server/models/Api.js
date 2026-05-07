module.exports = (sequelize, DataTypes) => {
  const Api = sequelize.define('Api', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    slug: { type: DataTypes.STRING(100), unique: true, allowNull: false },
    description: { type: DataTypes.TEXT },
    call_example: { type: DataTypes.TEXT },
    purchase_info: { type: DataTypes.TEXT },
    update_log: { type: DataTypes.TEXT },
    method: { type: DataTypes.STRING(10), defaultValue: 'GET' },
    endpoint: { type: DataTypes.STRING(500) },
    params_info: { type: DataTypes.JSON },
    response_example: { type: DataTypes.JSON },
    is_active: { type: DataTypes.TINYINT, defaultValue: 1 },
    is_published: { type: DataTypes.TINYINT, defaultValue: 0 },
    rate_limit: { type: DataTypes.INTEGER, defaultValue: 1000 },
    need_auth: { type: DataTypes.TINYINT, defaultValue: 1 },
    need_sign: { type: DataTypes.TINYINT, defaultValue: 0 },
    sign_secret: { type: DataTypes.STRING(64) },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  }, {
    tableName: 'apis',
    hooks: {
      beforeCreate: (record) => {
        if (record.need_sign && !record.sign_secret) {
          record.sign_secret = require('crypto').randomBytes(32).toString('hex');
        }
      },
      beforeUpdate: (record) => {
        if (record.need_sign && !record.sign_secret) {
          record.sign_secret = require('crypto').randomBytes(32).toString('hex');
        }
      },
    },
  });

  Api.associate = (models) => {
    Api.hasMany(models.Comment, { foreignKey: 'target_id', scope: { target_type: 'api' } });
    Api.hasMany(models.ApiLog, { foreignKey: 'api_id' });
  };

  return Api;
};
