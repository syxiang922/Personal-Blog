module.exports = (sequelize, DataTypes) => {
  const ApiLog = sequelize.define('ApiLog', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    api_id: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null },
    user_id: { type: DataTypes.INTEGER },
    type: { type: DataTypes.STRING(20), defaultValue: 'api' },
    ip: { type: DataTypes.STRING(50), defaultValue: '' },
    request_params: { type: DataTypes.TEXT },
    response_code: { type: DataTypes.INTEGER },
    response_time: { type: DataTypes.INTEGER },
    user_agent: { type: DataTypes.STRING(500) },
    detail: { type: DataTypes.TEXT },
  }, { tableName: 'api_logs' });

  ApiLog.associate = (models) => {
    ApiLog.belongsTo(models.Api, { foreignKey: 'api_id', as: 'api', constraints: false });
    ApiLog.belongsTo(models.User, { foreignKey: 'user_id', as: 'user', constraints: false });
  };

  return ApiLog;
};
