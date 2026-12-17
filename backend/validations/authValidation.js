const Joi = require("joi");

const phonePattern = /^[+\d\s()-]{7,25}$/;

exports.validateLogin = (data) => {
  const schema = Joi.object({
    username: Joi.string().trim().min(3).max(60).required(),
    password: Joi.string().min(4).max(128).required(),
  });
  return schema.validate(data);
};

exports.validateForgotPassword = (data) => {
  const schema = Joi.object({
    username: Joi.string().trim().min(3).max(60).required(),
    phone: Joi.string().trim().pattern(phonePattern).required(),
  });
  return schema.validate(data);
};

exports.validateUpdateProfile = (data) => {
  const schema = Joi.object({
    fullName: Joi.string().trim().min(2).max(120).required(),
    phone: Joi.string().trim().pattern(phonePattern).allow("", null).optional(),
    currentPassword: Joi.string().min(4).max(128).optional(),
    newPassword: Joi.string().min(6).max(128).optional(),
  });
  return schema.validate(data);
};
