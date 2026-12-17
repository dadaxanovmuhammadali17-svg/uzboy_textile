const express = require("express");
const router = express.Router();
const dashboardController = require("../controller/dashboardController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Boshqaruv paneli uchun KPI va grafiklarni olish
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Boshqaruv paneli ma’lumotlari
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/DashboardOverview"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", dashboardController.getOverview);

module.exports = router;
