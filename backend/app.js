const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger/swagger");
const { sequelize } = require("./models");
const { getSystemSettings } = require("./utils/helpers");

const authRoute = require("./routes/authRoute");
const userRoute = require("./routes/userRoute");
const customerRoute = require("./routes/customerRoute");
const serviceRoute = require("./routes/serviceRoute");
const paymentRoute = require("./routes/paymentRoute");
const employeeRoute = require("./routes/employeeRoute");
const attendanceRoute = require("./routes/attendanceRoute");
const salaryRoute = require("./routes/salaryRoute");
const salaryPaymentRoute = require("./routes/salaryPaymentRoute");
const salaryRequestRoute = require("./routes/salaryRequestRoute");
const expenseRoute = require("./routes/expenseRoute");
const cashSessionRoute = require("./routes/cashSessionRoute");
const reportRoute = require("./routes/reportRoute");
const dashboardRoute = require("./routes/dashboardRoute");
const settingRoute = require("./routes/settingRoute");
const activityLogRoute = require("./routes/activityLogRoute");

const app = express();

const corsOrigin = process.env.CORS_ORIGIN;
app.use(
  cors({
    origin: corsOrigin ? corsOrigin.split(",").map((o) => o.trim()) : true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

/**
 * @swagger
 * /:
 *   get:
 *     summary: API holati va hujjatlar manzilini olish
 *     tags: [System]
 *     security: []
 *     responses:
 *       200:
 *         description: Server ishlayotgani haqida ma’lumot
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 name:
 *                   type: string
 *                 status:
 *                   type: string
 *                 docs:
 *                   type: string
 */
app.get("/", (req, res) => {
  return res.status(200).send({
    name: "Uzboy Textile Management System API",
    status: "running",
    docs: "/api-docs",
  });
});

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Server salomatligini tekshirish (healthcheck)
 *     tags: [System]
 *     security: []
 *     responses:
 *       200:
 *         description: Server faol holatda
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 */
app.get("/api/health", (req, res) => {
  return res.status(200).send({ status: "ok" });
});

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  })
);

app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);
app.use("/api/customers", customerRoute);
app.use("/api/services", serviceRoute);
app.use("/api/payments", paymentRoute);
app.use("/api/employees", employeeRoute);
app.use("/api/attendance", attendanceRoute);
app.use("/api/salaries", salaryRoute);
app.use("/api/salary-payments", salaryPaymentRoute);
app.use("/api/salary-requests", salaryRequestRoute);
app.use("/api/expenses", expenseRoute);
app.use("/api/cash-sessions", cashSessionRoute);
app.use("/api/cash", cashSessionRoute);
app.use("/api/reports", reportRoute);
app.use("/api/dashboard", dashboardRoute);
app.use("/api/settings", settingRoute);
app.use("/api/activity-logs", activityLogRoute);

app.use((req, res) => {
  return res.status(404).send({
    message: `So‘ralgan manzil topilmadi: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).send({ message: "Yuborilgan JSON formati noto‘g‘ri." });
  }
  return res.status(500).send({ message: "Ichki server xatoligi yuz berdi." });
});

const PORT = Number(process.env.PORT) || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    await getSystemSettings();

    app.listen(PORT, () => {
      console.log(`Uzboy Textile backend server running on port ${PORT}`);
      console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
