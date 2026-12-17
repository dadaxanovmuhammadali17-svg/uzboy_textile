const Joi = require("joi");

const phonePattern = /^[+\d\s()-]{7,25}$/;
const roleValues = ["SuperAdmin", "Admin", "superAdmin", "admin", "superadmin"];

exports.validateCreateUser = (data) => {
  const schema = Joi.object({
    fullName: Joi.string().trim().min(2).max(120).required(),
    username: Joi.string().trim().min(3).max(60).required(),
    phone: Joi.string().trim().pattern(phonePattern).allow("", null).optional(),
    password: Joi.string().min(6).max(128).required(),
    role: Joi.string()
      .valid(...roleValues)
      .default("Admin"),
    isActive: Joi.boolean().optional(),
    status: Joi.string().valid("faol", "nofaol").optional(),
    permissions: Joi.array().items(Joi.string().trim().max(50)).optional(),
  });
  return schema.validate(data);
};

exports.validateUpdateUser = (data) => {
  const schema = Joi.object({
    fullName: Joi.string().trim().min(2).max(120).optional(),
    username: Joi.string().trim().min(3).max(60).optional(),
    phone: Joi.string().trim().pattern(phonePattern).allow("", null).optional(),
    password: Joi.string().min(6).max(128).allow("").optional(),
    role: Joi.string()
      .valid(...roleValues)
      .optional(),
    isActive: Joi.boolean().optional(),
    status: Joi.string().valid("faol", "nofaol").optional(),
    permissions: Joi.array().items(Joi.string().trim().max(50)).optional(),
  }).min(1);
  return schema.validate(data);
};
