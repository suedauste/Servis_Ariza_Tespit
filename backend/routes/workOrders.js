
const express = require("express");
const router = express.Router();
const db = require("../db");
const { verifyToken, authorizeRoles } = require("../middleware/auth");

// İş emirlerini listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                work_orders.id,
                work_orders.vehicle_id,
                work_orders.service_request_id,
                work_orders.technician_id,
                work_orders.complaint,
                work_orders.status,
                work_orders.entry_date,
                work_orders.completion_date,
                vehicles.plate,
                vehicles.brand,
                vehicles.model,
                employees.first_name AS technician_first_name,
                employees.last_name AS technician_last_name
            FROM work_orders
            JOIN vehicles ON work_orders.vehicle_id = vehicles.id
            LEFT JOIN employees ON work_orders.technician_id = employees.id
            ORDER BY work_orders.entry_date DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni iş emri oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const {
            vehicle_id,
            service_request_id,
            technician_id,
            complaint
        } = req.body;

        if (!vehicle_id) {
            return res.status(400).json({
                message: "Araç seçilmelidir."
            });
        }

        const sql = `
            INSERT INTO work_orders
            (vehicle_id, service_request_id, technician_id, complaint)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [
                vehicle_id,
                service_request_id || null,
                technician_id || null,
                complaint || null
            ],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "İş emri başarıyla oluşturuldu.",
                    workOrderId: result.insertId
                });
            }
        );
    }
);

// İş emrini güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { id } = req.params;
        const {
            technician_id,
            complaint,
            status,
            completion_date
        } = req.body;

        const validStatuses = [
            "accepted",
            "in_progress",
            "completed",
            "cancelled"
        ];

        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Geçersiz iş emri durumu."
            });
        }

        const sql = `
            UPDATE work_orders
            SET technician_id = ?,
                complaint = ?,
                status = ?,
                completion_date = ?
            WHERE id = ?
        `;

        db.query(
            sql,
            [
                technician_id || null,
                complaint || null,
                status || "accepted",
                completion_date || null,
                id
            ],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "İş emri bulunamadı."
                    });
                }

                res.json({
                    message: "İş emri başarıyla güncellendi."
                });
            }
        );
    }
);

// İş emrini sil (Sadece admin)
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = `
            DELETE FROM work_orders
            WHERE id = ?
        `;

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "İş emri bulunamadı."
                });
            }

            res.json({
                message: "İş emri başarıyla silindi."
            });
        });
    }
);

module.exports = router;
