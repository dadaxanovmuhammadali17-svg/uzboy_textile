module.exports = (sequelize, DataTypes) => {
  const Employee = sequelize.define(
    "Employee",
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
      phone: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      position: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      monthlySalary: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get() {
          const val = this.getDataValue("monthlySalary");
          return val === null || val === undefined ? 0 : Number(val);
        },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "employees",
      indexes: [
        { fields: ["fullName"] },
        { fields: ["isActive"] },
      ],
    }
  );

  Employee.associate = (models) => {
    Employee.hasMany(models.Attendance, { foreignKey: "employeeId", as: "attendances" });
    Employee.hasMany(models.Salary, { foreignKey: "employeeId", as: "salaries" });
    Employee.hasMany(models.SalaryPayment, { foreignKey: "employeeId", as: "salaryPayments" });
    Employee.hasMany(models.SalaryRequest, { foreignKey: "employeeId", as: "salaryRequests" });
  };

  return Employee;
};
