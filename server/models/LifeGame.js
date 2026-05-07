module.exports = (sequelize, DataTypes) => {
  const LifeGame = sequelize.define('LifeGame', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    game_id: { type: DataTypes.STRING(36), allowNull: false, unique: true },
    world: { type: DataTypes.STRING(20), allowNull: false },
    name: { type: DataTypes.STRING(50), allowNull: false },
    gender: { type: DataTypes.STRING(10), allowNull: false },
    attrs: { type: DataTypes.JSON },
    talents: { type: DataTypes.JSON },
    bazi: { type: DataTypes.JSON },
    age: { type: DataTypes.INTEGER, defaultValue: 0 },
    phase: { type: DataTypes.STRING(30), defaultValue: 'birth' },
    is_finished: { type: DataTypes.TINYINT, defaultValue: 0 },
    timeline: { type: DataTypes.JSON, defaultValue: [] },
    background: { type: DataTypes.TEXT('long') },
    current_event: { type: DataTypes.JSON },
    ending_title: { type: DataTypes.STRING(50) },
    ending_title_name: { type: DataTypes.STRING(100) },
    score: { type: DataTypes.INTEGER },
    ending_summary: { type: DataTypes.TEXT('long') },
    personality_analysis: { type: DataTypes.TEXT('long') },
    user_id: { type: DataTypes.INTEGER },
    mid_game_draws: { type: DataTypes.JSON },
  }, {
    tableName: 'life_games',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return LifeGame;
};
