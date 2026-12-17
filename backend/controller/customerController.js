const { Op } = require("sequelize");
const { Customer, Service, Payment, User } = require("../models");
const { validateCustomer } = require("../validations/customerValidation");
const {
  parseBooleanQuery,
  logActivity,
  formatServiceResponse,
  formatPaymentResponse,
} = require("../utils/helpers");

const enrichCustomer = (customer, services = [], payments = []) => {
  const plain = customer.toJSON ? customer.toJSON() : { ...customer };
  const validServices = services.filter((s) => s.status !== "bekor_qilindi");
  const totalAmount = validServices.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0);
  const activePayments = payments.filter((p) => !p.isReversed);
  const totalPaid = activePayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const remainingDebt = validServices.reduce(
    (sum, s) => sum + Number(s.remainingAmount || 0),
    0
  );

  return {
    ...plain,
    note: plain.notes || "",
    status: plain.isActive ? "faol" : "nofaol",
    ordersCount: services.length,
    totalAmount,
    totalPaid,
    remainingDebt,
  };
};

exports.getCustomers = async (req, res) => {
  try {
    const { search, status, debtOnly, sortBy, page, limit } = req.query;
    const where = {};

    if (search) {
      const q = search.trim();
      where[Op.or] = [
        { fullName: { [Op.iLike]: `%${q}%` } },
        { phone: { [Op.iLike]: `%${q}%` } },
        { companyName: { [Op.iLike]: `%${q}%` } },
      ];
    }

    if (status && status !== "barchasi") {
      where.isActive = status === "faol" || status === "true";
    }

    const customers = await Customer.findAll({
      where,
      include: [
        { model: Service, as: "services" },
        { model: Payment, as: "payments" },
      ],
      order: [["id", "DESC"]],
    });

    let list = customers.map((c) => enrichCustomer(c, c.services, c.payments));

    if (parseBooleanQuery(debtOnly)) {
      list = list.filter((c) => c.remainingDebt > 0);
    }

    if (sortBy === "debt_desc") {
      list.sort((a, b) => b.remainingDebt - a.remainingDebt);
    } else if (sortBy === "name_asc") {
      list.sort((a, b) => a.fullName.localeCompare(b.fullName));
    } else {
      list.sort((a, b) => b.id - a.id);
    }

    const total = list.length;
    if (page && limit) {
      const p = Math.max(1, Number(page));
      const l = Math.max(1, Number(limit));
      list = list.slice((p - 1) * l, p * l);
    }

    return res.status(200).send({ items: list, total });
  } catch (err) {
    return res.status(500).send({ message: "Mijozlarni olishda xatolik yuz berdi." });
  }
};

exports.getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id, {
      include: [
        {
          model: Service,
          as: "services",
          include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
        },
        {
          model: Payment,
          as: "payments",
          where: { isReversed: false },
          required: false,
          include: [
            { model: Service, as: "service", attributes: ["id", "orderNumber", "clothingType", "brandName"] },
            { model: User, as: "creator", attributes: ["id", "fullName"] },
          ],
        },
      ],
    });

    if (!customer) {
      return res.status(404).send({ message: "Mijoz topilmadi." });
    }

    const enriched = enrichCustomer(customer, customer.services, customer.payments);
    const orders = [...(customer.services || [])]
      .sort((a, b) => b.id - a.id)
      .map(formatServiceResponse);
    const payments = [...(customer.payments || [])]
      .sort((a, b) => b.id - a.id)
      .map(formatPaymentResponse);

    return res.status(200).send({
      ...enriched,
      orders,
      payments,
    });
  } catch (err) {
    return res.status(500).send({ message: "Mijoz ma’lumotlarini olishda xatolik yuz berdi." });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const { error, value } = validateCustomer(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const isActive =
      value.isActive !== undefined
        ? value.isActive
        : value.status
        ? value.status === "faol"
        : true;

    const created = await Customer.create({
      fullName: value.fullName,
      phone: value.phone,
      companyName: value.companyName || "",
      address: value.address || "",
      notes: value.notes !== undefined ? value.notes || "" : value.note || "",
      isActive,
    });

    await logActivity({
      user: req.user,
      action: `Yangi mijoz qo‘shdi (${created.fullName})`,
      module: "Mijozlar",
    });

    return res.status(201).send(enrichCustomer(created, [], []));
  } catch (err) {
    return res.status(500).send({ message: "Mijoz yaratishda xatolik yuz berdi." });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const { error, value } = validateCustomer(req.body, true);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const customer = await Customer.findByPk(req.params.id, {
      include: [
        { model: Service, as: "services" },
        { model: Payment, as: "payments" },
      ],
    });

    if (!customer) {
      return res.status(404).send({ message: "Mijoz topilmadi." });
    }

    const updateData = {};
    if (value.fullName !== undefined) updateData.fullName = value.fullName;
    if (value.phone !== undefined) updateData.phone = value.phone;
    if (value.companyName !== undefined) updateData.companyName = value.companyName || "";
    if (value.address !== undefined) updateData.address = value.address || "";
    if (value.notes !== undefined) updateData.notes = value.notes || "";
    else if (value.note !== undefined) updateData.notes = value.note || "";

    if (value.isActive !== undefined) {
      updateData.isActive = value.isActive;
    } else if (value.status !== undefined) {
      updateData.isActive = value.status === "faol";
    }

    await customer.update(updateData);

    await logActivity({
      user: req.user,
      action: `Mijoz ma’lumotlarini yangiladi (${customer.fullName})`,
      module: "Mijozlar",
    });

    return res
      .status(200)
      .send(enrichCustomer(customer, customer.services, customer.payments));
  } catch (err) {
    return res.status(500).send({ message: "Mijozni yangilashda xatolik yuz berdi." });
  }
};

exports.toggleCustomerStatus = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id, {
      include: [
        { model: Service, as: "services" },
        { model: Payment, as: "payments" },
      ],
    });

    if (!customer) {
      return res.status(404).send({ message: "Mijoz topilmadi." });
    }

    await customer.update({ isActive: !customer.isActive });

    await logActivity({
      user: req.user,
      action: `Mijoz holatini o‘zgartirdi (${customer.fullName} → ${customer.isActive ? "faol" : "nofaol"})`,
      module: "Mijozlar",
    });

    return res
      .status(200)
      .send(enrichCustomer(customer, customer.services, customer.payments));
  } catch (err) {
    return res.status(500).send({ message: "Mijoz holatini o‘zgartirishda xatolik yuz berdi." });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).send({ message: "Mijoz topilmadi." });
    }

    await customer.update({ isActive: false });

    await logActivity({
      user: req.user,
      action: `Mijozni faolsizlantirdi (${customer.fullName})`,
      module: "Mijozlar",
    });

    return res.status(200).send({
      message: "Mijoz faolsizlantirildi.",
      customer: enrichCustomer(customer, [], []),
    });
  } catch (err) {
    return res.status(500).send({ message: "Mijozni o‘chirishda xatolik yuz berdi." });
  }
};
