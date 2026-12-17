const Joi = require("joi");

const paymentMethods = [
  "naqd",
  "plastik_karta",
  "bank_otkazmasi",
  "cash",
  "card",
  "bank",
];

exports.validatePayment = (data) => {
  const schema = Joi.object({
    serviceId: Joi.number().integer().positive().required(),
    customerId: Joi.number().integer().positive().optional(),
    amount: Joi.number().positive().required(),
    paymentMethod: Joi.string()
      .valid(...paymentMethods)
      .optional(),
    method: Joi.string()
      .valid(...paymentMethods)
      .optional(),
    paymentDate: Joi.string().isoDate().optional(),
    date: Joi.string().isoDate().optional(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
    note: Joi.string().trim().max(500).allow("", null).optional(),
    idempotencyKey: Joi.string().trim().max(100).optional(),
    receivedBy: Joi.string().trim().max(120).optional(),
  }).or("paymentMethod", "method");
  return schema.validate(data);
};

exports.validateReversePayment = (data) => {
  const schema = Joi.object({
    reason: Joi.string().trim().min(3).max(255).required(),
  });
  return schema.validate(data);
};
