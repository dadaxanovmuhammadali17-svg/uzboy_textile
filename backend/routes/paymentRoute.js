const express = require("express");
const router = express.Router();
const paymentController = require("../controller/paymentController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/payments:
 *   get:
 *     summary: To‘lovlar ro‘yxatini olish
 *     tags: [Payments]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: method
 *         schema:
 *           type: string
 *           enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank, barchasi]
 *       - in: query
 *         name: paymentMethod
 *         schema:
 *           type: string
 *       - in: query
 *         name: customerId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: serviceId
 *         schema:
 *           type: integer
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
 *         name: includeReversed
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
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
 *                     $ref: "#/components/schemas/Payment"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", paymentController.getPayments);

/**
 * @swagger
 * /api/payments/{id}:
 *   get:
 *     summary: To‘lov ma’lumotini ID bo‘yicha olish
 *     tags: [Payments]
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
 *               $ref: "#/components/schemas/Payment"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: To‘lov topilmadi
 */
router.get("/:id", paymentController.getPaymentById);

/**
 * @swagger
 * /api/payments:
 *   post:
 *     summary: Yangi to‘lov qabul qilish
 *     tags: [Payments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [serviceId, amount, paymentMethod]
 *             properties:
 *               serviceId:
 *                 type: integer
 *               customerId:
 *                 type: integer
 *               amount:
 *                 type: number
 *               paymentMethod:
 *                 type: string
 *                 enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank]
 *               paymentDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *               idempotencyKey:
 *                 type: string
 *     responses:
 *       201:
 *         description: To‘lov qabul qilindi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Payment"
 *       400:
 *         description: Validatsiya yoki qarz chegarasi xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Buyurtma topilmadi
 *       409:
 *         description: Takroriy to‘lov aniqlandi
 */
router.post("/", paymentController.createPayment);

/**
 * @swagger
 * /api/payments/{id}/reverse:
 *   post:
 *     summary: To‘lovni bekor qilish (tarixni saqlagan holda)
 *     tags: [Payments]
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
 *                   $ref: "#/components/schemas/Payment"
 *       400:
 *         description: To‘lov allaqachon bekor qilingan
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: To‘lov topilmadi
 */
router.post("/:id/reverse", paymentController.reversePayment);

/**
 * @swagger
 * /api/payments/{id}:
 *   delete:
 *     summary: To‘lovni bekor qilish (DELETE orqali)
 *     tags: [Payments]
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
 *         description: To‘lov topilmadi
 */
router.delete("/:id", paymentController.reversePayment);

module.exports = router;
