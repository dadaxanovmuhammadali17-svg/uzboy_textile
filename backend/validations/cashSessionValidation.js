const Joi = require("joi");

exports.validateOpenCashSession = (data) => {
  const schema = Joi.object({
    openingBalance: Joi.number().min(0).required(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
    note: Joi.string().trim().max(500).allow("", null).optional(),
  });
  return schema.validate(data);
};

exports.validateCloseCashSession = (data) => {
  const schema = Joi.object({
    closingBalance: Joi.number().min(0).optional(),
    actualCashBalance: Joi.number().min(0).optional(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
    note: Joi.string().trim().max(500).allow("", null).optional(),
  }).or("closingBalance", "actualCashBalance");
  return schema.validate(data);
};
