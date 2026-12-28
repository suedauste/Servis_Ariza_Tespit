
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Servis işlemlerini listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                service_operations.*,
                employees.first_name,
                employees.last_name,
                work_orders.vehicle_id
            FROM service_operations
            JOIN employees ON service_operations.employee_id = employees.id
            JOIN work_orders ON service_operations.work_order_id = work_orders.id
            ORDER BY service_operations.id DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni servis işlemi oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const {
            work_order_id,
            employee_id,
            operation_name,
            description,
            labor_cost,
            status
        } = req.body;

        if (!work_order_id || !employee_id || !operation_name) {
            return res.status(400).json({
                message: "İş emri, çalışan ve işlem adı zorunludur."
            });
        }

        const sql = `
            INSERT INTO service_operations
            (work_order_id, employee_id, operation_name, description, labor_cost, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        db.query(
            sql,
            [
                work_order_id,
                employee_id,
                operation_name,
                description || null,
                labor_cost ?? 0,
                status || "pending"
            ],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "Servis işlemi başarıyla oluşturuldu.",
                    operationId: result.insertId
                });
            }
        );
    }
);

// Servis işlemini güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { id } = req.params;
        const {
            operation_name,
            description,
            labor_cost,
            status
        } = req.body;

        if (!operation_name) {
            return res.status(400).json({
                message: "İşlem adı zorunludur."
            });
        }

        const sql = `
            UPDATE service_operations
            SET operation_name = ?,
                description = ?,
                labor_cost = ?,
                status = ?
            WHERE id = ?
        `;

        db.query(
            sql,
            [
                operation_name,
                description || null,
                labor_cost ?? 0,
                status || "pending",
                id
            ],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Servis işlemi bulunamadı."
                    });
                }

                res.json({
                    message: "Servis işlemi başarıyla güncellendi."
                });
            }
        );
    }
);

// Servis işlemini sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = `
            DELETE FROM service_operations
            WHERE id = ?
        `;

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Servis işlemi bulunamadı."
                });
            }

            res.json({
                message: "Servis işlemi başarıyla silindi."
            });
        });
    }
);

module.exports = router;
