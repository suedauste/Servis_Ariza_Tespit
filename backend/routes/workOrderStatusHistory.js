
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// GET - İş emri durum geçmişini listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                h.*,
                u.email AS changed_by_email
            FROM work_order_status_history h
            LEFT JOIN users u ON h.changed_by = u.id
            ORDER BY h.change_date DESC
        `;

        db.query(sql, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    }
);

// GET - Belirli bir iş emrinin durum geçmişini listele
router.get(
    "/work-order/:workOrderId",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                h.*,
                u.email AS changed_by_email
            FROM work_order_status_history h
            LEFT JOIN users u ON h.changed_by = u.id
            WHERE h.work_order_id = ?
            ORDER BY h.change_date DESC
        `;

        db.query(sql, [req.params.workOrderId], (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    }
);

// POST - Yeni durum geçmişi kaydı oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { work_order_id, old_status, new_status } = req.body;

        if (!work_order_id || !new_status || !new_status.trim()) {
            return res.status(400).json({
                message: "İş emri ve yeni durum bilgisi zorunludur."
            });
        }

        const sql = `
            INSERT INTO work_order_status_history
            (work_order_id, changed_by, old_status, new_status)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [
                work_order_id,
                req.user.id,
                old_status || null,
                new_status.trim()
            ],
            (err, result) => {
                if (err) return res.status(500).json({ error: err.message });

                res.status(201).json({
                    message: "Durum geçmişi başarıyla kaydedildi.",
                    historyId: result.insertId
                });
            }
        );
    }
);

module.exports = router;
