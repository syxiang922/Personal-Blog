module.exports = (sequelize, DataTypes) => {
  const CardKey = sequelize.define('CardKey', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(32), unique: true, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    used: { type: DataTypes.TINYINT, defaultValue: 0 },
    used_by: { type: DataTypes.INTEGER },
    used_at: { type: DataTypes.DATE },
    is_copied: { type: DataTypes.TINYINT, defaultValue: 0 },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, { tableName: 'card_keys', timestamps: false });

  CardKey.associate = (models) => {
    CardKey.belongsTo(models.User, { foreignKey: 'used_by', as: 'user' });
  };

  return CardKey;
};