module.exports = (sequelize, DataTypes) => {
  const BaziHistory = sequelize.define('BaziHistory', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(50), comment: '姓名' },
    gender: { type: DataTypes.STRING(10), comment: '性别：男/女' },
    birth_type: { type: DataTypes.STRING(10), comment: '生日类型：阳历/阴历' },
    solar_year: { type: DataTypes.INTEGER, comment: '阳历年' },
    solar_month: { type: DataTypes.INTEGER, comment: '阳历月' },
    solar_day: { type: DataTypes.INTEGER, comment: '阳历日' },
    solar_hour: { type: DataTypes.INTEGER, comment: '时' },
    solar_minute: { type: DataTypes.INTEGER, comment: '分' },
    lunar_year: { type: DataTypes.INTEGER, comment: '阴历年' },
    lunar_month: { type: DataTypes.INTEGER, comment: '阴历月' },
    lunar_day: { type: DataTypes.INTEGER, comment: '阴历日' },
    is_leap_month: { type: DataTypes.TINYINT, defaultValue: 0, comment: '是否闰月' },
    true_solar_time: { type: DataTypes.STRING(50), comment: '真太阳时' },
    longitude: { type: DataTypes.DECIMAL(10, 6), comment: '经度' },
    latitude: { type: DataTypes.DECIMAL(10, 6), comment: '纬度' },
    region: { type: DataTypes.STRING(100), comment: '地区' },
    year_gan: { type: DataTypes.STRING(2), comment: '年天干' },
    year_zhi: { type: DataTypes.STRING(2), comment: '年地支' },
    month_gan: { type: DataTypes.STRING(2), comment: '月天干' },
    month_zhi: { type: DataTypes.STRING(2), comment: '月地支' },
    day_gan: { type: DataTypes.STRING(2), comment: '日天干' },
    day_zhi: { type: DataTypes.STRING(2), comment: '日地支' },
    hour_gan: { type: DataTypes.STRING(2), comment: '时天干' },
    hour_zhi: { type: DataTypes.STRING(2), comment: '时地支' },
    year_kong: { type: DataTypes.STRING(10), comment: '年空亡' },
    month_kong: { type: DataTypes.STRING(10), comment: '月空亡' },
    day_kong: { type: DataTypes.STRING(10), comment: '日空亡' },
    hour_kong: { type: DataTypes.STRING(10), comment: '时空亡' },
    year_shensha: { type: DataTypes.TEXT, comment: '年神煞JSON' },
    month_shensha: { type: DataTypes.TEXT, comment: '月神煞JSON' },
    day_shensha: { type: DataTypes.TEXT, comment: '日神煞JSON' },
    hour_shensha: { type: DataTypes.TEXT, comment: '时神煞JSON' },
    ai_session: { type: DataTypes.TEXT('long'), comment: 'AI会话JSON' },
    deleted_at: { type: DataTypes.DATE, allowNull: true, comment: 'deleted at' },
    user_id: { type: DataTypes.INTEGER, comment: '用户ID' },
  }, {
    tableName: 'bazi_history',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  });

  BaziHistory.associate = (models) => {
    BaziHistory.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return BaziHistory;
};
