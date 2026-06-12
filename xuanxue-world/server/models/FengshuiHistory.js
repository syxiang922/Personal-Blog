module.exports = (sequelize, DataTypes) => {
  const FengshuiHistory = sequelize.define('FengshuiHistory', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, comment: '用户ID' },
    image_url: { type: DataTypes.STRING(500), comment: '户型图URL' },
    orientation: { type: DataTypes.STRING(20), comment: '朝向' },
    structure: { type: DataTypes.STRING(50), comment: '户型结构' },
    score: { type: DataTypes.INTEGER, comment: '评分' },
    analysis: { type: DataTypes.TEXT('long'), comment: '分析结果JSON' },
    ai_session: { type: DataTypes.TEXT('long'), comment: 'AI会话JSON' },
    deleted_at: { type: DataTypes.DATE, allowNull: true, comment: '软删除时间' },
  }, {
    tableName: 'fengshui_history',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  });

  FengshuiHistory.associate = (models) => {
    FengshuiHistory.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return FengshuiHistory;
};
