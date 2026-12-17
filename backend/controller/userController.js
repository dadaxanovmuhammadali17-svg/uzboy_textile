const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const { User } = require("../models");
const {
  validateCreateUser,
  validateUpdateUser,
} = require("../validations/userValidation");
const { ROLE_MAP, normalizeEnum, logActivity } = require("../utils/helpers");

exports.getUsers = async (req, res) => {
  try {
    const { search, role, status } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { fullName: { [Op.iLike]: `%${search.trim()}%` } },
        { username: { [Op.iLike]: `%${search.trim()}%` } },
        { phone: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    if (role && role !== "barchasi") {
      where.role = normalizeEnum(ROLE_MAP, role);
    }

    if (status && status !== "barchasi") {
      where.isActive = status === "faol" || status === "true";
    }

    const users = await User.findAll({
      where,
      order: [["id", "ASC"]],
    });

    return res.status(200).send({
      items: users.map((u) => u.toJSON()),
      total: users.length,
    });
  } catch (err) {
    return res.status(500).send({ message: "Foydalanuvchilarni olishda xatolik yuz berdi." });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).send({ message: "Foydalanuvchi topilmadi." });
    }
    return res.status(200).send(user.toJSON());
  } catch (err) {
    return res.status(500).send({ message: "Foydalanuvchini olishda xatolik yuz berdi." });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { error, value } = validateCreateUser(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const existing = await User.findOne({ where: { username: value.username } });
    if (existing) {
      return res.status(409).send({ message: "Ushbu login allaqachon band qilingan." });
    }

    const normalizedRole = normalizeEnum(ROLE_MAP, value.role);
    const hashedPassword = await bcrypt.hash(value.password, 10);
    const isActive =
      value.isActive !== undefined
        ? value.isActive
        : value.status
        ? value.status === "faol"
        : true;

    const defaultPermissions =
      normalizedRole === "SuperAdmin"
        ? ["all"]
        : ["customers", "services", "payments", "employees", "attendance", "expenses", "cash", "reports"];

    const created = await User.create({
      fullName: value.fullName,
      username: value.username,
      phone: value.phone || "",
      password: hashedPassword,
      role: normalizedRole,
      isActive,
      permissions: value.permissions || defaultPermissions,
    });

    await logActivity({
      user: req.user,
      action: `Yangi foydalanuvchi yaratdi (${created.fullName} — ${created.role})`,
      module: "Foydalanuvchilar",
    });

    return res.status(201).send(created.toJSON());
  } catch (err) {
    return res.status(500).send({ message: "Foydalanuvchi yaratishda xatolik yuz berdi." });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { error, value } = validateUpdateUser(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).send({ message: "Foydalanuvchi topilmadi." });
    }

    if (value.username && value.username !== user.username) {
      const duplicate = await User.findOne({
        where: { username: value.username, id: { [Op.ne]: user.id } },
      });
      if (duplicate) {
        return res.status(409).send({ message: "Ushbu login allaqachon band qilingan." });
      }
    }

    const updateData = {};
    if (value.fullName !== undefined) updateData.fullName = value.fullName;
    if (value.username !== undefined) updateData.username = value.username;
    if (value.phone !== undefined) updateData.phone = value.phone || "";
    if (value.role !== undefined) updateData.role = normalizeEnum(ROLE_MAP, value.role);
    if (value.permissions !== undefined) updateData.permissions = value.permissions;

    if (value.isActive !== undefined) {
      updateData.isActive = value.isActive;
    } else if (value.status !== undefined) {
      updateData.isActive = value.status === "faol";
    }

    if (value.password) {
      updateData.password = await bcrypt.hash(value.password, 10);
    }

    await user.update(updateData);

    await logActivity({
      user: req.user,
      action: `Foydalanuvchi ma’lumotlarini yangiladi (${user.fullName})`,
      module: "Foydalanuvchilar",
    });

    return res.status(200).send(user.toJSON());
  } catch (err) {
    return res.status(500).send({ message: "Foydalanuvchini yangilashda xatolik yuz berdi." });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).send({ message: "Foydalanuvchi topilmadi." });
    }

    if (user.id === req.user.id && user.isActive) {
      return res.status(400).send({
        message: "O‘z hisobingizni faolsizlantira olmaysiz.",
      });
    }

    await user.update({ isActive: !user.isActive });

    await logActivity({
      user: req.user,
      action: `Foydalanuvchi holatini o‘zgartirdi (${user.fullName} → ${user.isActive ? "faol" : "nofaol"})`,
      module: "Foydalanuvchilar",
    });

    return res.status(200).send(user.toJSON());
  } catch (err) {
    return res.status(500).send({ message: "Holatni o‘zgartirishda xatolik yuz berdi." });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).send({ message: "Foydalanuvchi topilmadi." });
    }

    if (user.id === req.user.id) {
      return res.status(400).send({ message: "O‘zingizni o‘chira olmaysiz." });
    }

    if (user.role === "SuperAdmin") {
      const superCount = await User.count({
        where: { role: "SuperAdmin", isActive: true },
      });
      if (superCount <= 1 && user.isActive) {
        return res.status(400).send({
          message: "Oxirgi faol SuperAdmin hisobini o‘chirib bo‘lmaydi.",
        });
      }
    }

    await user.update({ isActive: false });

    await logActivity({
      user: req.user,
      action: `Foydalanuvchini faolsizlantirdi (${user.fullName})`,
      module: "Foydalanuvchilar",
    });

    return res.status(200).send({
      message: "Foydalanuvchi faolsizlantirildi.",
      user: user.toJSON(),
    });
  } catch (err) {
    return res.status(500).send({ message: "Foydalanuvchini o‘chirishda xatolik yuz berdi." });
  }
};
