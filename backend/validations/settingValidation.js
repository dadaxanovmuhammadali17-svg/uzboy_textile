const Joi = require("joi");

const phonePattern = /^[+\d\s()-]{7,25}$/;

exports.validateSettings = (data) => {
  const schema = Joi.object({
    id: Joi.number().integer().optional(),
    companyName: Joi.string().trim().min(2).max(150).optional(),
    companyPhone: Joi.string().trim().pattern(phonePattern).allow("", null).optional(),
    currency: Joi.string().trim().max(60).optional(),
    workingDaysPerMonth: Joi.number().integer().min(1).max(31).optional(),
    workSchedule: Joi.string().trim().max(100).optional(),
    restDays: Joi.string().trim().max(100).optional(),
    standardWorkHours: Joi.string().trim().max(100).optional(),
    dailySalaryMethod: Joi.string().trim().max(150).optional(),
    overtimeMultiplier: Joi.number().min(0.5).max(5).optional(),
    lateMultiplier: Joi.number().min(0).max(1).optional(),
    halfDayRatio: Joi.number().min(0.1).max(1).optional(),
    createdAt: Joi.any().optional(),
    updatedAt: Joi.any().optional(),
  });
  return schema.validate(data);
};
