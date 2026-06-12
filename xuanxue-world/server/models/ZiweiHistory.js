module.exports = (sequelize, DataTypes) => {
  const ZiweiHistory = sequelize.define('ZiweiHistory', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, comment: '用户ID' },
    name: { type: DataTypes.STRING(50), comment: '姓名' },
    gender: { type: DataTypes.STRING(10), comment: '性别：男/女' },
    birth_type: { type: DataTypes.STRING(10), defaultValue: 'solar', comment: '历法类型：solar/lunar' },
    birth_year: { type: DataTypes.INTEGER, comment: '出生年' },
    birth_month: { type: DataTypes.INTEGER, comment: '出生月' },
    birth_day: { type: DataTypes.INTEGER, comment: '出生日' },
    birth_hour: { type: DataTypes.INTEGER, comment: '出生时(0-23)' },
    birth_minute: { type: DataTypes.INTEGER, defaultValue: 0, comment: '出生分' },
    longitude: { type: DataTypes.DECIMAL(10, 6), comment: '经度' },
    latitude: { type: DataTypes.DECIMAL(10, 6), comment: '纬度' },
    region: { type: DataTypes.STRING(100), comment: '地区' },
    year_ganzhi: { type: DataTypes.STRING(4), comment: '年干支' },
    ming_gong: { type: DataTypes.STRING(4), comment: '命宫地支' },
    shen_gong: { type: DataTypes.STRING(4), comment: '身宫地支' },
    wuxing_ju: { type: DataTypes.STRING(10), comment: '五行局(如金4局)' },
    main_star: { type: DataTypes.STRING(20), comment: '命宫主星' },
    gong_data: { type: DataTypes.TEXT('long'), comment: '十二宫数据JSON' },
    daxian: { type: DataTypes.TEXT('long'), comment: '大限运势JSON' },
    sihua: { type: DataTypes.TEXT, comment: '四化JSON' },
    interpretation: { type: DataTypes.TEXT('long'), comment: 'AI解读JSON' },
    ai_session: { type: DataTypes.TEXT('long'), comment: 'AI会话JSON' },
    deleted_at: { type: DataTypes.DATE, allowNull: true, comment: '软删除时间' },
  }, {
    tableName: 'ziwei_history',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  });

  ZiweiHistory.associate = (models) => {
    ZiweiHistory.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return ZiweiHistory;
};
