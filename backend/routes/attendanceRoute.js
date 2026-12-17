const express = require("express");
const router = express.Router();
const attendanceController = require("../controller/attendanceController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/attendance:
 *   get:
 *     summary: Davomat ro‘yxati va oylik statistikani olish
 *     tags: [Attendance]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [keldi, kelmadi, kechikdi, yarim_kun, dam_olish, barchasi]
 *     responses:
 *       200:
 *         description: Davomat ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Attendance"
 *                 stats:
 *                   type: object
 *                   properties:
 *                     workedDays:
 *                       type: integer
 *                     absentDays:
 *                       type: integer
 *                     lateDays:
 *                       type: integer
 *                     halfDays:
 *                       type: integer
 *                     dayOffDays:
 *                       type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", attendanceController.getAttendance);

/**
 * @swagger
 * /api/attendance:
 *   post:
 *     summary: Xodim davomatini belgilash
 *     tags: [Attendance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [employeeId, date, status]
 *             properties:
 *               employeeId:
 *                 type: integer
 *               date:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [keldi, kelmadi, kechikdi, yarim_kun, dam_olish]
 *               notes:
 *                 type: string
 *               overwrite:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Mavjud davomat yangilandi (overwrite=true)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Attendance"
 *       201:
 *         description: Davomat saqlandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Attendance"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 *       409:
 *         description: Ushbu sanada davomat allaqachon kiritilgan
 */
router.post("/", attendanceController.recordAttendance);

/**
 * @swagger
 * /api/attendance/{id}:
 *   put:
 *     summary: Davomat yozuvini tahrirlash
 *     tags: [Attendance]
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
 *               employeeId:
 *                 type: integer
 *               date:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [keldi, kelmadi, kechikdi, yarim_kun, dam_olish]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Davomat yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Attendance"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Davomat yozuvi topilmadi
 *       409:
 *         description: Tanlangan sana va xodim uchun davomat allaqachon mavjud
 */
router.put("/:id", attendanceController.updateAttendance);

/**
 * @swagger
 * /api/attendance/{id}:
 *   delete:
 *     summary: Davomat yozuvini o‘chirish
 *     tags: [Attendance]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Davomat o‘chirildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/MessageResponse"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Davomat yozuvi topilmadi
 */
router.delete("/:id", attendanceController.deleteAttendance);

module.exports = router;
