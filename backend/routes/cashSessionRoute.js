const express = require("express");
const router = express.Router();
const cashSessionController = require("../controller/cashSessionController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/cash-sessions:
 *   get:
 *     summary: Kassa smenalari ro‘yxatini olish
 *     tags: [CashSessions]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ochiq, yopiq, barchasi]
 *     responses:
 *       200:
 *         description: Smenalar ro‘yxati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/CashSession"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *
 * /api/cash:
 *   get:
 *     summary: Joriy kassa holati va yopiq smenalar tarixini olish
 *     tags: [CashSessions]
 *     responses:
 *       200:
 *         description: Kassa holati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 currentShift:
 *                   $ref: "#/components/schemas/CashSession"
 *                 history:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/CashSession"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", (req, res) => {
  if (req.baseUrl === "/api/cash") {
    return cashSessionController.getCashState(req, res);
  }
  return cashSessionController.getCashSessions(req, res);
});

/**
 * @swagger
 * /api/cash-sessions/state:
 *   get:
 *     summary: Joriy ochiq smena va yopiq smenalar tarixini olish
 *     tags: [CashSessions]
 *     responses:
 *       200:
 *         description: Kassa holati
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 currentShift:
 *                   $ref: "#/components/schemas/CashSession"
 *                 history:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/CashSession"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/state", cashSessionController.getCashState);

/**
 * @swagger
 * /api/cash-sessions/open:
 *   post:
 *     summary: Yangi kassa smenasini ochish
 *     tags: [CashSessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [openingBalance]
 *             properties:
 *               openingBalance:
 *                 type: number
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Smena ochildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/CashSession"
 *       400:
 *         description: Validatsiya xatosi yoki ochiq smena allaqachon mavjud
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.post("/open", cashSessionController.openCashSession);

/**
 * @swagger
 * /api/cash-sessions/close:
 *   post:
 *     summary: Joriy ochiq kassa smenasini yopish
 *     tags: [CashSessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               closingBalance:
 *                 type: number
 *               actualCashBalance:
 *                 type: number
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Smena yopildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/CashSession"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Ochiq kassa smenasi topilmadi
 */
router.post("/close", cashSessionController.closeCashSession);

/**
 * @swagger
 * /api/cash-sessions/{id}/close:
 *   post:
 *     summary: Kassa smenasini ID bo‘yicha yopish
 *     tags: [CashSessions]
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
 *               closingBalance:
 *                 type: number
 *               actualCashBalance:
 *                 type: number
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Smena yopildi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/CashSession"
 *       400:
 *         description: Validatsiya xatosi
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Ochiq kassa smenasi topilmadi
 */
router.post("/:id/close", cashSessionController.closeCashSession);

/**
 * @swagger
 * /api/cash-sessions/{id}:
 *   get:
 *     summary: Kassa smenasini ID bo‘yicha olish
 *     tags: [CashSessions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Smena ma’lumotlari
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/CashSession"
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 *       404:
 *         description: Kassa smenasi topilmadi
 */
router.get("/:id", cashSessionController.getCashSessionById);

module.exports = router;
