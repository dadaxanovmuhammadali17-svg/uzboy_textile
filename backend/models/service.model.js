module.exports = (sequelize, DataTypes) => {
  const numericGetter = (field) => function () {
    const val = this.getDataValue(field);
    return val === null || val === undefined ? 0 : Number(val);
  };

  const Service = sequelize.define(
    "Service",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      orderNumber: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
      },
      customerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      clothingType: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      brandName: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1 },
      },
      unitPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get: numericGetter("unitPrice"),
      },
      discount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("discount"),
      },
      totalAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get: numericGetter("totalAmount"),
      },
      paidAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("paidAmount"),
      },
      remainingAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get: numericGetter("remainingAmount"),
      },
      deadline: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM(
          "yangi",
          "jarayonda",
          "tayyor",
          "topshirildi",
          "bekor_qilindi"
        ),
        allowNull: false,
        defaultValue: "yangi",
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      timeline: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "services",
      indexes: [
        { unique: true, fields: ["orderNumber"] },
        { fields: ["customerId"] },
        { fields: ["status"] },
        { fields: ["deadline"] },
      ],
    }
  );

  Service.associate = (models) => {
    Service.belongsTo(models.Customer, { foreignKey: "customerId", as: "customer" });
    Service.belongsTo(models.User, { foreignKey: "createdBy", as: "creator" });
    Service.hasMany(models.Payment, { foreignKey: "serviceId", as: "payments" });
  };

  return Service;
};
