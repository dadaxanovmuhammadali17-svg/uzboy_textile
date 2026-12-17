const Joi = require("joi");

const categories = [
  "ovqatlanish",
  "suv",
  "elektr_energiyasi",
  "transport",
  "ijara",
  "jihozlar",
  "boshqa",
  "lunch",
  "water",
  "electricity",
  "rent",
  "equipment",
  "other",
];

const paymentMethods = [
  "naqd",
  "plastik_karta",
  "bank_otkazmasi",
  "cash",
  "card",
  "bank",
];

exports.validateExpense = (data, isUpdate = false) => {
  const schema = Joi.object({
    category: isUpdate
      ? Joi.string()
          .valid(...categories)
          .optional()
      : Joi.string()
          .valid(...categories)
          .required(),
    amount: isUpdate
      ? Joi.number().positive().optional()
      : Joi.number().positive().required(),
    recipient: isUpdate
      ? Joi.string().trim().min(2).max(150).optional()
      : Joi.string().trim().min(2).max(150).required(),
    reason: isUpdate
      ? Joi.string().trim().min(2).max(255).optional()
      : Joi.string().trim().min(2).max(255).required(),
    paymentMethod: isUpdate
      ? Joi.string()
          .valid(...paymentMethods)
          .optional()
      : Joi.string()
          .valid(...paymentMethods)
          .required(),
    expenseDate: Joi.string().isoDate().optional(),
    date: Joi.string().isoDate().optional(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
    note: Joi.string().trim().max(500).allow("", null).optional(),
  });
  return schema.validate(data);
};
