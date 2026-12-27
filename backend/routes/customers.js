
const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Müşterileri listele (Admin ve çalışan)
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                customers.id,
                customers.user_id,
                customers.first_name,
                customers.last_name,
                customers.phone,
                customers.address,
                users.email
            FROM customers
            LEFT JOIN users ON customers.user_id = users.id
            ORDER BY customers.id DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni müşteri ve kullanıcı hesabı oluştur
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    async (req, res) => {
        const {
            first_name,
            last_name,
            phone,
            address,
            email,
            password
        } = req.body;

        if (
            !first_name ||
            !last_name ||
            !email ||
            !password
        ) {
            return res.status(400).json({
                message: "Ad, soyad, e-posta ve şifre zorunludur."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Şifre en az 8 karakter olmalıdır."
            });
        }

        try {
            const hashedPassword = await bcrypt.hash(password, 10);

            db.beginTransaction((err) => {
                if (err) {
                    return res.status(500).json({
                        error: err.message
                    });
                }

                // Önce kullanıcı hesabını oluştur
                const userSql = `
                    INSERT INTO users (email, password_hash, role)
                    VALUES (?, ?, 'customer')
                `;

                db.query(
                    userSql,
                    [email.trim().toLowerCase(), hashedPassword],
                    (err, userResult) => {
                        if (err) {
                            return db.rollback(() => {
                                if (err.code === "ER_DUP_ENTRY") {
                                    return res.status(409).json({
                                        message: "Bu e-posta adresi zaten kayıtlı."
                                    });
                                }

                                res.status(500).json({
                                    error: err.message
                                });
                            });
                        }

                        const userId = userResult.insertId;

                        // Kullanıcı hesabını müşteri kaydıyla ilişkilendir
                        const customerSql = `
                            INSERT INTO customers
                            (user_id, first_name, last_name, phone, address)
                            VALUES (?, ?, ?, ?, ?)
                        `;

                        db.query(
                            customerSql,
                            [
                                userId,
                                first_name,
                                last_name,
                                phone || null,
                                address || null
                            ],
                            (err, customerResult) => {
                                if (err) {
                                    return db.rollback(() => {
                                        res.status(500).json({
                                            error: err.message
                                        });
                                    });
                                }

                                db.commit((err) => {
                                    if (err) {
                                        return db.rollback(() => {
                                            res.status(500).json({
                                                error: err.message
                                            });
                                        });
                                    }

                                    res.status(201).json({
                                        message: "Müşteri ve kullanıcı hesabı başarıyla oluşturuldu.",
                                        customerId: customerResult.insertId,
                                        userId: userId
                                    });
                                });
                            }
                        );
                    }
                );
            });
        } catch (err) {
            res.status(500).json({
                error: "Kullanıcı hesabı oluşturulurken hata oluştu."
            });
        }
    }
);

module.exports = router;
