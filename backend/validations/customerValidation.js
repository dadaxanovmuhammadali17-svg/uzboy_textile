const Joi = require("joi");

const phonePattern = /^[+\d\s()-]{7,25}$/;

exports.validateCustomer = (data, isUpdate = false) => {
  const schema = Joi.object({
    fullName: isUpdate
      ? Joi.string().trim().min(2).max(120).optional()
      : Joi.string().trim().min(2).max(120).required(),
    phone: isUpdate
      ? Joi.string().trim().pattern(phonePattern).optional()
      : Joi.string().trim().pattern(phonePattern).required(),
    companyName: Joi.string().trim().max(150).allow("", null).optional(),
    address: Joi.string().trim().max(255).allow("", null).optional(),
    notes: Joi.string().trim().max(1000).allow("", null).optional(),
    note: Joi.string().trim().max(1000).allow("", null).optional(),
    isActive: Joi.boolean().optional(),
    status: Joi.string().valid("faol", "nofaol").optional(),
  });
  return schema.validate(data);
};
