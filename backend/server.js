const express = require("express");
const cors = require("cors");
require("dotenv").config();

require("./db");
const customersRouter = require("./routes/customers");
const vehiclesRouter = require("./routes/vehicles");
const employeesRouter = require("./routes/employees");
console.log("EMPLOYEES ROUTER YÜKLENDİ");


const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/customers", customersRouter);
app.use("/api/vehicles", vehiclesRouter);
app.use("/api/employees", employeesRouter);

app.get("/test-server", (req, res) => {
    res.send("Doğru sunucu çalışıyor!");
});
app.get("/", (req, res) => {
    res.send("Servis Arıza Tespit Backend çalışıyor!");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
});