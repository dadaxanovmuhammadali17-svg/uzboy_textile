const { validateSettings } = require("../validations/settingValidation");
const { getSystemSettings, logActivity } = require("../utils/helpers");

exports.getSettings = async (req, res) => {
  try {
    const settings = await getSystemSettings();
    return res.status(200).send(settings);
  } catch (err) {
    return res.status(500).send({ message: "Sozlamalarni olishda xatolik yuz berdi." });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const { error, value } = validateSettings(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const settings = await getSystemSettings();

    const updateData = {};
    const allowedFields = [
      "companyName",
      "companyPhone",
      "currency",
      "workingDaysPerMonth",
      "workSchedule",
      "restDays",
      "standardWorkHours",
      "dailySalaryMethod",
      "overtimeMultiplier",
      "lateMultiplier",
      "halfDayRatio",
    ];

    for (const field of allowedFields) {
      if (value[field] !== undefined) {
        updateData[field] = value[field];
      }
    }

    await settings.update(updateData);

    await logActivity({
      user: req.user,
      action: "Korxona sozlamalarini yangiladi",
      module: "Sozlamalar",
    });

    return res.status(200).send(settings);
  } catch (err) {
    return res.status(500).send({ message: "Sozlamalarni yangilashda xatolik yuz berdi." });
  }
};
