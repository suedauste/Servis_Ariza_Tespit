
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// İş emirlerinde kullanılan parçaları listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                work_order_parts.*,
                parts.part_name,
                parts.part_code,
                work_orders.vehicle_id
            FROM work_order_parts
            JOIN parts ON work_order_parts.part_id = parts.id
            JOIN work_orders ON work_order_parts.work_order_id = work_orders.id
            ORDER BY work_order_parts.id DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// İş emrine parça ekle
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { work_order_id, part_id, quantity, unit_price } = req.body;

        if (!work_order_id || !part_id || quantity == null || unit_price == null) {
            return res.status(400).json({
                message: "İş emri, parça, miktar ve birim fiyat zorunludur."
            });
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) <= 0 ||
            !Number.isFinite(Number(unit_price)) ||
            Number(unit_price) < 0
        ) {
            return res.status(400).json({
                message: "Miktar pozitif tam sayı, birim fiyat negatif olmayan sayı olmalıdır."
            });
        }

        const sql = `
            INSERT INTO work_order_parts
            (work_order_id, part_id, quantity, unit_price)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [work_order_id, part_id, quantity, unit_price],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "İş emrine parça başarıyla eklendi.",
                    workOrderPartId: result.insertId
                });
            }
        );
    }
);

// İş emrindeki parça bilgisini güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { id } = req.params;
        const { quantity, unit_price } = req.body;

        if (quantity == null || unit_price == null) {
            return res.status(400).json({
                message: "Miktar ve birim fiyat zorunludur."
            });
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) <= 0 ||
            !Number.isFinite(Number(unit_price)) ||
            Number(unit_price) < 0
        ) {
            return res.status(400).json({
                message: "Miktar pozitif tam sayı, birim fiyat negatif olmayan sayı olmalıdır."
            });
        }

        const sql = `
            UPDATE work_order_parts
            SET quantity = ?, unit_price = ?
            WHERE id = ?
        `;

        db.query(sql, [quantity, unit_price, id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "İş emri parça kaydı bulunamadı."
                });
            }

            res.json({
                message: "İş emri parça kaydı başarıyla güncellendi."
            });
        });
    }
);

// İş emrinden parça kaydını sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = "DELETE FROM work_order_parts WHERE id = ?";

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "İş emri parça kaydı bulunamadı."
                });
            }

            res.json({
                message: "İş emrinden parça kaydı başarıyla silindi."
            });
        });
    }
);

module.exports = router;
