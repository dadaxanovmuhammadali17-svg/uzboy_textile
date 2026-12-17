const express = require("express");
const router = express.Router();
const settingController = require("../controller/settingController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

/**
 * @swagger
 * /api/settings:
 *   get:
 *     summary: Korxona sozlamalarini olish
 *     tags: [Settings]
 *     responses:
 *       200:
 *         description: Sozlamalar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Setting"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", verifyToken, authorizeRoles("SuperAdmin", "Admin"), settingController.getSettings);

/**
 * @swagger
 * /api/settings:
 *   put:
 *     summary: Korxona sozlamalarini yangilash (faqat SuperAdmin)
 *     tags: [Settings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               companyName:
 *                 type: string
 *               companyPhone:
 *                 type: string
 *               currency:
 *                 type: string
 *               workingDaysPerMonth:
 *                 type: integer
 *               workSchedule:
 *                 type: string
 *               restDays:
 *                 type: string
 *               standardWorkHours:
 *                 type: string
 *               dailySalaryMethod:
 *                 type: string
 *               overtimeMultiplier:
 *                 type: number
 *               lateMultiplier:
 *                 type: number
 *               halfDayRatio:
 *                 type: number
 *     responses:
 *       200:
 *         description: Sozlamalar yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Setting"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.put("/", verifyToken, authorizeRoles("SuperAdmin"), settingController.updateSettings);

module.exports = router;
