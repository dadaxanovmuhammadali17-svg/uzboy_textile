module.exports = (sequelize, DataTypes) => {
  const Expense = sequelize.define(
    "Expense",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      category: {
        type: DataTypes.ENUM(
          "ovqatlanish",
          "suv",
          "elektr_energiyasi",
          "transport",
          "ijara",
          "jihozlar",
          "boshqa"
        ),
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
      recipient: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      reason: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      paymentMethod: {
        type: DataTypes.ENUM("naqd", "plastik_karta", "bank_otkazmasi"),
        allowNull: false,
      },
      expenseDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      isCancelled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      cancelledAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      cancelledBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "expenses",
      indexes: [
        { fields: ["category"] },
        { fields: ["expenseDate"] },
        { fields: ["paymentMethod"] },
        { fields: ["isCancelled"] },
      ],
    }
  );

  Expense.associate = (models) => {
    Expense.belongsTo(models.User, { foreignKey: "createdBy", as: "creator" });
  };

  return Expense;
};
