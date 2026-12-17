module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define(
    "Payment",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      paymentNumber: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
      },
      customerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      serviceId: {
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
      },
      paymentDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      idempotencyKey: {
        type: DataTypes.STRING(100),
        allowNull: true,
        unique: true,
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
      tableName: "payments",
      indexes: [
        { unique: true, fields: ["paymentNumber"] },
        { fields: ["customerId"] },
        { fields: ["serviceId"] },
        { fields: ["paymentDate"] },
        { fields: ["paymentMethod"] },
        { fields: ["isReversed"] },
      ],
    }
  );

  Payment.associate = (models) => {
    Payment.belongsTo(models.Customer, { foreignKey: "customerId", as: "customer" });
    Payment.belongsTo(models.Service, { foreignKey: "serviceId", as: "service" });
    Payment.belongsTo(models.User, { foreignKey: "createdBy", as: "creator" });
  };

  return Payment;
};
