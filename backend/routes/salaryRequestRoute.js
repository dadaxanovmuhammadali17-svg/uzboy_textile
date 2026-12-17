const express = require("express");
const router = express.Router();
const salaryRequestController = require("../controller/salaryRequestController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/salary-requests:
 *   get:
 *     summary: Barcha qo‘shimcha pul so‘rovlarini olish
 *     tags: [SalaryRequests]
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
router.get("/", salaryRequestController.getSalaryRequests);

/**
 * @swagger
 * /api/salary-requests/{id}:
 *   get:
 *     summary: So‘rovni ID bo‘yicha olish
 *     tags: [SalaryRequests]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: So‘rov topildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SalaryRequest"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: So‘rov topilmadi
 */
router.get("/:id", salaryRequestController.getSalaryRequestById);

/**
 * @swagger
 * /api/salary-requests:
 *   post:
 *     summary: Yangi qo‘shimcha pul so‘rovini yaratish
 *     tags: [SalaryRequests]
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
router.post("/", salaryRequestController.createSalaryRequest);

/**
 * @swagger
 * /api/salary-requests/{id}/approve:
 *   post:
 *     summary: So‘rovni tasdiqlash
 *     tags: [SalaryRequests]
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
router.post("/:id/approve", salaryRequestController.approveSalaryRequest);

/**
 * @swagger
 * /api/salary-requests/{id}/reject:
 *   post:
 *     summary: So‘rovni rad etish
 *     tags: [SalaryRequests]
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
router.post("/:id/reject", salaryRequestController.rejectSalaryRequest);

module.exports = router;
