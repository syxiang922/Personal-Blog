module.exports = (sequelize, DataTypes) => {
  const Role = sequelize.define('Role', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(50), unique: true, allowNull: false },
    display_name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.STRING(500) },
    permissions: { type: DataTypes.JSON, defaultValue: [] },
    status: { type: DataTypes.TINYINT, defaultValue: 1 },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  }, { tableName: 'roles' });

  Role.associate = (models) => {
    Role.hasMany(models.User, { foreignKey: 'role_id', as: 'users' });
  };

  return Role;
};
