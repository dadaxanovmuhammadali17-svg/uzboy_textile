module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "User",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      fullName: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      username: {
        type: DataTypes.STRING(60),
        allowNull: false,
        unique: true,
      },
      phone: {
        type: DataTypes.STRING(30),
        allowNull: true,
        defaultValue: "",
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM("SuperAdmin", "Admin"),
        allowNull: false,
        defaultValue: "Admin",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      permissions: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      lastLoginAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "users",
      indexes: [
        { unique: true, fields: ["username"] },
        { fields: ["role"] },
        { fields: ["isActive"] },
      ],
    }
  );

  User.prototype.toJSON = function () {
    const values = { ...this.get() };
    delete values.password;
    values.status = values.isActive ? "faol" : "nofaol";
    return values;
  };

  User.associate = (models) => {
    User.hasMany(models.Service, { foreignKey: "createdBy", as: "createdServices" });
    User.hasMany(models.Payment, { foreignKey: "createdBy", as: "createdPayments" });
    User.hasMany(models.Attendance, { foreignKey: "createdBy", as: "createdAttendance" });
    User.hasMany(models.SalaryPayment, { foreignKey: "createdBy", as: "createdSalaryPayments" });
    User.hasMany(models.SalaryRequest, { foreignKey: "adminId", as: "reviewedSalaryRequests" });
    User.hasMany(models.Expense, { foreignKey: "createdBy", as: "createdExpenses" });
    User.hasMany(models.CashSession, { foreignKey: "openedBy", as: "openedCashSessions" });
    User.hasMany(models.CashSession, { foreignKey: "closedBy", as: "closedCashSessions" });
    User.hasMany(models.ActivityLog, { foreignKey: "userId", as: "activityLogs" });
  };

  return User;
};
