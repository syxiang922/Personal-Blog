module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(50), unique: true },
    password: { type: DataTypes.STRING(255) },
    nickname: { type: DataTypes.STRING(50), allowNull: false },
    avatar: { type: DataTypes.STRING(500) },
    phone: { type: DataTypes.STRING(20), unique: true },
    email: { type: DataTypes.STRING(100) },
    qq_openid: { type: DataTypes.STRING(100), unique: true },
    wechat_openid: { type: DataTypes.STRING(100), unique: true },
    role_id: { type: DataTypes.INTEGER, defaultValue: null },
    status: { type: DataTypes.TINYINT, defaultValue: 1 },
    xuanxue_daily_chart_limit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
    xuanxue_daily_followup_limit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
  }, { tableName: 'users' });

  User.associate = (models) => {
    User.hasMany(models.Comment, { foreignKey: 'user_id' });
    User.hasMany(models.ApiLog, { foreignKey: 'user_id' });
    User.belongsTo(models.Role, { foreignKey: 'role_id', as: 'role' });
  };

  return User;
};
