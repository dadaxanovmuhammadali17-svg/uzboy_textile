module.exports = (sequelize, DataTypes) => {
  const numericGetter = (field, fallback) => function () {
    const val = this.getDataValue(field);
    return val === null || val === undefined ? fallback : Number(val);
  };

  const Setting = sequelize.define(
    "Setting",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyName: {
        type: DataTypes.STRING(150),
        allowNull: false,
        defaultValue: "Uzboy Textile",
      },
      companyPhone: {
        type: DataTypes.STRING(30),
        allowNull: true,
        defaultValue: "+998 90 123 45 67",
      },
      currency: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: "O‘zbek so‘mi (so‘m)",
      },
      workingDaysPerMonth: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 26,
      },
      workSchedule: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Dushanba – Shanba",
      },
      restDays: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Yakshanba",
      },
      standardWorkHours: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "09:00 – 18:00",
      },
      dailySalaryMethod: {
        type: DataTypes.STRING(150),
        allowNull: false,
        defaultValue: "Oylik maosh / Oylik ish kunlari soni",
      },
      overtimeMultiplier: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 1,
        get: numericGetter("overtimeMultiplier", 1),
      },
      lateMultiplier: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 1,
        get: numericGetter("lateMultiplier", 1),
      },
      halfDayRatio: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0.5,
        get: numericGetter("halfDayRatio", 0.5),
      },
    },
    {
      tableName: "settings",
    }
  );

  return Setting;
};
