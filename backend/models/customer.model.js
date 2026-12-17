module.exports = (sequelize, DataTypes) => {
  const Customer = sequelize.define(
    "Customer",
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
      companyName: {
        type: DataTypes.STRING(150),
        allowNull: true,
        defaultValue: "",
      },
      address: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: "",
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "customers",
      indexes: [
        { fields: ["fullName"] },
        { fields: ["phone"] },
        { fields: ["isActive"] },
      ],
    }
  );

  Customer.associate = (models) => {
    Customer.hasMany(models.Service, { foreignKey: "customerId", as: "services" });
    Customer.hasMany(models.Payment, { foreignKey: "customerId", as: "payments" });
  };

  return Customer;
};
