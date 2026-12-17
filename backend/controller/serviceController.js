const { Op } = require("sequelize");
const { sequelize, Service, Customer, Payment, User } = require("../models");
const {
  validateService,
  validateServiceStatus,
} = require("../validations/serviceValidation");
const {
  SERVICE_STATUS_MAP,
  normalizeEnum,
  parseBooleanQuery,
  logActivity,
  formatServiceResponse,
  formatPaymentResponse,
} = require("../utils/helpers");

const generateOrderNumber = async (transaction) => {
  const year = new Date().getFullYear();
  const maxId = (await Service.max("id", { transaction })) || 0;
  return `XB-${year}-${String(maxId + 1).padStart(3, "0")}`;
};

exports.getServices = async (req, res) => {
  try {
    const {
      search,
      customerId,
      status,
      debtOnly,
      overdueOnly,
      dateFrom,
      dateTo,
      deadlineTo,
      page,
      limit,
    } = req.query;

    const where = {};

    if (customerId && customerId !== "barchasi") {
      where.customerId = Number(customerId);
    }

    if (status && status !== "barchasi") {
      where.status = normalizeEnum(SERVICE_STATUS_MAP, status);
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt[Op.gte] = new Date(`${dateFrom}T00:00:00`);
      if (dateTo) where.createdAt[Op.lte] = new Date(`${dateTo}T23:59:59`);
    }

    if (deadlineTo) {
      where.deadline = { [Op.lte]: deadlineTo };
    }

    const services = await Service.findAll({
      where,
      include: [
        { model: Customer, as: "customer" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    });

    let list = services.map(formatServiceResponse);

    if (search) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.orderNumber.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.clothingType.toLowerCase().includes(q) ||
          s.brandName.toLowerCase().includes(q)
      );
    }

    if (parseBooleanQuery(debtOnly)) {
      list = list.filter(
        (s) => s.remainingDebt > 0 && s.status !== "bekor_qilindi"
      );
    }

    if (parseBooleanQuery(overdueOnly)) {
      list = list.filter((s) => s.isOverdue);
    }

    const total = list.length;
    if (page && limit) {
      const p = Math.max(1, Number(page));
      const l = Math.max(1, Number(limit));
      list = list.slice((p - 1) * l, p * l);
    }

    return res.status(200).send({ items: list, total });
  } catch (err) {
    return res.status(500).send({ message: "Xizmat buyurtmalarini olishda xatolik yuz berdi." });
  }
};

exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id, {
      include: [
        { model: Customer, as: "customer" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
        {
          model: Payment,
          as: "payments",
          where: { isReversed: false },
          required: false,
          include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
        },
      ],
    });

    if (!service) {
      return res.status(404).send({ message: "Xizmat buyurtmasi topilmadi." });
    }

    const formatted = formatServiceResponse(service);
    const payments = [...(service.payments || [])]
      .sort((a, b) => b.id - a.id)
      .map((p) =>
        formatPaymentResponse({
          ...p.toJSON(),
          customer: service.customer,
          service,
          creator: p.creator,
        })
      );

    return res.status(200).send({
      ...formatted,
      customer: service.customer,
      payments,
    });
  } catch (err) {
    return res.status(500).send({ message: "Xizmat buyurtmasini olishda xatolik yuz berdi." });
  }
};

exports.createService = async (req, res) => {
  try {
    const { error, value } = validateService(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const customer = await Customer.findByPk(value.customerId);
    if (!customer) {
      return res.status(404).send({ message: "Tanlangan mijoz topilmadi." });
    }

    const quantity = Number(value.quantity);
    const unitPrice = Number(value.unitPrice);
    const discount = Number(value.discount || 0);
    const grossAmount = quantity * unitPrice;

    if (discount > grossAmount) {
      return res.status(400).send({
        message: "Chegirma umumiy summadan katta bo‘lishi mumkin emas.",
      });
    }

    const totalAmount = Number((grossAmount - discount).toFixed(2));
    const initialStatus = value.status
      ? normalizeEnum(SERVICE_STATUS_MAP, value.status)
      : "yangi";

    const created = await sequelize.transaction(async (t) => {
      const orderNumber = await generateOrderNumber(t);
      const service = await Service.create(
        {
          orderNumber,
          customerId: customer.id,
          clothingType: value.clothingType,
          brandName: value.brandName,
          quantity,
          unitPrice,
          discount,
          totalAmount,
          paidAmount: 0,
          remainingAmount: totalAmount,
          deadline: value.deadline,
          status: initialStatus,
          notes: value.notes !== undefined ? value.notes || "" : value.note || "",
          timeline: [
            {
              status: initialStatus,
              date: new Date().toISOString(),
              by: req.user.fullName,
            },
          ],
          createdBy: req.user.id,
        },
        { transaction: t }
      );

      await logActivity(
        {
          user: req.user,
          action: `Yangi xizmat buyurtmasi ochdi (${orderNumber} — ${service.clothingType})`,
          module: "Xizmat buyurtmalari",
        },
        t
      );

      return service;
    });

    const fullService = await Service.findByPk(created.id, {
      include: [
        { model: Customer, as: "customer" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(201).send(formatServiceResponse(fullService));
  } catch (err) {
    return res.status(500).send({ message: "Xizmat buyurtmasi yaratishda xatolik yuz berdi." });
  }
};

exports.updateService = async (req, res) => {
  try {
    const { error, value } = validateService(req.body, true);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const service = await Service.findByPk(req.params.id);
    if (!service) {
      return res.status(404).send({ message: "Xizmat buyurtmasi topilmadi." });
    }

    if (value.customerId !== undefined) {
      const customer = await Customer.findByPk(value.customerId);
      if (!customer) {
        return res.status(404).send({ message: "Mijoz topilmadi." });
      }
    }

    const quantity = Number(value.quantity ?? service.quantity);
    const unitPrice = Number(value.unitPrice ?? service.unitPrice);
    const discount = Number(value.discount ?? service.discount);
    const grossAmount = quantity * unitPrice;

    if (discount > grossAmount) {
      return res.status(400).send({
        message: "Chegirma umumiy summadan katta bo‘lishi mumkin emas.",
      });
    }

    const totalAmount = Number((grossAmount - discount).toFixed(2));
    const paidAmount = Number(service.paidAmount || 0);

    if (totalAmount < paidAmount) {
      return res.status(400).send({
        message: "Yangi jami summa allaqachon to‘langan summadan kam bo‘lishi mumkin emas.",
      });
    }

    const remainingAmount = Number((totalAmount - paidAmount).toFixed(2));

    const updateData = {
      customerId: value.customerId ?? service.customerId,
      clothingType: value.clothingType ?? service.clothingType,
      brandName: value.brandName ?? service.brandName,
      quantity,
      unitPrice,
      discount,
      totalAmount,
      remainingAmount,
      deadline: value.deadline ?? service.deadline,
    };

    if (value.notes !== undefined) updateData.notes = value.notes || "";
    else if (value.note !== undefined) updateData.notes = value.note || "";

    await service.update(updateData);

    await logActivity({
      user: req.user,
      action: `Buyurtma ma’lumotlarini yangiladi (${service.orderNumber})`,
      module: "Xizmat buyurtmalari",
    });

    const refreshed = await Service.findByPk(service.id, {
      include: [
        { model: Customer, as: "customer" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(200).send(formatServiceResponse(refreshed));
  } catch (err) {
    return res.status(500).send({ message: "Buyurtmani yangilashda xatolik yuz berdi." });
  }
};

exports.updateServiceStatus = async (req, res) => {
  try {
    const { error, value } = validateServiceStatus(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const service = await Service.findByPk(req.params.id);
    if (!service) {
      return res.status(404).send({ message: "Xizmat buyurtmasi topilmadi." });
    }

    const nextStatus = normalizeEnum(SERVICE_STATUS_MAP, value.status);

    if (nextStatus === "bekor_qilindi" && Number(service.paidAmount) > 0) {
      return res.status(400).send({
        message: "To‘lov qabul qilingan buyurtmani bekor qilishdan oldin to‘lovlarni qaytaring.",
      });
    }

    const timeline = Array.isArray(service.timeline) ? [...service.timeline] : [];
    timeline.push({
      status: nextStatus,
      date: new Date().toISOString(),
      by: req.user.fullName,
    });

    await service.update({ status: nextStatus, timeline });

    await logActivity({
      user: req.user,
      action: `Buyurtma holatini o‘zgartirdi (${service.orderNumber} → ${nextStatus})`,
      module: "Xizmat buyurtmalari",
    });

    const refreshed = await Service.findByPk(service.id, {
      include: [
        { model: Customer, as: "customer" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(200).send(formatServiceResponse(refreshed));
  } catch (err) {
    return res.status(500).send({ message: "Buyurtma holatini yangilashda xatolik yuz berdi." });
  }
};

exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) {
      return res.status(404).send({ message: "Xizmat buyurtmasi topilmadi." });
    }

    if (Number(service.paidAmount) > 0) {
      return res.status(400).send({
        message: "Moliyaviy tarixga ega buyurtma o‘chirilmaydi. Avval to‘lovlarni bekor qiling.",
      });
    }

    const timeline = Array.isArray(service.timeline) ? [...service.timeline] : [];
    timeline.push({
      status: "bekor_qilindi",
      date: new Date().toISOString(),
      by: req.user.fullName,
    });

    await service.update({ status: "bekor_qilindi", timeline });

    await logActivity({
      user: req.user,
      action: `Buyurtmani bekor qildi (${service.orderNumber})`,
      module: "Xizmat buyurtmalari",
    });

    return res.status(200).send({
      message: "Buyurtma bekor qilindi.",
      service: formatServiceResponse(service),
    });
  } catch (err) {
    return res.status(500).send({ message: "Buyurtmani bekor qilishda xatolik yuz berdi." });
  }
};
