const express = require("express");
const router = express.Router();
const salaryController = require("../controller/salaryController");
const salaryPaymentController = require("../controller/salaryPaymentController");
const salaryRequestController = require("../controller/salaryRequestController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/salaries:
 *   get:
 *     summary: Xodimlarning oylik ish haqi hisobotini olish
 *     tags: [Salaries]
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: includeInactive
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Oylik ish haqi hisoboti
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/SalarySummary"
 *                 payments:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/SalaryPayment"
 *                 month:
 *                   type: string
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", salaryController.getSalaries);

/**
 * @swagger
 * /api/salaries/pay:
 *   post:
 *     summary: Xodimga ish haqi yoki avans to‘lash
 *     tags: [Salaries]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [employeeId, amount]
 *             properties:
 *               employeeId:
 *                 type: integer
 *               amount:
 *                 type: number
 *               paymentType:
 *                 type: string
 *                 enum: [oylik, haftalik, avans, salary, weekly, advance]
 *               paymentMethod:
 *                 type: string
 *                 enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank]
 *               paymentDate:
 *                 type: string
 *                 format: date
 *               month:
 *                 type: string
 *                 example: "2026-12"
 *               notes:
 *                 type: string
 *               forceAsRequest:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: To‘lov amalga oshirildi yoki tasdiqlash so‘rovi yaratildi
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.post("/pay", salaryPaymentController.createSalaryPayment);

/**
 * @swagger
 * /api/salaries/recalculate:
 *   post:
 *     summary: Tanlangan oy uchun barcha ish haqlarini qayta hisoblash
 *     tags: [Salaries]
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               month:
 *                 type: string
 *                 example: "2026-12"
 *     responses:
 *       200:
 *         description: Qayta hisoblandi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 month:
 *                   type: string
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/SalarySummary"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.post("/recalculate", salaryController.recalculateSalaries);

/**
 * @swagger
 * /api/salaries/requests:
 *   get:
 *     summary: Qo‘shimcha pul (avans) so‘rovlarini olish
 *     tags: [Salaries]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [kutilmoqda, tasdiqlandi, rad_etildi, barchasi]
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: So‘rovlar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/SalaryRequest"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/requests", salaryRequestController.getSalaryRequests);

/**
 * @swagger
 * /api/salaries/requests:
 *   post:
 *     summary: Yangi qo‘shimcha pul so‘rovi yaratish
 *     tags: [Salaries]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [employeeId, requestedAmount, reason]
 *             properties:
 *               employeeId:
 *                 type: integer
 *               requestedAmount:
 *                 type: number
 *               reason:
 *                 type: string
 *               month:
 *                 type: string
 *                 example: "2026-12"
 *     responses:
 *       201:
 *         description: So‘rov yaratildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SalaryRequest"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.post("/requests", salaryRequestController.createSalaryRequest);

/**
 * @swagger
 * /api/salaries/requests/{id}/approve:
 *   post:
 *     summary: Qo‘shimcha pul so‘rovini tasdiqlash
 *     tags: [Salaries]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               approvedAmount:
 *                 type: number
 *               paymentMethod:
 *                 type: string
 *                 enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank]
 *     responses:
 *       200:
 *         description: So‘rov tasdiqlandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SalaryRequest"
 *       400:
 *         description: So‘rov allaqachon ko‘rib chiqilgan
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: So‘rov topilmadi
 */
router.post("/requests/:id/approve", salaryRequestController.approveSalaryRequest);

/**
 * @swagger
 * /api/salaries/requests/{id}/reject:
 *   post:
 *     summary: Qo‘shimcha pul so‘rovini rad etish
 *     tags: [Salaries]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: So‘rov rad etildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SalaryRequest"
 *       400:
 *         description: So‘rov allaqachon ko‘rib chiqilgan
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: So‘rov topilmadi
 */
router.post("/requests/:id/reject", salaryRequestController.rejectSalaryRequest);

/**
 * @swagger
 * /api/salaries/{id}:
 *   get:
 *     summary: Ish haqi yozuvini ID bo‘yicha olish
 *     tags: [Salaries]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ish haqi yozuvi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Salary"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Ish haqi yozuvi topilmadi
 */
router.get("/:id", salaryController.getSalaryById);

module.exports = router;
