
const express = require("express");
const router = express.Router();
const db = require("../db");
const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Servis taleplerini listele (Admin ve çalışan)
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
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
    }
);

// Yeni servis talebi oluştur (Sadece müşteri)
router.post(
    "/",
    verifyToken,
    authorizeRoles("customer"),
    (req, res) => {
        const { vehicle_id, description } = req.body;
        const userId = req.user.id;

        if (!vehicle_id || !description) {
            return res.status(400).json({
                message: "Araç ve açıklama alanları zorunludur."
            });
        }

        // Giriş yapan kullanıcının müşteri kaydını ve aracın
        // gerçekten bu müşteriye ait olup olmadığını kontrol et
        const checkSql = `
            SELECT customers.id AS customer_id
            FROM customers
            JOIN vehicles ON vehicles.customer_id = customers.id
            WHERE customers.user_id = ?
            AND vehicles.id = ?
        `;

        db.query(checkSql, [userId, vehicle_id], (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (results.length === 0) {
                return res.status(403).json({
                    message: "Bu araç size ait değil veya müşteri kaydınız bulunamadı."
                });
            }

            const customerId = results[0].customer_id;

            const insertSql = `
                INSERT INTO service_requests
                (vehicle_id, customer_id, description)
                VALUES (?, ?, ?)
            `;

            db.query(
                insertSql,
                [vehicle_id, customerId, description],
                (err, result) => {
                    if (err) {
                        return res.status(500).json({
                            error: err.message
                        });
                    }

                    res.status(201).json({
                        message: "Servis talebi başarıyla oluşturuldu.",
                        serviceRequestId: result.insertId
                    });
                }
            );
        });
    }
);

// Servis talebi durumunu güncelle (Admin ve çalışan)
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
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
    }
);

// Servis talebini sil (Sadece admin)
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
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
    }
);

module.exports = router;
