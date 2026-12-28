
const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Stok hareketlerini listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                inventory_movements.*,
                parts.part_name,
                parts.part_code
            FROM inventory_movements
            JOIN parts ON inventory_movements.part_id = parts.id
            ORDER BY inventory_movements.movement_date DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni stok hareketi oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const { part_id, movement_type, quantity, description } = req.body;

        if (!part_id || !movement_type || quantity == null) {
            return res.status(400).json({
                message: "Parça, hareket türü ve miktar zorunludur."
            });
        }

        if (
            !["in", "out"].includes(movement_type) ||
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) <= 0
        ) {
            return res.status(400).json({
                message: "Hareket türü in/out, miktar pozitif tam sayı olmalıdır."
            });
        }

        db.beginTransaction((err) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            const stockSql = `
                SELECT stock_quantity
                FROM parts
                WHERE id = ?
                FOR UPDATE
            `;

            db.query(stockSql, [part_id], (err, results) => {
                if (err || results.length === 0) {
                    return db.rollback(() => {
                        res.status(err ? 500 : 404).json({
                            message: err ? err.message : "Yedek parça bulunamadı."
                        });
                    });
                }

                const currentStock = results[0].stock_quantity;
                const amount = Number(quantity);

                if (movement_type === "out" && currentStock < amount) {
                    return db.rollback(() => {
                        res.status(400).json({
                            message: "Yetersiz stok miktarı."
                        });
                    });
                }

                const newStock = movement_type === "in"
                    ? currentStock + amount
                    : currentStock - amount;

                const updateSql = `
                    UPDATE parts
                    SET stock_quantity = ?
                    WHERE id = ?
                `;

                db.query(updateSql, [newStock, part_id], (err) => {
                    if (err) {
                        return db.rollback(() => {
                            res.status(500).json({ error: err.message });
                        });
                    }

                    const insertSql = `
                        INSERT INTO inventory_movements
                        (part_id, movement_type, quantity, description)
                        VALUES (?, ?, ?, ?)
                    `;

                    db.query(
                        insertSql,
                        [part_id, movement_type, amount, description || null],
                        (err, result) => {
                            if (err) {
                                return db.rollback(() => {
                                    res.status(500).json({ error: err.message });
                                });
                            }

                            db.commit((err) => {
                                if (err) {
                                    return db.rollback(() => {
                                        res.status(500).json({ error: err.message });
                                    });
                                }

                                res.status(201).json({
                                    message: "Stok hareketi başarıyla oluşturuldu.",
                                    movementId: result.insertId,
                                    newStock
                                });
                            });
                        }
                    );
                });
            });
        });
    }
);

// Stok hareketini sil
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        db.beginTransaction((err) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            const selectSql = `
                SELECT part_id, movement_type, quantity
                FROM inventory_movements
                WHERE id = ?
                FOR UPDATE
            `;

            db.query(selectSql, [id], (err, results) => {
                if (err || results.length === 0) {
                    return db.rollback(() => {
                        res.status(err ? 500 : 404).json({
                            message: err ? err.message : "Stok hareketi bulunamadı."
                        });
                    });
                }

                const movement = results[0];

                const stockSql = `
                    SELECT stock_quantity
                    FROM parts
                    WHERE id = ?
                    FOR UPDATE
                `;

                db.query(stockSql, [movement.part_id], (err, stockResults) => {
                    if (err || stockResults.length === 0) {
                        return db.rollback(() => {
                            res.status(err ? 500 : 404).json({
                                message: err ? err.message : "Yedek parça bulunamadı."
                            });
                        });
                    }

                    const currentStock = stockResults[0].stock_quantity;

                    const newStock = movement.movement_type === "in"
                        ? currentStock - movement.quantity
                        : currentStock + movement.quantity;

                    if (newStock < 0) {
                        return db.rollback(() => {
                            res.status(400).json({
                                message: "Bu hareket silinirse stok negatif olacağı için işlem yapılamadı."
                            });
                        });
                    }

                    db.query(
                        "UPDATE parts SET stock_quantity = ? WHERE id = ?",
                        [newStock, movement.part_id],
                        (err) => {
                            if (err) {
                                return db.rollback(() => {
                                    res.status(500).json({ error: err.message });
                                });
                            }

                            db.query(
                                "DELETE FROM inventory_movements WHERE id = ?",
                                [id],
                                (err) => {
                                    if (err) {
                                        return db.rollback(() => {
                                            res.status(500).json({ error: err.message });
                                        });
                                    }

                                    db.commit((err) => {
                                        if (err) {
                                            return db.rollback(() => {
                                                res.status(500).json({ error: err.message });
                                            });
                                        }

                                        res.json({
                                            message: "Stok hareketi silindi ve stok miktarı geri alındı.",
                                            newStock
                                        });
                                    });
                                }
                            );
                        }
                    );
                });
            });
        });
    }
);

module.exports = router;
