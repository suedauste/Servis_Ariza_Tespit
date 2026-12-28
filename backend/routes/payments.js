
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// GET - Tüm ödemeleri listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const sql = `
            SELECT p.*, w.vehicle_id
            FROM payments p
            JOIN work_orders w ON p.work_order_id = w.id
            ORDER BY p.payment_date DESC
        `;

        db.query(sql, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    }
);

// POST - Yeni ödeme oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { work_order_id, amount, payment_method, status } = req.body;

        const validMethods = ["cash", "credit_card", "bank_transfer"];
        const validStatuses = ["pending", "completed", "refunded"];

        if (
            !work_order_id ||
            amount == null ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0 ||
            !payment_method ||
            !validMethods.includes(payment_method)
        ) {
            return res.status(400).json({
                message: "Geçerli iş emri, tutar ve ödeme yöntemi girilmelidir."
            });
        }

        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Geçersiz ödeme durumu."
            });
        }

        const sql = `
            INSERT INTO payments
            (work_order_id, amount, payment_method, status)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [work_order_id, amount, payment_method, status || "completed"],
            (err, result) => {
                if (err) return res.status(500).json({ error: err.message });

                res.status(201).json({
                    message: "Ödeme başarıyla oluşturuldu.",
                    paymentId: result.insertId
                });
            }
        );
    }
);

// PUT - Ödeme bilgilerini güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { amount, payment_method, status } = req.body;

        const validMethods = ["cash", "credit_card", "bank_transfer"];
        const validStatuses = ["pending", "completed", "refunded"];

        if (
            amount !== undefined &&
            (!Number.isFinite(Number(amount)) || Number(amount) <= 0)
        ) {
            return res.status(400).json({
                message: "Geçerli bir ödeme tutarı girilmelidir."
            });
        }

        if (payment_method && !validMethods.includes(payment_method)) {
            return res.status(400).json({
                message: "Geçersiz ödeme yöntemi."
            });
        }

        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Geçersiz ödeme durumu."
            });
        }

        const sql = `
            UPDATE payments
            SET
                amount = COALESCE(?, amount),
                payment_method = COALESCE(?, payment_method),
                status = COALESCE(?, status)
            WHERE id = ?
        `;

        db.query(
            sql,
            [amount ?? null, payment_method ?? null, status ?? null, req.params.id],
            (err, result) => {
                if (err) return res.status(500).json({ error: err.message });

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Ödeme bulunamadı."
                    });
                }

                res.json({
                    message: "Ödeme başarıyla güncellendi."
                });
            }
        );
    }
);

// DELETE - Ödeme kaydını sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        db.query(
            "DELETE FROM payments WHERE id = ?",
            [req.params.id],
            (err, result) => {
                if (err) return res.status(500).json({ error: err.message });

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Ödeme bulunamadı."
                    });
                }

                res.json({
                    message: "Ödeme başarıyla silindi."
                });
            }
        );
    }
);

module.exports = router;
