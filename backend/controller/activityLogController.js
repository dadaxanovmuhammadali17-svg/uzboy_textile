const { Op } = require("sequelize");
const { ActivityLog } = require("../models");

exports.getActivityLogs = async (req, res) => {
  try {
    const { search, module, page, limit } = req.query;
    const where = {};

    if (module && module !== "barchasi") {
      where.module = module;
    }

    if (search) {
      const q = search.trim();
      where[Op.or] = [
        { userName: { [Op.iLike]: `%${q}%` } },
        { action: { [Op.iLike]: `%${q}%` } },
        { module: { [Op.iLike]: `%${q}%` } },
        { description: { [Op.iLike]: `%${q}%` } },
      ];
    }

    const logs = await ActivityLog.findAll({
      where,
      order: [["createdAt", "DESC"], ["id", "DESC"]],
    });

    let items = logs.map((log) => {
      const plain = log.toJSON();
      return {
        ...plain,
        user: plain.userName,
        role: plain.userRole,
      };
    });

    const total = items.length;
    if (page && limit) {
      const p = Math.max(1, Number(page));
      const l = Math.max(1, Number(limit));
      items = items.slice((p - 1) * l, p * l);
    }

    return res.status(200).send({ items, total });
  } catch (err) {
    return res.status(500).send({ message: "Faoliyat tarixini olishda xatolik yuz berdi." });
  }
};
