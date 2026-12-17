const express = require("express");
const router = express.Router();
const salaryPaymentController = require("../controller/salaryPaymentController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/salary-payments:
 *   get:
 *     summary: Ish haqi to‘lovlari tarixini olish
 *     tags: [SalaryPayments]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: paymentType
 *         schema:
 *           type: string
 *           enum: [oylik, haftalik, avans, barchasi]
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
 *     responses:
 *       200:
 *         description: To‘lovlar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/SalaryPayment"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", salaryPaymentController.getSalaryPayments);

/**
 * @swagger
 * /api/salary-payments/{id}:
 *   get:
 *     summary: Ish haqi to‘lovini ID bo‘yicha olish
 *     tags: [SalaryPayments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: To‘lov topildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SalaryPayment"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Ish haqi to‘lovi topilmadi
 */
router.get("/:id", salaryPaymentController.getSalaryPaymentById);

/**
 * @swagger
 * /api/salary-payments:
 *   post:
 *     summary: Yangi ish haqi to‘lovini yaratish
 *     tags: [SalaryPayments]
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
 *               paymentMethod:
 *                 type: string
 *                 enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank]
 *               paymentDate:
 *                 type: string
 *                 format: date
 *               paymentType:
 *                 type: string
 *                 enum: [oylik, haftalik, avans, salary, weekly, advance]
 *               month:
 *                 type: string
 *                 example: "2026-12"
 *               notes:
 *                 type: string
 *               forceAsRequest:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: To‘lov yaratildi yoki tasdiqlash so‘rovi yaratildi
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.post("/", salaryPaymentController.createSalaryPayment);

/**
 * @swagger
 * /api/salary-payments/{id}/reverse:
 *   post:
 *     summary: Ish haqi to‘lovini bekor qilish
 *     tags: [SalaryPayments]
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
 *         description: To‘lov bekor qilindi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 payment:
 *                   $ref: "#/components/schemas/SalaryPayment"
 *       400:
 *         description: To‘lov allaqachon bekor qilingan
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Ish haqi to‘lovi topilmadi
 */
router.post("/:id/reverse", salaryPaymentController.reverseSalaryPayment);

/**
 * @swagger
 * /api/salary-payments/{id}:
 *   delete:
 *     summary: Ish haqi to‘lovini bekor qilish (DELETE orqali)
 *     tags: [SalaryPayments]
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
 *         description: To‘lov bekor qilindi
 *       400:
 *         description: To‘lov allaqachon bekor qilingan
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Ish haqi to‘lovi topilmadi
 */
router.delete("/:id", salaryPaymentController.reverseSalaryPayment);

module.exports = router;
