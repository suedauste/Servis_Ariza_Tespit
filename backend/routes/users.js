const { verifyToken, authorizeRoles } = require("../middleware/auth");
const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const validRoles = ["admin", "employee", "customer"];

// GET - Kullanıcıları listele
router.get("/", verifyToken, authorizeRoles("admin"), (req, res) => {
    const sql = `
        SELECT id, email, role, created_at
        FROM users
        ORDER BY id DESC
    `;

    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// POST - Yeni kullanıcı oluştur
router.post("/", verifyToken, authorizeRoles("admin"), async (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({
            message: "E-posta, şifre ve kullanıcı rolü zorunludur."
        });
    }

    if (!validRoles.includes(role)) {
        return res.status(400).json({
            message: "Geçersiz kullanıcı rolü."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Şifre en az 8 karakter olmalıdır."
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        db.query(
            `INSERT INTO users (email, password_hash, role)
             VALUES (?, ?, ?)`,
            [email.trim().toLowerCase(), hashedPassword, role],
            (err, result) => {
                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "Bu e-posta adresi zaten kayıtlı."
                        });
                    }
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "Kullanıcı başarıyla oluşturuldu.",
                    userId: result.insertId
                });
            }
        );
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT - Kullanıcı bilgilerini güncelle
router.put("/:id", verifyToken, authorizeRoles("admin"), async (req, res) => {
    const { email, password, role } = req.body;

    if (role && !validRoles.includes(role)) {
        return res.status(400).json({
            message: "Geçersiz kullanıcı rolü."
        });
    }

    if (password !== undefined && password.length < 8) {
        return res.status(400).json({
            message: "Şifre en az 8 karakter olmalıdır."
        });
    }

    try {
        const hashedPassword = password
            ? await bcrypt.hash(password, 10)
            : null;

        const sql = `
            UPDATE users
            SET
                email = COALESCE(?, email),
                password_hash = COALESCE(?, password_hash),
                role = COALESCE(?, role)
            WHERE id = ?
        `;

        db.query(
            sql,
            [
                email ? email.trim().toLowerCase() : null,
                hashedPassword,
                role || null,
                req.params.id
            ],
            (err, result) => {
                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "Bu e-posta adresi zaten kullanılıyor."
                        });
                    }
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Kullanıcı bulunamadı."
                    });
                }

                res.json({
                    message: "Kullanıcı başarıyla güncellendi."
                });
            }
        );
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE - Kullanıcı sil
router.delete("/:id", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.query(
        "DELETE FROM users WHERE id = ?",
        [req.params.id],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Kullanıcı bulunamadı."
                });
            }

            res.json({ message: "Kullanıcı başarıyla silindi." });
        }
    );
});

// POST - Kullanıcı girişi
router.post("/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "E-posta ve şifre zorunludur."
        });
    }

    db.query(
        `SELECT id, email, password_hash, role
         FROM users WHERE email = ?`,
        [email.trim().toLowerCase()],
        async (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (results.length === 0) {
                return res.status(401).json({
                    message: "E-posta veya şifre hatalı."
                });
            }

            try {
                const user = results[0];

                const isMatch = await bcrypt.compare(
                    password,
                    user.password_hash
                );

                if (!isMatch) {
                    return res.status(401).json({
                        message: "E-posta veya şifre hatalı."
                    });
                }

                const token = jwt.sign(
                    {
                        id: user.id,
                        email: user.email,
                        role: user.role
                    },
                    process.env.JWT_SECRET,
                    { expiresIn: "1h" }
                );

                res.json({
                    message: "Giriş başarılı.",
                    token: token,
                    user: {
                        id: user.id,
                        email: user.email,
                        role: user.role
                    }
                });

            } catch (error) {
                res.status(500).json({
                    error: error.message
                });
            }
        }
    );
});

module.exports = router;