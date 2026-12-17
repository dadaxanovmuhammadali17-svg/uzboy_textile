module.exports = (sequelize, DataTypes) => {
  const SalaryPayment = sequelize.define(
    "SalaryPayment",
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
      amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get() {
          const val = this.getDataValue("amount");
          return val === null || val === undefined ? 0 : Number(val);
        },
      },
      paymentMethod: {
        type: DataTypes.ENUM("naqd", "plastik_karta", "bank_otkazmasi"),
        allowNull: false,
        defaultValue: "naqd",
      },
      paymentDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      paymentType: {
        type: DataTypes.ENUM("oylik", "haftalik", "avans"),
        allowNull: false,
        defaultValue: "haftalik",
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      isReversed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      reversedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      reversedBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      reversalReason: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "salary_payments",
      indexes: [
        { fields: ["employeeId"] },
        { fields: ["paymentDate"] },
        { fields: ["paymentType"] },
        { fields: ["isReversed"] },
      ],
    }
  );

  SalaryPayment.associate = (models) => {
    SalaryPayment.belongsTo(models.Employee, { foreignKey: "employeeId", as: "employee" });
    SalaryPayment.belongsTo(models.User, { foreignKey: "createdBy", as: "creator" });
  };

  return SalaryPayment;
};
