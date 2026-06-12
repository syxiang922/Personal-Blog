module.exports = (sequelize, DataTypes) => {
  const SiteConfig = sequelize.define('SiteConfig', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    key: { type: DataTypes.STRING(100), unique: true, allowNull: false },
    value: { type: DataTypes.TEXT('long') },
  }, { tableName: 'site_configs' });

  return SiteConfig;
};
