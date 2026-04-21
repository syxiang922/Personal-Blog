module.exports = (sequelize, DataTypes) => {
  const Article = sequelize.define('Article', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    summary: { type: DataTypes.STRING(500) },
    content: { type: DataTypes.TEXT('long'), allowNull: false },
    cover: { type: DataTypes.STRING(500) },
    category: { type: DataTypes.STRING(50), defaultValue: '默认' },
    tags: { type: DataTypes.STRING(500) },
    is_published: { type: DataTypes.TINYINT, defaultValue: 0 },
    view_count: { type: DataTypes.INTEGER, defaultValue: 0 },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  }, { tableName: 'articles' });

  Article.associate = (models) => {
    Article.hasMany(models.Comment, { foreignKey: 'target_id', scope: { target_type: 'article' } });
  };

  return Article;
};
