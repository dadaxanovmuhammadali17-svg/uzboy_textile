const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const {
  validateLogin,
  validateForgotPassword,
  validateUpdateProfile,
} = require("../validations/authValidation");
const { logActivity } = require("../utils/helpers");

exports.login = async (req, res) => {
  try {
    const { error, value } = validateLogin(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const user = await User.findOne({ where: { username: value.username } });
    if (!user) {
      return res.status(401).send({
        message: "Foydalanuvchi nomi yoki parol noto‘g‘ri kiritildi.",
      });
    }

    if (!user.isActive) {
      return res.status(403).send({
        message: "Ushbu foydalanuvchi hisobi faol emas.",
      });
    }

    const isPasswordValid = await bcrypt.compare(value.password, user.password);
    if (!isPasswordValid) {
      return res.status(401).send({
        message: "Foydalanuvchi nomi yoki parol noto‘g‘ri kiritildi.",
      });
    }

    await user.update({ lastLoginAt: new Date() });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    await logActivity({
      user,
      action: `Tizimga kirdi (${user.username})`,
      module: "Avtorizatsiya",
    });

    return res.status(200).send({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return res.status(500).send({ message: "Tizimga kirishda xatolik yuz berdi." });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { error, value } = validateForgotPassword(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const user = await User.findOne({ where: { username: value.username } });
    if (user) {
      await logActivity({
        user,
        action: `Parolni tiklash so‘rovi yubordi (${value.username}, ${value.phone})`,
        module: "Avtorizatsiya",
      });
    }

    return res.status(200).send({
      message:
        "Parolni tiklash so‘rovi qabul qilindi. SuperAdmin tez orada yangi parol taqdim etadi.",
    });
  } catch (err) {
    return res.status(500).send({ message: "So‘rovni bajarishda xatolik yuz berdi." });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).send({ message: "Foydalanuvchi topilmadi." });
    }
    return res.status(200).send(user.toJSON());
  } catch (err) {
    return res.status(500).send({ message: "Profilni olishda xatolik yuz berdi." });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { error, value } = validateUpdateProfile(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).send({ message: "Foydalanuvchi topilmadi." });
    }

    const updateFields = {
      fullName: value.fullName,
      phone: value.phone !== undefined ? value.phone || "" : user.phone,
    };

    if (value.newPassword) {
      if (!value.currentPassword) {
        return res.status(400).send({
          message: "Yangi parol o‘rnatish uchun joriy parolni kiriting.",
        });
      }
      const matches = await bcrypt.compare(value.currentPassword, user.password);
      if (!matches) {
        return res.status(400).send({ message: "Joriy parol noto‘g‘ri." });
      }
      updateFields.password = await bcrypt.hash(value.newPassword, 10);
    }

    await user.update(updateFields);

    await logActivity({
      user,
      action: "Shaxsiy profil ma’lumotlarini yangiladi",
      module: "Sozlamalar",
    });

    return res.status(200).send(user.toJSON());
  } catch (err) {
    return res.status(500).send({ message: "Profilni yangilashda xatolik yuz berdi." });
  }
};

exports.logout = async (req, res) => {
  try {
    await logActivity({
      user: req.user,
      action: `Tizimdan chiqdi (${req.user.username})`,
      module: "Avtorizatsiya",
    });
    return res.status(200).send({ message: "Tizimdan muvaffaqiyatli chiqildi." });
  } catch (err) {
    return res.status(500).send({ message: "Chiqishda xatolik yuz berdi." });
  }
};
