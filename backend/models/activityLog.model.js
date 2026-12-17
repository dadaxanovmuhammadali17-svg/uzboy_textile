module.exports = (sequelize, DataTypes) => {
  const ActivityLog = sequelize.define(
    "ActivityLog",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      userName: {
        type: DataTypes.STRING(120),
        allowNull: false,
        defaultValue: "Tizim",
      },
      userRole: {
        type: DataTypes.STRING(40),
        allowNull: false,
        defaultValue: "Admin",
      },
      action: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      module: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
    },
    {
      tableName: "activity_logs",
      updatedAt: false,
      indexes: [
        { fields: ["userId"] },
        { fields: ["module"] },
        { fields: ["createdAt"] },
      ],
    }
  );

  ActivityLog.associate = (models) => {
    ActivityLog.belongsTo(models.User, { foreignKey: "userId", as: "actor" });
  };

  return ActivityLog;
};
