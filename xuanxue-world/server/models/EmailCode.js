module.exports = (sequelize, DataTypes) => {
  const EmailCode = sequelize.define('EmailCode', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING(100), allowNull: false },
    code: { type: DataTypes.STRING(10), allowNull: false },
    expires: { type: DataTypes.BIGINT, allowNull: false },
  }, { tableName: 'email_codes' });
  return EmailCode;
};