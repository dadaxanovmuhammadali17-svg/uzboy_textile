const { Sequelize, DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const User = require("./user.model")(sequelize, DataTypes);
const Customer = require("./customer.model")(sequelize, DataTypes);
const Service = require("./service.model")(sequelize, DataTypes);
const Payment = require("./payment.model")(sequelize, DataTypes);
const Employee = require("./employee.model")(sequelize, DataTypes);
const Attendance = require("./attendance.model")(sequelize, DataTypes);
const Salary = require("./salary.model")(sequelize, DataTypes);
const SalaryPayment = require("./salaryPayment.model")(sequelize, DataTypes);
const SalaryRequest = require("./salaryRequest.model")(sequelize, DataTypes);
const Expense = require("./expense.model")(sequelize, DataTypes);
const CashSession = require("./cashSession.model")(sequelize, DataTypes);
const ActivityLog = require("./activityLog.model")(sequelize, DataTypes);
const Setting = require("./setting.model")(sequelize, DataTypes);

const models = {
  User,
  Customer,
  Service,
  Payment,
  Employee,
  Attendance,
  Salary,
  SalaryPayment,
  SalaryRequest,
  Expense,
  CashSession,
  ActivityLog,
  Setting,
};

Object.keys(models).forEach((modelName) => {
  if (typeof models[modelName].associate === "function") {
    models[modelName].associate(models);
  }
});

module.exports = {
  sequelize,
  Sequelize,
  ...models,
};
