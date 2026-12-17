module.exports = (sequelize, DataTypes) => {
  const numericGetter = (field) => function () {
    const val = this.getDataValue(field);
    return val === null || val === undefined ? 0 : Number(val);
  };

  const nullableNumericGetter = (field) => function () {
    const val = this.getDataValue(field);
    return val === null || val === undefined ? null : Number(val);
  };

  const CashSession = sequelize.define(
    "CashSession",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      openingBalance: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("openingBalance"),
      },
      cashIn: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("cashIn"),
      },
      cashOut: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("cashOut"),
      },
      cardIn: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("cardIn"),
      },
      bankIn: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("bankIn"),
      },
      closingBalance: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        get: nullableNumericGetter("closingBalance"),
      },
      expectedBalance: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
        get: numericGetter("expectedBalance"),
      },
      difference: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        get: nullableNumericGetter("difference"),
      },
      openedAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      closedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      openedBy: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      closedBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM("ochiq", "yopiq"),
        allowNull: false,
        defaultValue: "ochiq",
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
    },
    {
      tableName: "cash_sessions",
      indexes: [
        { fields: ["status"] },
        { fields: ["date"] },
      ],
    }
  );

  CashSession.associate = (models) => {
    CashSession.belongsTo(models.User, { foreignKey: "openedBy", as: "opener" });
    CashSession.belongsTo(models.User, { foreignKey: "closedBy", as: "closer" });
  };

  return CashSession;
};
