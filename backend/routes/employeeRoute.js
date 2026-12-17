const express = require("express");
const router = express.Router();
const employeeController = require("../controller/employeeController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/employees:
 *   get:
 *     summary: Xodimlar ro‘yxatini olish
 *     tags: [Employees]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [faol, nofaol, barchasi]
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *     responses:
 *       200:
 *         description: Xodimlar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Employee"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", employeeController.getEmployees);

/**
 * @swagger
 * /api/employees/{id}:
 *   get:
 *     summary: Xodim profili, davomat va to‘lov tarixini olish
 *     tags: [Employees]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: "2026-12"
 *     responses:
 *       200:
 *         description: Xodim profili
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: "#/components/schemas/Employee"
 *                 - type: object
 *                   properties:
 *                     salarySummary:
 *                       $ref: "#/components/schemas/SalarySummary"
 *                     attendanceHistory:
 *                       type: array
 *                       items:
 *                         $ref: "#/components/schemas/Attendance"
 *                     paymentHistory:
 *                       type: array
 *                       items:
 *                         $ref: "#/components/schemas/SalaryPayment"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.get("/:id", employeeController.getEmployeeById);

/**
 * @swagger
 * /api/employees:
 *   post:
 *     summary: Yangi xodim qo‘shish
 *     tags: [Employees]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone, position, monthlySalary]
 *             properties:
 *               fullName:
 *                 type: string
 *               phone:
 *                 type: string
 *               position:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *               monthlySalary:
 *                 type: number
 *               isActive:
 *                 type: boolean
 *               status:
 *                 type: string
 *                 enum: [faol, nofaol]
 *     responses:
 *       201:
 *         description: Xodim qo‘shildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Employee"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.post("/", employeeController.createEmployee);

/**
 * @swagger
 * /api/employees/{id}:
 *   put:
 *     summary: Xodim ma’lumotlarini yangilash
 *     tags: [Employees]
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
 *               fullName:
 *                 type: string
 *               phone:
 *                 type: string
 *               position:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *               monthlySalary:
 *                 type: number
 *               isActive:
 *                 type: boolean
 *               status:
 *                 type: string
 *                 enum: [faol, nofaol]
 *     responses:
 *       200:
 *         description: Xodim yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Employee"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.put("/:id", employeeController.updateEmployee);

/**
 * @swagger
 * /api/employees/{id}/toggle-status:
 *   patch:
 *     summary: Xodim faollik holatini almashtirish
 *     tags: [Employees]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Holat o‘zgartirildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Employee"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.patch("/:id/toggle-status", employeeController.toggleEmployeeStatus);

/**
 * @swagger
 * /api/employees/{id}:
 *   delete:
 *     summary: Xodimni faolsizlantirish
 *     tags: [Employees]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Xodim faolsizlantirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 employee:
 *                   $ref: "#/components/schemas/Employee"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Xodim topilmadi
 */
router.delete("/:id", employeeController.deleteEmployee);

module.exports = router;
