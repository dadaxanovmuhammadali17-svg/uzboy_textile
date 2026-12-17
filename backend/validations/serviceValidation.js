const Joi = require("joi");

const serviceStatuses = [
  "yangi",
  "jarayonda",
  "tayyor",
  "topshirildi",
  "bekor_qilindi",
  "new",
  "inProgress",
  "in_progress",
  "completed",
  "delivered",
  "cancelled",
];

exports.validateService = (data, isUpdate = false) => {
  const schema = Joi.object({
    customerId: isUpdate
      ? Joi.number().integer().positive().optional()
      : Joi.number().integer().positive().required(),
    clothingType: isUpdate
      ? Joi.string().trim().min(2).max(100).optional()
      : Joi.string().trim().min(2).max(100).required(),
    brandName: isUpdate
      ? Joi.string().trim().min(1).max(100).optional()
      : Joi.string().trim().min(1).max(100).required(),
    quantity: isUpdate
      ? Joi.number().integer().min(1).max(1000000).optional()
      : Joi.number().integer().min(1).max(1000000).required(),
    unitPrice: isUpdate
      ? Joi.number().min(0).optional()
      : Joi.number().min(0).required(),
    discount: Joi.number().min(0).default(0),
    deadline: isUpdate
      ? Joi.string().isoDate().optional()
      : Joi.string().isoDate().required(),
    status: Joi.string()
      .valid(...serviceStatuses)
      .optional(),
    notes: Joi.string().trim().max(1000).allow("", null).optional(),
    note: Joi.string().trim().max(1000).allow("", null).optional(),
  });
  return schema.validate(data);
};

exports.validateServiceStatus = (data) => {
  const schema = Joi.object({
    status: Joi.string()
      .valid(...serviceStatuses)
      .required(),
  });
  return schema.validate(data);
};
