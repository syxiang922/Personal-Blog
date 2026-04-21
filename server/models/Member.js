module.exports = (sequelize, DataTypes) => {
  const Member = sequelize.define('Member', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER },
    name: { type: DataTypes.STRING(100), allowNull: false },
    ip: { type: DataTypes.STRING(50), allowNull: false },
    api_id: { type: DataTypes.INTEGER },
    daily_limit: { type: DataTypes.INTEGER, defaultValue: 5000 },
    status: { type: DataTypes.TINYINT, defaultValue: 1 },
    expire_at: { type: DataTypes.DATE },
  }, { tableName: 'members' });

  Member.associate = (models) => {
    Member.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    Member.belongsTo(models.Api, { foreignKey: 'api_id', as: 'api' });
  };

  return Member;
};
