module.exports = (sequelize, DataTypes) => {
  const numericGetter = (field) => function () {
    const val = this.getDataValue(field);
    return val === null || val === undefined ? 0 : Number(val);
  };

  const Salary = sequelize.define(
    "Salary",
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
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1, max: 12 },
      },
      year: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      monthlySalary: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get: numericGetter("monthlySalary"),
      },
      workingDays: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 26,
      },
      dailySalary: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get: numericGetter("dailySalary"),
      },
      earnedAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("earnedAmount"),
      },
      paidAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("paidAmount"),
      },
      advanceAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("advanceAmount"),
      },
      remainingAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("remainingAmount"),
      },
    },
    {
      tableName: "salaries",
      indexes: [
        { unique: true, fields: ["employeeId", "year", "month"] },
        { fields: ["year", "month"] },
      ],
    }
  );

  Salary.associate = (models) => {
    Salary.belongsTo(models.Employee, { foreignKey: "employeeId", as: "employee" });
  };

  return Salary;
};
