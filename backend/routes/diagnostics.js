
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Arıza teşhislerini listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                diagnostics.id,
                diagnostics.work_order_id,
                diagnostics.employee_id,
                diagnostics.fault_description,
                diagnostics.severity,
                diagnostics.diagnosis_date,
                employees.first_name,
                employees.last_name,
                work_orders.vehicle_id
            FROM diagnostics
            JOIN employees ON diagnostics.employee_id = employees.id
            JOIN work_orders ON diagnostics.work_order_id = work_orders.id
            ORDER BY diagnostics.diagnosis_date DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni arıza teşhisi oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const {
            work_order_id,
            employee_id,
            fault_description,
            severity
        } = req.body;

        if (!work_order_id || !employee_id || !fault_description) {
            return res.status(400).json({
                message: "İş emri, çalışan ve arıza açıklaması zorunludur."
            });
        }

        const validSeverities = ["low", "medium", "high"];

        if (severity && !validSeverities.includes(severity)) {
            return res.status(400).json({
                message: "Geçersiz arıza seviyesi."
            });
        }

        const sql = `
            INSERT INTO diagnostics
            (work_order_id, employee_id, fault_description, severity)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [work_order_id, employee_id, fault_description, severity || null],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "Arıza teşhisi başarıyla oluşturuldu.",
                    diagnosticId: result.insertId
                });
            }
        );
    }
);

// Arıza teşhisini güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { id } = req.params;
        const { fault_description, severity } = req.body;

        const validSeverities = ["low", "medium", "high"];

        if (!fault_description) {
            return res.status(400).json({
                message: "Arıza açıklaması zorunludur."
            });
        }

        if (severity && !validSeverities.includes(severity)) {
            return res.status(400).json({
                message: "Geçersiz arıza seviyesi."
            });
        }

        const sql = `
            UPDATE diagnostics
            SET fault_description = ?, severity = ?
            WHERE id = ?
        `;

        db.query(
            sql,
            [fault_description, severity || null, id],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Arıza teşhisi bulunamadı."
                    });
                }

                res.json({
                    message: "Arıza teşhisi başarıyla güncellendi."
                });
            }
        );
    }
);

// Arıza teşhisini sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = `
            DELETE FROM diagnostics
            WHERE id = ?
        `;

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Arıza teşhisi bulunamadı."
                });
            }

            res.json({
                message: "Arıza teşhisi başarıyla silindi."
            });
        });
    }
);

module.exports = router;
