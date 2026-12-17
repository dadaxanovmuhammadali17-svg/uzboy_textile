const Joi = require("joi");

const attendanceStatuses = [
  "keldi",
  "kelmadi",
  "kechikdi",
  "yarim_kun",
  "dam_olish",
  "came",
  "absent",
  "late",
  "halfDay",
  "half_day",
  "dayOff",
  "day_off",
];

exports.validateAttendance = (data, isUpdate = false) => {
  const schema = Joi.object({
    employeeId: isUpdate
      ? Joi.number().integer().positive().optional()
      : Joi.number().integer().positive().required(),
    date: isUpdate
      ? Joi.string().isoDate().optional()
      : Joi.string().isoDate().required(),
    status: isUpdate
      ? Joi.string()
          .valid(...attendanceStatuses)
          .optional()
      : Joi.string()
          .valid(...attendanceStatuses)
          .required(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
    note: Joi.string().trim().max(500).allow("", null).optional(),
    overwrite: Joi.boolean().optional(),
  });
  return schema.validate(data);
};
