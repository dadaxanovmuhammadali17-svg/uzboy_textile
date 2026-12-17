const express = require("express");
const router = express.Router();
const serviceController = require("../controller/serviceController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/services:
 *   get:
 *     summary: Xizmat buyurtmalari ro‘yxatini olish
 *     tags: [Services]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: customerId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [yangi, jarayonda, tayyor, topshirildi, bekor_qilindi, barchasi]
 *       - in: query
 *         name: debtOnly
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: overdueOnly
 *         schema:
 *           type: boolean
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
 *         name: deadlineTo
 *         schema:
 *           type: string
 *           format: date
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
 *         description: Buyurtmalar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Service"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", serviceController.getServices);

/**
 * @swagger
 * /api/services/{id}:
 *   get:
 *     summary: Buyurtma tafsilotlarini olish
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Buyurtma topildi
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: "#/components/schemas/Service"
 *                 - type: object
 *                   properties:
 *                     customer:
 *                       $ref: "#/components/schemas/Customer"
 *                     payments:
 *                       type: array
 *                       items:
 *                         $ref: "#/components/schemas/Payment"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Buyurtma topilmadi
 */
router.get("/:id", serviceController.getServiceById);

/**
 * @swagger
 * /api/services:
 *   post:
 *     summary: Yangi xizmat buyurtmasi yaratish
 *     tags: [Services]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customerId, clothingType, brandName, quantity, unitPrice, deadline]
 *             properties:
 *               customerId:
 *                 type: integer
 *               clothingType:
 *                 type: string
 *               brandName:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               unitPrice:
 *                 type: number
 *               discount:
 *                 type: number
 *               deadline:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [yangi, jarayonda, tayyor, topshirildi, bekor_qilindi]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Buyurtma yaratildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Service"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Mijoz topilmadi
 */
router.post("/", serviceController.createService);

/**
 * @swagger
 * /api/services/{id}:
 *   put:
 *     summary: Buyurtma ma’lumotlarini yangilash
 *     tags: [Services]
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
 *               customerId:
 *                 type: integer
 *               clothingType:
 *                 type: string
 *               brandName:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               unitPrice:
 *                 type: number
 *               discount:
 *                 type: number
 *               deadline:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Buyurtma yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Service"
 *       400:
 *         description: Validatsiya yoki summa cheklovi xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Buyurtma yoki mijoz topilmadi
 */
router.put("/:id", serviceController.updateService);

/**
 * @swagger
 * /api/services/{id}/status:
 *   patch:
 *     summary: Buyurtma holatini o‘zgartirish
 *     tags: [Services]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [yangi, jarayonda, tayyor, topshirildi, bekor_qilindi]
 *     responses:
 *       200:
 *         description: Holat yangilandi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Service"
 *       400:
 *         description: Validatsiya yoki to‘lov cheklovi xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Buyurtma topilmadi
 */
router.patch("/:id/status", serviceController.updateServiceStatus);

/**
 * @swagger
 * /api/services/{id}:
 *   delete:
 *     summary: Buyurtmani bekor qilish
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Buyurtma bekor qilindi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 service:
 *                   $ref: "#/components/schemas/Service"
 *       400:
 *         description: To‘lov qabul qilingan buyurtmani bekor qilib bo‘lmaydi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Buyurtma topilmadi
 */
router.delete("/:id", serviceController.deleteService);

module.exports = router;
