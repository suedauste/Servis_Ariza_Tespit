
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Yedek parçaları listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT *
            FROM parts
            ORDER BY part_name ASC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni yedek parça ekle
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const {
            part_name,
            part_code,
            description,
            purchase_price,
            sale_price,
            stock_quantity,
            minimum_stock
        } = req.body;

        if (!part_name || !part_code) {
            return res.status(400).json({
                message: "Parça adı ve parça kodu zorunludur."
            });
        }

        const purchasePrice = purchase_price ?? 0;
        const salePrice = sale_price ?? 0;
        const stockQuantity = stock_quantity ?? 0;
        const minimumStock = minimum_stock ?? 0;

        if (
            ![purchasePrice, salePrice, stockQuantity, minimumStock]
                .every(value => Number.isFinite(Number(value)) && Number(value) >= 0) ||
            !Number.isInteger(Number(stockQuantity)) ||
            !Number.isInteger(Number(minimumStock))
        ) {
            return res.status(400).json({
                message: "Fiyatlar ve stok değerleri geçerli, negatif olmayan sayılar olmalıdır."
            });
        }

        const sql = `
            INSERT INTO parts
            (part_name, part_code, description, purchase_price,
             sale_price, stock_quantity, minimum_stock)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(
            sql,
            [
                part_name,
                part_code,
                description || null,
                purchasePrice,
                salePrice,
                stockQuantity,
                minimumStock
            ],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "Yedek parça başarıyla eklendi.",
                    partId: result.insertId
                });
            }
        );
    }
);

// Yedek parçayı güncelle
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { id } = req.params;

        const {
            part_name,
            part_code,
            description,
            purchase_price,
            sale_price,
            stock_quantity,
            minimum_stock
        } = req.body;

        if (!part_name || !part_code) {
            return res.status(400).json({
                message: "Parça adı ve parça kodu zorunludur."
            });
        }

        const purchasePrice = purchase_price ?? 0;
        const salePrice = sale_price ?? 0;
        const stockQuantity = stock_quantity ?? 0;
        const minimumStock = minimum_stock ?? 0;

        if (
            ![purchasePrice, salePrice, stockQuantity, minimumStock]
                .every(value => Number.isFinite(Number(value)) && Number(value) >= 0) ||
            !Number.isInteger(Number(stockQuantity)) ||
            !Number.isInteger(Number(minimumStock))
        ) {
            return res.status(400).json({
                message: "Fiyatlar ve stok değerleri geçerli, negatif olmayan sayılar olmalıdır."
            });
        }

        const sql = `
            UPDATE parts
            SET part_name = ?,
                part_code = ?,
                description = ?,
                purchase_price = ?,
                sale_price = ?,
                stock_quantity = ?,
                minimum_stock = ?
            WHERE id = ?
        `;

        db.query(
            sql,
            [
                part_name,
                part_code,
                description || null,
                purchasePrice,
                salePrice,
                stockQuantity,
                minimumStock,
                id
            ],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Yedek parça bulunamadı."
                    });
                }

                res.json({
                    message: "Yedek parça başarıyla güncellendi."
                });
            }
        );
    }
);

// Yedek parçayı sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = "DELETE FROM parts WHERE id = ?";

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Yedek parça bulunamadı."
                });
            }

            res.json({
                message: "Yedek parça başarıyla silindi."
            });
        });
    }
);

module.exports = router;
