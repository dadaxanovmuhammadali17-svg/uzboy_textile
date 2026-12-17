const Joi = require("joi");

const phonePattern = /^[+\d\s()-]{7,25}$/;

exports.validateEmployee = (data, isUpdate = false) => {
  const schema = Joi.object({
    fullName: isUpdate
      ? Joi.string().trim().min(2).max(120).optional()
      : Joi.string().trim().min(2).max(120).required(),
    phone: isUpdate
      ? Joi.string().trim().pattern(phonePattern).optional()
      : Joi.string().trim().pattern(phonePattern).required(),
    position: isUpdate
      ? Joi.string().trim().min(2).max(100).optional()
      : Joi.string().trim().min(2).max(100).required(),
    startDate: Joi.string().isoDate().optional(),
    hireDate: Joi.string().isoDate().optional(),
    monthlySalary: isUpdate
      ? Joi.number().min(0).optional()
      : Joi.number().min(0).required(),
    isActive: Joi.boolean().optional(),
    status: Joi.string().valid("faol", "nofaol").optional(),
  });
  return schema.validate(data);
};
