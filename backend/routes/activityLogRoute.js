const express = require("express");
const router = express.Router();
const activityLogController = require("../controller/activityLogController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(verifyToken, authorizeRoles("SuperAdmin", "Admin"));

/**
 * @swagger
 * /api/activity-logs:
 *   get:
 *     summary: Faoliyat tarixi yozuvlarini olish
 *     tags: [ActivityLogs]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: module
 *         schema:
 *           type: string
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
 *         description: Faoliyat jurnali
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/ActivityLog"
 *                 total:
 *                   type: integer
 *       401:
 *         description: Avtorizatsiya talab qilinadi
 *       403:
 *         description: Ruxsat yo‘q
 */
router.get("/", activityLogController.getActivityLogs);

module.exports = router;
