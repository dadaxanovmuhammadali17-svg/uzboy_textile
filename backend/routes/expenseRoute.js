const express = require("express");
const router = express.Router();
const expenseController = require("../controller/expenseController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/expenses:
 *   get:
 *     summary: Xarajatlar ro‘yxati va kunlik/oylik jami summalarni olish
 *     tags: [Expenses]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [ovqatlanish, suv, elektr_energiyasi, transport, ijara, jihozlar, boshqa, barchasi]
 *       - in: query
 *         name: paymentMethod
 *         schema:
 *           type: string
 *           enum: [naqd, plastik_karta, bank_otkazmasi, barchasi]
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
 *         description: Xarajatlar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Expense"
 *                 dailyTotal:
 *                   type: number
 *                 monthlyTotal:
 *                   type: number
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", expenseController.getExpenses);

/**
 * @swagger
 * /api/expenses/{id}:
 *   get:
 *     summary: Xarajatni ID bo‘yicha olish
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Xarajat topildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Expense"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xarajat topilmadi
 */
router.get("/:id", expenseController.getExpenseById);

/**
 * @swagger
 * /api/expenses:
 *   post:
 *     summary: Yangi xarajat kiritish
 *     tags: [Expenses]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [category, amount, recipient, reason, paymentMethod]
 *             properties:
 *               category:
 *                 type: string
 *                 enum: [ovqatlanish, suv, elektr_energiyasi, transport, ijara, jihozlar, boshqa, lunch, water, electricity, rent, equipment, other]
 *               amount:
 *                 type: number
 *               recipient:
 *                 type: string
 *               reason:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank]
 *               expenseDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Xarajat kiritildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Expense"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.post("/", expenseController.createExpense);

/**
 * @swagger
 * /api/expenses/{id}:
 *   put:
 *     summary: Xarajat ma’lumotlarini yangilash
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               category:
 *                 type: string
 *                 enum: [ovqatlanish, suv, elektr_energiyasi, transport, ijara, jihozlar, boshqa, lunch, water, electricity, rent, equipment, other]
 *               amount:
 *                 type: number
 *               recipient:
 *                 type: string
 *               reason:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [naqd, plastik_karta, bank_otkazmasi, cash, card, bank]
 *               expenseDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Xarajat yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Expense"
 *       400:
 *         description: Validatsiya xatosi yoki bekor qilingan xarajat
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xarajat topilmadi
 */
router.put("/:id", expenseController.updateExpense);

/**
 * @swagger
 * /api/expenses/{id}:
 *   delete:
 *     summary: Xarajatni bekor qilish (tarixni saqlagan holda)
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Xarajat bekor qilindi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 expense:
 *                   $ref: "#/components/schemas/Expense"
 *       400:
 *         description: Xarajat allaqachon bekor qilingan
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xarajat topilmadi
 */
router.delete("/:id", expenseController.deleteExpense);

module.exports = router;
