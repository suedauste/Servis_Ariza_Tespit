const express = require("express");
const cors = require("cors");
require("dotenv").config();

require("./db");
const customersRouter = require("./routes/customers");
const vehiclesRouter = require("./routes/vehicles");
const employeesRouter = require("./routes/employees");
const serviceRequestsRouter = require("./routes/serviceRequests");
const workOrdersRouter = require("./routes/workOrders");
const diagnosticsRouter = require("./routes/diagnostics");
const serviceOperationsRouter = require("./routes/serviceOperations");
const estimatesRouter = require("./routes/estimates");
const partsRouter = require("./routes/parts");
const workOrderPartsRouter = require("./routes/workOrderParts");
const inventoryMovementsRouter = require("./routes/inventoryMovements");
const paymentsRouter = require("./routes/payments");
const workOrderStatusHistoryRouter = require("./routes/workOrderStatusHistory");
const workOrderImagesRouter = require("./routes/workOrderImages");
const usersRouter = require("./routes/users");
const { verifyToken, authorizeRoles } = require("./middleware/auth");

console.log("EMPLOYEES ROUTER YÜKLENDİ");


const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/customers", customersRouter);
app.use("/api/vehicles", vehiclesRouter);
app.use("/api/employees", employeesRouter);
app.use("/api/service-requests", serviceRequestsRouter);
app.use("/api/work-orders", workOrdersRouter);
app.use("/api/diagnostics", diagnosticsRouter);
app.use("/api/service-operations", serviceOperationsRouter);
app.use("/api/estimates", estimatesRouter);
app.use("/api/parts", partsRouter);
app.use("/api/work-order-parts", workOrderPartsRouter);
app.use("/api/inventory-movements", inventoryMovementsRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/work-order-status-history", workOrderStatusHistoryRouter);
app.use("/api/work-order-images", workOrderImagesRouter);
app.use("/api/users", usersRouter);


app.get("/test-server", (req, res) => {
    res.send("Doğru sunucu çalışıyor!");
});
app.get("/", (req, res) => {
    res.send("Servis Arıza Tespit Backend çalışıyor!");
});

const PORT = process.env.PORT || 5000;

// JWT korumalı test endpoint'i
// Sadece admin erişebilir
app.get(
    "/api/admin-test",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        res.json({
            message: "Admin erişimi başarılı!",
            user: req.user
        });
    }
);

app.listen(PORT, () => {
    console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
});