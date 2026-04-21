module.exports = (sequelize, DataTypes) => {
  const ApiLog = sequelize.define('ApiLog', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    api_id: { type: DataTypes.INTEGER, allowNull: false },
    user_id: { type: DataTypes.INTEGER },
    ip: { type: DataTypes.STRING(50), allowNull: false },
    request_params: { type: DataTypes.TEXT },
    response_code: { type: DataTypes.INTEGER },
    response_time: { type: DataTypes.INTEGER },
    user_agent: { type: DataTypes.STRING(500) },
  }, { tableName: 'api_logs' });

  ApiLog.associate = (models) => {
    ApiLog.belongsTo(models.Api, { foreignKey: 'api_id', as: 'api' });
    ApiLog.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return ApiLog;
};
