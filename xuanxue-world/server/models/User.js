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
    invite_code: { type: DataTypes.STRING(20), unique: true, allowNull: true },
    invited_by: { type: DataTypes.INTEGER, allowNull: true },
    register_ip: { type: DataTypes.STRING(64), allowNull: true },
    register_user_agent: { type: DataTypes.STRING(500), allowNull: true },
    invite_reward_status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'none' },
    invite_reward_note: { type: DataTypes.STRING(500), allowNull: true },
    invite_reward_granted_at: { type: DataTypes.DATE, allowNull: true },
    preferred_locale: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'zh-CN' },
  }, { tableName: 'users' });

  User.associate = (models) => {
    User.hasMany(models.Comment, { foreignKey: 'user_id' });
    User.hasMany(models.ApiLog, { foreignKey: 'user_id' });
    User.belongsTo(models.Role, { foreignKey: 'role_id', as: 'role' });
    User.belongsTo(models.User, { foreignKey: 'invited_by', as: 'inviter' });
    User.hasMany(models.User, { foreignKey: 'invited_by', as: 'invitees' });
  };

  return User;
};
