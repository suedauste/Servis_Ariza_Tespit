const express = require("express");
const router = express.Router();
const db = require("../db");

// Servis taleplerini listele
router.get("/", (req, res) => {
    const sql = `
        SELECT
            service_requests.id,
            service_requests.vehicle_id,
            service_requests.customer_id,
            service_requests.description,
            service_requests.status,
            service_requests.request_date,
            customers.first_name,
            customers.last_name,
            vehicles.plate,
            vehicles.brand,
            vehicles.model
        FROM service_requests
        JOIN customers ON service_requests.customer_id = customers.id
        JOIN vehicles ON service_requests.vehicle_id = vehicles.id
        ORDER BY service_requests.request_date DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// Yeni servis talebi oluştur
router.post("/", (req, res) => {
    const { vehicle_id, customer_id, description } = req.body;

    if (!vehicle_id || !customer_id || !description) {
        return res.status(400).json({
            message: "Araç, müşteri ve açıklama alanları zorunludur."
        });
    }

    const sql = `
        INSERT INTO service_requests
        (vehicle_id, customer_id, description)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [vehicle_id, customer_id, description],
        (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.status(201).json({
                message: "Servis talebi başarıyla oluşturuldu.",
                serviceRequestId: result.insertId
            });
        }
    );
});

// Servis talebi durumunu güncelle
router.put("/:id", (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["pending", "accepted", "rejected"];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({
            message: "Geçersiz servis talebi durumu."
        });
    }

    const sql = `
        UPDATE service_requests
        SET status = ?
        WHERE id = ?
    `;

    db.query(sql, [status, id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Servis talebi bulunamadı."
            });
        }

        res.json({
            message: "Servis talebi durumu güncellendi."
        });
    });
});

// Servis talebini sil
router.delete("/:id", (req, res) => {
    const { id } = req.params;

    const sql = `
        DELETE FROM service_requests
        WHERE id = ?
    `;

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Servis talebi bulunamadı."
            });
        }

        res.json({
            message: "Servis talebi başarıyla silindi."
        });
    });
});

module.exports = router;