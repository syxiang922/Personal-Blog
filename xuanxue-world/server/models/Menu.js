module.exports = (sequelize, DataTypes) => {
  const Menu = sequelize.define('Menu', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(50), allowNull: false },
    path: { type: DataTypes.STRING(200), allowNull: false },
    icon: { type: DataTypes.STRING(100) },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_visible: { type: DataTypes.TINYINT, defaultValue: 1 },
    parent_id: { type: DataTypes.INTEGER, defaultValue: 0 },
    type: { type: DataTypes.ENUM('front', 'admin'), defaultValue: 'front' },
    permission: { type: DataTypes.STRING(50) },
    is_group: { type: DataTypes.TINYINT, defaultValue: 0 },
  }, { tableName: 'menus' });

  return Menu;
};
