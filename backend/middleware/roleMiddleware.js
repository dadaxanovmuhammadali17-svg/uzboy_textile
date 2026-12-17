const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).send({ message: "Avtorizatsiyadan o‘tilmagan." });
    }

    const userRole = String(req.user.role || "").toLowerCase();
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).send({
        message: "Sizda ushbu amalni bajarish uchun ruxsat yo‘q.",
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
