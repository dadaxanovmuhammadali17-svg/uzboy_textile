const Joi = require("joi");

const paymentMethods = [
  "naqd",
  "plastik_karta",
  "bank_otkazmasi",
  "cash",
  "card",
  "bank",
];

const paymentTypes = ["oylik", "haftalik", "avans", "salary", "weekly", "advance"];

exports.validateSalaryPayment = (data) => {
  const schema = Joi.object({
    employeeId: Joi.number().integer().positive().required(),
    amount: Joi.number().positive().required(),
    paymentMethod: Joi.string()
      .valid(...paymentMethods)
      .optional(),
    method: Joi.string()
      .valid(...paymentMethods)
      .optional(),
    paymentDate: Joi.string().isoDate().optional(),
    date: Joi.string().isoDate().optional(),
    paymentType: Joi.string()
      .valid(...paymentTypes)
      .optional(),
    type: Joi.string()
      .valid(...paymentTypes)
      .optional(),
    month: Joi.string()
      .pattern(/^\d{4}-\d{2}$/)
      .optional(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
    note: Joi.string().trim().max(500).allow("", null).optional(),
    forceAsRequest: Joi.boolean().optional(),
  });
  return schema.validate(data);
};

exports.validateSalaryRequest = (data) => {
  const schema = Joi.object({
    employeeId: Joi.number().integer().positive().required(),
    requestedAmount: Joi.number().positive().required(),
    reason: Joi.string().trim().min(3).max(500).required(),
    month: Joi.string()
      .pattern(/^\d{4}-\d{2}$/)
      .optional(),
  });
  return schema.validate(data);
};

exports.validateApproveSalaryRequest = (data) => {
  const schema = Joi.object({
    approvedAmount: Joi.number().positive().optional(),
    paymentMethod: Joi.string()
      .valid(...paymentMethods)
      .optional(),
    method: Joi.string()
      .valid(...paymentMethods)
      .optional(),
  });
  return schema.validate(data);
};

exports.validateRejectSalaryRequest = (data) => {
  const schema = Joi.object({
    reason: Joi.string().trim().max(500).allow("", null).optional(),
  });
  return schema.validate(data);
};
