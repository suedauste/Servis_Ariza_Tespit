
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Tahmini maliyetleri listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                estimates.*,
                work_orders.vehicle_id
            FROM estimates
            JOIN work_orders ON estimates.work_order_id = work_orders.id
            ORDER BY estimates.created_at DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni tahmini maliyet oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const {
            work_order_id,
            total_labor_cost,
            total_parts_cost
        } = req.body;

        if (!work_order_id) {
            return res.status(400).json({
                message: "İş emri zorunludur."
            });
        }

        const laborCost = total_labor_cost ?? 0;
        const partsCost = total_parts_cost ?? 0;

        if (
            !Number.isFinite(Number(laborCost)) ||
            !Number.isFinite(Number(partsCost)) ||
            Number(laborCost) < 0 ||
            Number(partsCost) < 0
        ) {
            return res.status(400).json({
                message: "Maliyetler geçerli, negatif olmayan sayılar olmalıdır."
            });
        }

        const totalAmount = Number(laborCost) + Number(partsCost);

        const sql = `
            INSERT INTO estimates
            (work_order_id, total_labor_cost, total_parts_cost, total_amount)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [work_order_id, laborCost, partsCost, totalAmount],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "Tahmini maliyet başarıyla oluşturuldu.",
                    estimateId: result.insertId
                });
            }
        );
    }
);

// Tahmini maliyeti güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { id } = req.params;
        const {
            total_labor_cost,
            total_parts_cost,
            status
        } = req.body;

        const validStatuses = ["pending", "approved", "rejected"];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Geçersiz tahmini maliyet durumu."
            });
        }

        const laborCost = total_labor_cost ?? 0;
        const partsCost = total_parts_cost ?? 0;

        if (
            !Number.isFinite(Number(laborCost)) ||
            !Number.isFinite(Number(partsCost)) ||
            Number(laborCost) < 0 ||
            Number(partsCost) < 0
        ) {
            return res.status(400).json({
                message: "Maliyetler geçerli, negatif olmayan sayılar olmalıdır."
            });
        }

        const totalAmount = Number(laborCost) + Number(partsCost);
        const approvedAt = status === "approved" ? new Date() : null;

        const sql = `
            UPDATE estimates
            SET total_labor_cost = ?,
                total_parts_cost = ?,
                total_amount = ?,
                status = ?,
                approved_at = ?
            WHERE id = ?
        `;

        db.query(
            sql,
            [laborCost, partsCost, totalAmount, status, approvedAt, id],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Tahmini maliyet bulunamadı."
                    });
                }

                res.json({
                    message: "Tahmini maliyet başarıyla güncellendi."
                });
            }
        );
    }
);

// Tahmini maliyeti sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = "DELETE FROM estimates WHERE id = ?";

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Tahmini maliyet bulunamadı."
                });
            }

            res.json({
                message: "Tahmini maliyet başarıyla silindi."
            });
        });
    }
);

module.exports = router;
