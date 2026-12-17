const express = require("express");
const router = express.Router();
const reportController = require("../controller/reportController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/reports:
 *   get:
 *     summary: Umumiy moliyaviy va operatsion hisobotlarni olish
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *     responses:
 *       200:
 *         description: Hisobot ma’lumotlari
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ReportResponse"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", reportController.getReports);

/**
 * @swagger
 * /api/reports/export:
 *   get:
 *     summary: Hisobotni CSV (Excel) formatida yuklab olish
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *     responses:
 *       200:
 *         description: CSV fayl
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/export", reportController.exportReport);

module.exports = router;
