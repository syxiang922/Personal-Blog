module.exports = (sequelize, DataTypes) => {
  const Comment = sequelize.define('Comment', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    target_id: { type: DataTypes.INTEGER, allowNull: false },
    target_type: { type: DataTypes.ENUM('article', 'api'), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    parent_id: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_reply: { type: DataTypes.TINYINT, defaultValue: 0 },
    status: { type: DataTypes.TINYINT, defaultValue: 1 },
  }, { tableName: 'comments' });

  Comment.associate = (models) => {
    Comment.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    Comment.hasMany(models.Comment, { foreignKey: 'parent_id', as: 'replies' });
  };

  return Comment;
};
