const jwt = require("jsonwebtoken");
const { User } = require("../models");

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).send({
        message: "Avtorizatsiya tokeni taqdim etilmagan.",
      });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).send({
        message: "Avtorizatsiya tokeni yaroqsiz.",
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).send({
        message: "Server konfiguratsiyasi xatosi.",
      });
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return res.status(401).send({
        message: "Foydalanuvchi topilmadi.",
      });
    }

    if (!user.isActive) {
      return res.status(403).send({
        message: "Sizning hisobingiz faol emas. Administratorga murojaat qiling.",
      });
    }

    req.user = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      permissions: user.permissions || [],
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).send({ message: "Sessiya muddati tugagan. Qayta kiring." });
    }
    return res.status(401).send({ message: "Token yaroqsiz yoki noto‘g‘ri." });
  }
};

module.exports = verifyToken;
