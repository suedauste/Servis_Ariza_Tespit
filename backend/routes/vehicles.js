const { verifyToken, authorizeRoles } = require("../middleware/auth");
const express = require("express");
const router = express.Router();
const db = require("../db");

// Tüm araçları listele
router.get("/", verifyToken, authorizeRoles("admin", "employee"), (req, res) => {
    const sql = `
        SELECT vehicles.*, customers.first_name, customers.last_name
        FROM vehicles
        JOIN customers ON vehicles.customer_id = customers.id
    `;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// Yeni araç ekle
router.post("/", verifyToken, authorizeRoles("admin", "employee"), (req, res) => {
    const {
        customer_id,
        plate,
        brand,
        model,
        model_year,
        chassis_number,
        mileage,
        fuel_type
    } = req.body;

    if (!customer_id || !plate || !brand || !model) {
        return res.status(400).json({
            message: "Müşteri, plaka, marka ve model zorunludur."
        });
    }

    const sql = `
        INSERT INTO vehicles
        (customer_id, plate, brand, model, model_year,
         chassis_number, mileage, fuel_type)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            customer_id,
            plate,
            brand,
            model,
            model_year || null,
            chassis_number || null,
            mileage ?? 0,
            fuel_type || null
        ],
        (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.status(201).json({
                message: "Araç başarıyla eklendi.",
                vehicleId: result.insertId
            });
        }
    );
});

// Belirli bir müşterinin araçlarını listele
router.get("/customer/:customerId", verifyToken, authorizeRoles("admin", "employee"), (req, res) => {
    const customerId = req.params.customerId;

    const sql = `
        SELECT * FROM vehicles
        WHERE customer_id = ?
    `;

    db.query(sql, [customerId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// Araç bilgilerini güncelle
router.put("/:id", verifyToken, authorizeRoles("admin", "employee"), (req, res) => {
    const { id } = req.params;
    const {
        plate,
        brand,
        model,
        model_year,
        mileage,
        fuel_type
    } = req.body;

    const sql = `
        UPDATE vehicles
        SET plate = ?, brand = ?, model = ?,
            model_year = ?, mileage = ?, fuel_type = ?
        WHERE id = ?
    `;

    db.query(
        sql,
        [plate, brand, model, model_year, mileage, fuel_type, id],
        (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Araç bulunamadı."
                });
            }

            res.json({ message: "Araç başarıyla güncellendi." });
        }
    );
});

// Araç sil
router.delete("/:id", verifyToken, authorizeRoles("admin"), (req, res) => {
    const { id } = req.params;

    const sql = "DELETE FROM vehicles WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Araç bulunamadı."
            });
        }

        res.json({
            message: "Araç başarıyla silindi."
        });
    });
});

module.exports = router;
