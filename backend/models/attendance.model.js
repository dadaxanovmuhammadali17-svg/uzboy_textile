module.exports = (sequelize, DataTypes) => {
  const Attendance = sequelize.define(
    "Attendance",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      employeeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("keldi", "kelmadi", "kechikdi", "yarim_kun", "dam_olish"),
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "attendances",
      indexes: [
        { unique: true, fields: ["employeeId", "date"] },
        { fields: ["date"] },
        { fields: ["status"] },
      ],
    }
  );

  Attendance.associate = (models) => {
    Attendance.belongsTo(models.Employee, { foreignKey: "employeeId", as: "employee" });
    Attendance.belongsTo(models.User, { foreignKey: "createdBy", as: "creator" });
  };

  return Attendance;
};
