const express = require("express");
const router = express.Router();
const customerController = require("../controller/customerController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/customers:
 *   get:
 *     summary: Mijozlar ro‘yxatini olish
 *     tags: [Customers]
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
 *         name: debtOnly
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [debt_desc, name_asc]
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
 *         description: Mijozlar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Customer"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", customerController.getCustomers);

/**
 * @swagger
 * /api/customers/{id}:
 *   get:
 *     summary: Mijoz profili, buyurtmalari va to‘lovlar tarixini olish
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Mijoz profili
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: "#/components/schemas/Customer"
 *                 - type: object
 *                   properties:
 *                     orders:
 *                       type: array
 *                       items:
 *                         $ref: "#/components/schemas/Service"
 *                     payments:
 *                       type: array
 *                       items:
 *                         $ref: "#/components/schemas/Payment"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Mijoz topilmadi
 */
router.get("/:id", customerController.getCustomerById);

/**
 * @swagger
 * /api/customers:
 *   post:
 *     summary: Yangi mijoz yaratish
 *     tags: [Customers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone]
 *             properties:
 *               fullName:
 *                 type: string
 *               phone:
 *                 type: string
 *               companyName:
 *                 type: string
 *               address:
 *                 type: string
 *               notes:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               status:
 *                 type: string
 *                 enum: [faol, nofaol]
 *     responses:
 *       201:
 *         description: Mijoz yaratildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Customer"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.post("/", customerController.createCustomer);

/**
 * @swagger
 * /api/customers/{id}:
 *   put:
 *     summary: Mijoz ma’lumotlarini yangilash
 *     tags: [Customers]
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
 *               companyName:
 *                 type: string
 *               address:
 *                 type: string
 *               notes:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               status:
 *                 type: string
 *                 enum: [faol, nofaol]
 *     responses:
 *       200:
 *         description: Mijoz yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Customer"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Mijoz topilmadi
 */
router.put("/:id", customerController.updateCustomer);

/**
 * @swagger
 * /api/customers/{id}/toggle-status:
 *   patch:
 *     summary: Mijoz holatini almashtirish
 *     tags: [Customers]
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
 *               $ref: "#/components/schemas/Customer"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Mijoz topilmadi
 */
router.patch("/:id/toggle-status", customerController.toggleCustomerStatus);

/**
 * @swagger
 * /api/customers/{id}:
 *   delete:
 *     summary: Mijozni faolsizlantirish
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Mijoz faolsizlantirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 customer:
 *                   $ref: "#/components/schemas/Customer"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Mijoz topilmadi
 */
router.delete("/:id", customerController.deleteCustomer);

module.exports = router;
