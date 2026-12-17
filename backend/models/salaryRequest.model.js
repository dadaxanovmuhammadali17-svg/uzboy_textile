module.exports = (sequelize, DataTypes) => {
  const numericGetter = (field) => function () {
    const val = this.getDataValue(field);
    return val === null || val === undefined ? 0 : Number(val);
  };

  const SalaryRequest = sequelize.define(
    "SalaryRequest",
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
      month: {
        type: DataTypes.STRING(7),
        allowNull: false,
      },
      requestedAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get: numericGetter("requestedAmount"),
      },
      approvedAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        get() {
          const val = this.getDataValue("approvedAmount");
          return val === null || val === undefined ? null : Number(val);
        },
      },
      earnedSalary: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("earnedSalary"),
      },
      previouslyPaid: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("previouslyPaid"),
      },
      availableBalance: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("availableBalance"),
      },
      advanceAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("advanceAmount"),
      },
      status: {
        type: DataTypes.ENUM("kutilmoqda", "tasdiqlandi", "rad_etildi"),
        allowNull: false,
        defaultValue: "kutilmoqda",
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      rejectionReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      adminId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      requestDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      reviewedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "salary_requests",
      indexes: [
        { fields: ["employeeId"] },
        { fields: ["status"] },
        { fields: ["requestDate"] },
      ],
    }
  );

  SalaryRequest.associate = (models) => {
    SalaryRequest.belongsTo(models.Employee, { foreignKey: "employeeId", as: "employee" });
    SalaryRequest.belongsTo(models.User, { foreignKey: "adminId", as: "reviewer" });
  };

  return SalaryRequest;
};
